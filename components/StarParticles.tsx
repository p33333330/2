import React, { useEffect, useRef } from 'react';
import { HandCursor } from '../types';

interface StarParticlesProps {
  cursor: HandCursor;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  baseX: number;
  baseY: number;
  density: number;
}

const StarParticles: React.FC<StarParticlesProps> = ({ cursor }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: Particle[] = [];

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initParticles();
    };

    const initParticles = () => {
      particles = [];
      const particleCount = 350; // Number of stars
      
      for (let i = 0; i < particleCount; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const size = Math.random() * 2.5;
        
        // Colors: Mostly gold/amber, some white
        const isGold = Math.random() > 0.3;
        const color = isGold 
          ? `rgba(251, 191, 36, ${Math.random() * 0.8 + 0.2})` // Amber-400
          : `rgba(255, 255, 255, ${Math.random() * 0.8 + 0.2})`;

        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          size,
          color,
          baseX: x,
          baseY: y,
          density: (Math.random() * 30) + 1
        });
      }
    };

    const draw = () => {
      // Clear with trail effect for motion blur
      ctx.fillStyle = 'rgba(11, 16, 38, 0.2)'; // Deep Navy with opacity for trails
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw connection lines between close particles (Constellation effect)
      // Only do this for a subset to save performance
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.1)';
      ctx.lineWidth = 0.5;
      
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Interaction Logic
        if (cursor.isPresent) {
          const dx = cursor.x - p.x;
          const dy = cursor.y - p.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          // Physics Constants
          const maxDistance = 300;
          
          if (distance < maxDistance) {
            // Force calculation
            const forceDirectionX = dx / distance;
            const forceDirectionY = dy / distance;
            
            // STATE: CLOSED FIST -> Strong Attraction (Contraction)
            if (cursor.gesture === 'Closed Fist') {
              const force = (maxDistance - distance) / maxDistance;
              const directionX = forceDirectionX * force * 15; // Strong pull
              const directionY = forceDirectionY * force * 15;
              p.vx += directionX * 0.1;
              p.vy += directionY * 0.1;
            } 
            // STATE: OPEN PALM -> Strong Repulsion (Diffusion/Explosion)
            else if (cursor.gesture === 'Open Palm') {
              const force = (maxDistance - distance) / maxDistance;
              const directionX = -forceDirectionX * force * 20; // Strong push
              const directionY = -forceDirectionY * force * 20;
              p.vx += directionX * 0.2;
              p.vy += directionY * 0.2;
            }
            // STATE: POINTING/HOVER -> Gentle Attraction
            else {
              const force = (maxDistance - distance) / maxDistance;
              const directionX = forceDirectionX * force * 2;
              const directionY = forceDirectionY * force * 2;
              p.vx += directionX * 0.05;
              p.vy += directionY * 0.05;
            }
          }
        }

        // Friction to stop infinite acceleration
        p.vx *= 0.95;
        p.vy *= 0.95;

        // Apply velocity + natural drift
        p.x += p.vx + (Math.random() - 0.5) * 0.2;
        p.y += p.vy + (Math.random() - 0.5) * 0.2;

        // Boundary Check - wrap around
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        // Render Particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        
        // Render Connections (Constellation lines)
        for (let j = i; j < particles.length; j++) {
           const p2 = particles[j];
           const dx = p.x - p2.x;
           const dy = p.y - p2.y;
           const dist = Math.sqrt(dx*dx + dy*dy);
           
           if (dist < 80) {
             ctx.beginPath();
             ctx.moveTo(p.x, p.y);
             ctx.lineTo(p2.x, p2.y);
             ctx.stroke();
           }
        }
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    draw();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [cursor]);

  return (
    <canvas 
      ref={canvasRef} 
      className="fixed top-0 left-0 w-full h-full z-0 pointer-events-none bg-[#0b1026]"
    />
  );
};

export default StarParticles;