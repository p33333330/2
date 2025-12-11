import React, { useRef, useState, useEffect } from 'react';
import { motion, useSpring, useMotionValue } from 'framer-motion';
import Card from './Card';
import { CardItem, HandCursor } from '../types';
import { generateCardDescription } from '../services/geminiService';

interface GalleryProps {
  cursor: HandCursor;
  items: CardItem[];
}

const Gallery: React.FC<GalleryProps> = ({ cursor, items }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [aiText, setAiText] = useState<Record<string, string>>({});
  
  // Horizontal Scroll Logic
  const x = useSpring(0, { stiffness: 400, damping: 30 });
  const dragStartX = useRef<number>(0);
  const scrollStartX = useRef<number>(0);
  const isDragging = useRef<boolean>(false);

  // Scroll Boundary Calculation
  const maxScroll = (items.length * 300) - window.innerWidth + 100; // Approx width calculation

  useEffect(() => {
    // If pinching and no card is selected (or we are in a neutral zone), initiate scroll
    if (cursor.isPinching) {
      if (!isDragging.current) {
        // Start Drag
        isDragging.current = true;
        dragStartX.current = cursor.x;
        scrollStartX.current = x.get();
      } else {
        // Continue Drag
        const delta = cursor.x - dragStartX.current;
        const newScroll = scrollStartX.current + delta * 1.5; // 1.5 multiplier for faster scroll
        
        // Clamp scroll
        const clamped = Math.min(100, Math.max(newScroll, -maxScroll));
        x.set(clamped);
      }
    } else {
      isDragging.current = false;
    }
  }, [cursor, maxScroll, x]);

  const handleCardClick = async (item: CardItem) => {
    if (selectedId === item.id) {
        setSelectedId(null);
        return;
    }
    
    setSelectedId(item.id);
    
    // Simulate AI loading or fetch real AI
    if (!aiText[item.id]) {
      setAiText(prev => ({ ...prev, [item.id]: "Thinking..." }));
      const desc = await generateCardDescription(item.title);
      setAiText(prev => ({ ...prev, [item.id]: desc }));
    }
  };

  return (
    <div className="relative w-full h-screen flex items-center overflow-hidden">
      
      {/* Scrollable Track - Z index higher than particles */}
      <motion.div 
        ref={containerRef}
        style={{ x }}
        className="flex items-center gap-8 pl-[10vw] pr-[10vw] z-10"
      >
        {items.map((item) => (
          <div key={item.id} className="relative group">
             <Card 
               item={{
                 ...item,
                 description: selectedId === item.id && aiText[item.id] ? aiText[item.id] : item.description
               }} 
               cursor={cursor}
               isSelected={selectedId === item.id}
               onClick={() => handleCardClick(item)}
             />
             
             {/* Selection Indicator */}
             {selectedId === item.id && (
               <motion.div 
                layoutId="active-indicator"
                className="absolute -bottom-12 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-500 rounded-full shadow-[0_0_20px_rgba(16,185,129,0.5)]"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
               />
             )}
          </div>
        ))}
      </motion.div>

      {/* Tutorial / Status Overlay */}
      <div className="absolute bottom-10 left-10 z-50 text-neutral-500 text-sm font-light tracking-widest uppercase">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${cursor.isPinching ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-700'}`} />
            <span>{cursor.isPinching ? 'GRIPPING' : 'HOVERING'}</span>
          </div>
          <div className="w-px h-4 bg-neutral-800" />
          <span>Pinch & Drag to Scroll</span>
        </div>
      </div>

    </div>
  );
};

export default Gallery;