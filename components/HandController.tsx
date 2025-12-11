import React, { useEffect, useRef } from 'react';
import { FilesetResolver, HandLandmarker, DrawingUtils, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { HandCursor, GestureType } from '../types';
import { lerp, distance } from '../utils/math';

interface HandControllerProps {
  onCursorUpdate: (cursor: HandCursor) => void;
  setIsLoading: (loading: boolean) => void;
}

const HandController: React.FC<HandControllerProps> = ({ onCursorUpdate, setIsLoading }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | null>(null);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  
  // Smoothing state
  const prevCursor = useRef({ x: 0, y: 0 });

  useEffect(() => {
    let mounted = true;

    const setupMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        if (!mounted) return;

        const handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });

        if (!mounted) return;
        
        handLandmarkerRef.current = handLandmarker;
        startWebcam();
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
        setIsLoading(false);
      }
    };

    setupMediaPipe();

    return () => {
      mounted = false;
      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
      }
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240 } // Lower resolution for the HUD is fine
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.addEventListener('loadeddata', predictWebcam);
      }
      setIsLoading(false);
    } catch (err) {
      console.error("Error accessing webcam:", err);
      setIsLoading(false);
    }
  };

  const recognizeGesture = (landmarks: NormalizedLandmark[]): GestureType => {
    // Finger indices
    // Thumb: 1-4, Index: 5-8, Middle: 9-12, Ring: 13-16, Pinky: 17-20
    
    const wrist = landmarks[0];
    
    // Helper to check if a finger is extended (Tip further from wrist than PIP/MCP)
    const isExtended = (tipIdx: number, baseIdx: number) => {
      const dTip = distance(landmarks[tipIdx].x, landmarks[tipIdx].y, wrist.x, wrist.y);
      const dBase = distance(landmarks[baseIdx].x, landmarks[baseIdx].y, wrist.x, wrist.y);
      return dTip > dBase;
    };

    const thumbExtended = isExtended(4, 2); 
    const indexExtended = isExtended(8, 6);
    const middleExtended = isExtended(12, 10);
    const ringExtended = isExtended(16, 14);
    const pinkyExtended = isExtended(20, 18);

    const extendedCount = [thumbExtended, indexExtended, middleExtended, ringExtended, pinkyExtended].filter(Boolean).length;
    const fourFingersCurl = !indexExtended && !middleExtended && !ringExtended && !pinkyExtended;

    // Classification
    if (extendedCount === 5) return 'Open Palm';
    if (fourFingersCurl && !thumbExtended) return 'Closed Fist'; // Thumb usually tucked or close
    if (indexExtended && !middleExtended && !ringExtended && !pinkyExtended) return 'Pointing';
    
    // Fallback/Relaxed Fist check: sometimes thumb sticks out in a fist
    if (fourFingersCurl) return 'Closed Fist';

    return 'Unknown';
  };

  const predictWebcam = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const handLandmarker = handLandmarkerRef.current;

    if (!video || !canvas || !handLandmarker) return;

    // Resize canvas to match video
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    const canvasCtx = canvas.getContext("2d");
    const drawingUtils = new DrawingUtils(canvasCtx!);

    // Detect
    const startTimeMs = performance.now();
    if (video.currentTime > 0) {
      const result = handLandmarker.detectForVideo(video, startTimeMs);

      canvasCtx?.clearRect(0, 0, canvas.width, canvas.height);

      if (result.landmarks && result.landmarks.length > 0) {
        const landmarks = result.landmarks[0];
        
        // Draw Landmarks
        drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, {
          color: "#10b981", // Emerald 500
          lineWidth: 2
        });
        drawingUtils.drawLandmarks(landmarks, {
          color: "#ffffff",
          lineWidth: 1,
          radius: 3
        });

        // Calculate Cursor Position (based on Index Tip)
        const indexTip = landmarks[8];
        const thumbTip = landmarks[4];

        // Map to Screen Coordinates (Mirror X)
        const targetX = (1 - indexTip.x) * window.innerWidth;
        const targetY = indexTip.y * window.innerHeight;

        const smoothFactor = 0.15;
        const smoothX = lerp(prevCursor.current.x, targetX, smoothFactor);
        const smoothY = lerp(prevCursor.current.y, targetY, smoothFactor);

        prevCursor.current = { x: smoothX, y: smoothY };

        // Determine Gesture
        const gesture = recognizeGesture(landmarks);

        // Pinch Detection (Distance Check) - Keep this for scrolling interaction consistency
        const d = distance(indexTip.x, indexTip.y, thumbTip.x, thumbTip.y);
        const isPinching = d < 0.05; // Pinch is distinct from "Fist" or "Point"

        onCursorUpdate({
          x: smoothX,
          y: smoothY,
          isPinching,
          isPresent: true,
          gesture
        });

      } else {
         onCursorUpdate({
          x: prevCursor.current.x,
          y: prevCursor.current.y,
          isPinching: false,
          isPresent: false,
          gesture: 'Unknown'
        });
      }
    }

    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 pointer-events-none">
      <div className="relative rounded-lg overflow-hidden border border-emerald-500/30 bg-black/80 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
        {/* Header Label */}
        <div className="absolute top-0 left-0 w-full bg-emerald-900/20 py-1 px-2 z-10">
          <p className="text-[10px] text-emerald-400 font-mono tracking-widest uppercase flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"/>
            Vision Feed
          </p>
        </div>

        {/* Video Element */}
        <video
          id="webcam-pip"
          ref={videoRef}
          autoPlay
          playsInline
          className="w-48 h-auto transform scale-x-[-1] opacity-60" // Mirrored & Dimmed
        />
        
        {/* Canvas Overlay */}
        <canvas 
          ref={canvasRef}
          className="absolute top-0 left-0 w-full h-full transform scale-x-[-1]" // Match video mirror
        />

        {/* Scanlines Effect */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-20 bg-[length:100%_2px,3px_100%] pointer-events-none" />
      </div>
    </div>
  );
};

export default HandController;