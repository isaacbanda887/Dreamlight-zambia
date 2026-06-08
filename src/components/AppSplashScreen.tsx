import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface AppSplashScreenProps {
  onComplete: () => void;
}

export default function AppSplashScreen({ onComplete }: AppSplashScreenProps) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timer1 = setTimeout(() => setStage(1), 800);
    const timer2 = setTimeout(() => setStage(2), 2000);
    const timer3 = setTimeout(() => onComplete(), 3500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [onComplete]);

  return (
    <motion.div 
      initial={{ opacity: 1 }}
      exit={{ y: '-100%' }}
      transition={{ duration: 1.2, ease: [0.76, 0, 0.24, 1] }}
      className="fixed inset-0 z-[9999] bg-brand-ink flex items-center justify-center overflow-hidden"
    >
      {/* Background Ambience */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.3, 0.1]
          }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute -top-1/4 -right-1/4 w-[80vw] h-[80vw] bg-brand-gold blur-[150px] rounded-full"
        />
        <motion.div 
          animate={{ 
            scale: [1.2, 1, 1.2],
            opacity: [0.05, 0.2, 0.05]
          }}
          transition={{ duration: 10, repeat: Infinity }}
          className="absolute -bottom-1/4 -left-1/4 w-[60vw] h-[60vw] bg-brand-gold blur-[120px] rounded-full"
        />
      </div>

      <div className="relative z-10 flex flex-col items-center">
        {/* The Animated DL Monogram */}
        <div className="relative w-40 h-40 mb-12">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            {/* Outer Ring */}
            <motion.circle
              cx="50" cy="50" r="48"
              stroke="#c5a059"
              strokeWidth="0.5"
              fill="none"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.2 }}
              transition={{ duration: 2, ease: "easeInOut" }}
            />
            
            {/* Rotating Particles */}
            <motion.circle
              cx="50" cy="50" r="48"
              stroke="#c5a059"
              strokeWidth="2"
              strokeDasharray="1 15"
              fill="none"
              animate={{ rotate: 360 }}
              transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            />

            {/* DL Monogram */}
            <motion.path
              d="M35 30V70M35 30H55C63.2843 30 70 36.7157 70 45V45C70 53.2843 63.2843 60 55 60H35"
              stroke="#c5a059"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.5, delay: 0.5, ease: "easeInOut" }}
            />
            <motion.path
              d="M40 70H65"
              stroke="#c5a059"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1, delay: 1.2, ease: "easeInOut" }}
            />

            {/* Glowing Center */}
            <motion.circle
              cx="50" cy="50" r="2"
              fill="#c5a059"
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.5, 1] }}
              transition={{ delay: 2, duration: 0.5 }}
            />
          </svg>
        </div>

        {/* Text Sequence */}
        <div className="h-20 text-center flex flex-col items-center">
          <AnimatePresence mode="wait">
            {stage === 1 && (
              <motion.div
                key="luxury"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-white/90 text-[10px] uppercase tracking-[0.8em] font-black"
              >
                Defining Luxury
              </motion.div>
            )}
            {stage >= 2 && (
              <motion.div
                key="brand"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center"
              >
                <h2 className="text-white text-4xl md:text-5xl font-serif tracking-widest uppercase mb-2">
                  Dream <span className="italic font-light text-brand-gold">Light</span>
                </h2>
                <div className="w-12 h-[1px] bg-brand-gold mb-2" />
                <span className="text-white/80 text-[8px] uppercase tracking-[0.4em] font-normal">
                  Professional Excellence since 24
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Progress Line */}
      <div className="absolute bottom-20 left-1/2 -translate-x-1/2 w-40 h-[1px] bg-white/10 overflow-hidden">
        <motion.div 
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 3.5, ease: "easeInOut" }}
          className="w-full h-full bg-brand-gold"
        />
      </div>
    </motion.div>
  );
}
