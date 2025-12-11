import React from 'react';
import { motion } from 'framer-motion';
import { HandCursor } from '../types';

interface CursorProps {
  cursor: HandCursor;
}

const Cursor: React.FC<CursorProps> = ({ cursor }) => {
  if (!cursor.isPresent) return null;

  return (
    <motion.div
      className="fixed pointer-events-none z-50 flex items-center justify-center"
      animate={{
        x: cursor.x - 20, // Center offset
        y: cursor.y - 20,
      }}
      transition={{
        type: "tween",
        ease: "linear",
        duration: 0 // We handle smoothing in the data source, so instant render here avoids double-lag
      }}
    >
      {/* Outer Glow Ring */}
      <motion.div
        className={`rounded-full border-2 ${cursor.isPinching ? 'border-emerald-400 bg-emerald-500/20' : 'border-white bg-white/10'} backdrop-blur-sm`}
        animate={{
          width: cursor.isPinching ? 20 : 40,
          height: cursor.isPinching ? 20 : 40,
        }}
        transition={{ duration: 0.2 }}
      />
      
      {/* Center Dot */}
      <div className={`absolute w-2 h-2 rounded-full ${cursor.isPinching ? 'bg-emerald-400' : 'bg-white'}`} />
      
      {/* Optional: Label */}
      <motion.div 
        className="absolute top-12 left-0 text-[10px] tracking-widest uppercase text-white/50 whitespace-nowrap"
        animate={{ opacity: cursor.isPinching ? 1 : 0 }}
      >
        Active
      </motion.div>
    </motion.div>
  );
};

export default Cursor;