import React, { useRef } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { CardItem, HandCursor } from '../types';
import { mapRange } from '../utils/math';

interface CardProps {
  item: CardItem;
  cursor: HandCursor;
  isSelected: boolean;
  onClick: () => void;
}

const Card: React.FC<CardProps> = ({ item, cursor, isSelected, onClick }) => {
  const ref = useRef<HTMLDivElement>(null);
  
  // Logic to determine if cursor is over this card
  // Since we are using custom cursor, we calculate bounding box
  const getHoverState = () => {
    if (!ref.current || !cursor.isPresent) return { x: 0, y: 0, isHovering: false };
    
    const rect = ref.current.getBoundingClientRect();
    const isHovering = 
      cursor.x >= rect.left && 
      cursor.x <= rect.right && 
      cursor.y >= rect.top && 
      cursor.y <= rect.bottom;

    if (!isHovering) return { x: 0, y: 0, isHovering: false };

    // Calculate normalized position from center of card (-1 to 1)
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const normX = (cursor.x - centerX) / (rect.width / 2);
    const normY = (cursor.y - centerY) / (rect.height / 2);

    return { x: normX, y: normY, isHovering: true };
  };

  const { x, y, isHovering } = getHoverState();

  // Tilt Effect
  const xSpring = useSpring(0, { stiffness: 100, damping: 20 });
  const ySpring = useSpring(0, { stiffness: 100, damping: 20 });
  const scaleSpring = useSpring(1, { stiffness: 100, damping: 20 });

  React.useEffect(() => {
    if (isHovering && !isSelected) {
      xSpring.set(y * 10); // Rotate X based on Y mouse pos
      ySpring.set(x * -10); // Rotate Y based on X mouse pos
      scaleSpring.set(1.05);
    } else {
      xSpring.set(0);
      ySpring.set(0);
      scaleSpring.set(isSelected ? 1.1 : 1);
    }
  }, [x, y, isHovering, isSelected, xSpring, ySpring, scaleSpring]);

  // Click Trigger via Pinch
  React.useEffect(() => {
    if (isHovering && cursor.isPinching) {
      onClick();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor.isPinching, isHovering]);


  return (
    <motion.div
      ref={ref}
      style={{
        rotateX: xSpring,
        rotateY: ySpring,
        scale: scaleSpring,
        transformStyle: "preserve-3d",
      }}
      className={`relative flex-shrink-0 w-[280px] h-[400px] rounded-2xl cursor-none perspective-1000 ${isSelected ? 'z-20' : 'z-10'}`}
    >
      <div className="absolute inset-0 rounded-2xl overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl transition-colors duration-300 group">
        
        {/* Image Background */}
        <div className="absolute inset-0">
          <img 
            src={item.imageUrl} 
            alt={item.title} 
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
        </div>

        {/* Content */}
        <div className="absolute bottom-0 left-0 w-full p-6 translate-z-20">
          <span className="text-xs font-bold text-emerald-400 tracking-widest uppercase mb-2 block">
            {item.category}
          </span>
          <h3 className="text-2xl font-bold text-white mb-2 leading-tight">
            {item.title}
          </h3>
          <p className={`text-sm text-neutral-300 line-clamp-2 transition-all duration-300 ${isHovering || isSelected ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            {item.description}
          </p>
        </div>

        {/* Glow Effect */}
        {isHovering && (
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at ${mapRange(x, -1, 1, 0, 100)}% ${mapRange(y, -1, 1, 0, 100)}%, rgba(255,255,255,0.15), transparent 40%)`
            }}
          />
        )}
      </div>
    </motion.div>
  );
};

export default Card;