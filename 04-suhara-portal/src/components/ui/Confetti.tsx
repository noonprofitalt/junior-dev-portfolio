import { motion } from 'motion/react';
import { useState } from 'react';

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  angle: number;
  velocity: number;
  scale: number;
  rotation: number;
  duration: number;
}

export function Confetti() {
  const [particles] = useState<Particle[]>(() => {
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
    return Array.from({ length: 50 }).map((_, i) => ({
      id: i,
      x: 50,
      y: 50,
      color: colors[Math.floor(Math.random() * colors.length)],
      angle: Math.random() * Math.PI * 2,
      velocity: 5 + Math.random() * 15,
      scale: 0.5 + Math.random() * 1,
      rotation: Math.random() * 360,
      duration: 1.5 + Math.random() * 1,
    }));
  });

  return (
    <div className="fixed inset-0 pointer-events-none z-100 flex items-center justify-center overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ 
            x: 0, 
            y: 0, 
            scale: 0,
            rotate: 0,
            opacity: 1 
          }}
          animate={{ 
            x: Math.cos(p.angle) * p.velocity * 40,
            y: Math.sin(p.angle) * p.velocity * 40 + 200, // gravity effect
            scale: 0,
            rotate: p.rotation + 360,
            opacity: 0
          }}
          transition={{ 
            duration: p.duration, 
            ease: 'easeOut' 
          }}
          className="absolute w-3 h-3 rounded-sm"
          style={{ backgroundColor: p.color }}
        />
      ))}
    </div>
  );
}
