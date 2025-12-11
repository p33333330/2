import React, { useState } from 'react';
import HandController from './components/HandController';
import Cursor from './components/Cursor';
import Gallery from './components/Gallery';
import StarParticles from './components/StarParticles';
import { HandCursor, GestureType } from './types';
import { INITIAL_CARDS } from './constants';
import { Loader2, Camera, Hand, ScanFace, Sparkles } from 'lucide-react';

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [cursor, setCursor] = useState<HandCursor>({
    x: 0,
    y: 0,
    isPinching: false,
    isPresent: false,
    gesture: 'Unknown',
  });

  return (
    <div className="relative w-full h-screen bg-black text-white overflow-hidden select-none">
      {/* Interactive Background System */}
      <StarParticles cursor={cursor} />

      {/* Core Logic & Visual HUD */}
      <HandController 
        onCursorUpdate={setCursor} 
        setIsLoading={setIsLoading} 
      />

      {/* Visual Cursor Overlay */}
      <Cursor cursor={cursor} />

      {/* UI Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center w-full h-full space-y-6 animate-pulse z-50 relative">
          <div className="relative">
             <div className="absolute inset-0 bg-emerald-500/20 blur-xl rounded-full" />
             <Loader2 className="w-12 h-12 text-emerald-400 animate-spin relative z-10" />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-xl font-light tracking-[0.2em] uppercase">Initializing Vision Systems</h2>
            <p className="text-neutral-500 text-sm">Please allow camera access</p>
          </div>
        </div>
      ) : (
        <>
           {/* Header */}
           <header className="fixed top-0 left-0 w-full p-8 z-40 flex justify-between items-start pointer-events-none">
             <div>
               <h1 className="text-3xl font-bold tracking-tight">GESTURE<span className="text-emerald-500">FLOW</span></h1>
               <p className="text-xs text-neutral-400 tracking-widest uppercase mt-1">Spatial Interface v1.0</p>
             </div>
             <div className="flex flex-col items-end gap-2 text-xs text-neutral-500 font-mono">
               <div className="flex items-center gap-2">
                  <Camera size={14} className={cursor.isPresent ? "text-emerald-500" : "text-red-500"} />
                  <span>SENSOR: {cursor.isPresent ? "ONLINE" : "OFFLINE"}</span>
               </div>
               <div className="flex items-center gap-2">
                  <ScanFace size={14} className="text-emerald-500" />
                  <span>GESTURE: <span className="text-white font-bold">{cursor.gesture.toUpperCase()}</span></span>
               </div>
               
               {/* Contextual Action Feedback */}
               {cursor.gesture === 'Open Palm' && (
                 <div className="flex items-center gap-2 animate-pulse text-amber-400">
                    <Sparkles size={14} />
                    <span>PARTICLES: DIFFUSE</span>
                 </div>
               )}
               {cursor.gesture === 'Closed Fist' && (
                 <div className="flex items-center gap-2 animate-pulse text-emerald-400">
                    <Hand size={14} />
                    <span>PARTICLES: CONTRACT</span>
                 </div>
               )}
             </div>
           </header>

           {/* Main Interaction Area */}
           <Gallery cursor={cursor} items={INITIAL_CARDS} />
        </>
      )}
    </div>
  );
};

export default App;