import { motion } from 'motion/react';

interface GlassBackgroundProps {
  colors: string[];
}

export const GlassBackground = ({ colors }: GlassBackgroundProps) => {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-white dark:bg-slate-950">
      {/* Noise Texture Overlay */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none z-10" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }} />
      
      <div className="absolute inset-0 opacity-40 dark:opacity-60">
        {colors.map((color, i) => (
          <motion.div
            key={i}
            className="absolute w-[80vw] h-[80vh] rounded-full blur-[100px]"
            style={{ 
              backgroundColor: color,
              left: `${(i * 30) % 80}%`,
              top: `${(i * 40) % 80}%`,
            }}
            animate={{
              x: [0, 150, -150, 0],
              y: [0, -150, 150, 0],
              scale: [1, 1.4, 0.7, 1],
            }}
            transition={{
              duration: 20 + i * 10,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
      <div className="absolute inset-0 backdrop-blur-[120px]" />
    </div>
  );
};
