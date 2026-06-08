import { motion } from 'motion/react';

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
}

export default function Logo({ className = '', iconOnly = false }: LogoProps) {
  return (
    <div className={`flex items-center gap-3 group shrink-0 ${className}`} id="brand-logo-elite">
      <div className="relative flex items-center justify-center">
        {/* The Emblem: Geometric DL Monogram */}
        <motion.div 
          animate={{ rotate: [0, 5, 0, -5, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="relative z-10"
        >
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 md:w-9 md:h-9">
            {/* Outer Circle of Light */}
            <circle cx="16" cy="16" r="15" stroke="currentColor" strokeWidth="0.5" className="text-brand-gold opacity-30" />
            <circle cx="16" cy="16" r="15" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 4" className="text-brand-gold animate-[spin_20s_linear_infinite]" />
            
            {/* Monogram Structure */}
            <path d="M12 8V24M12 8H18C21.3137 8 24 10.6863 24 14V14C24 17.3137 21.3137 20 18 20H12" stroke="currentColor" strokeWidth="1.5" className="text-brand-gold" strokeLinecap="round" />
            <path d="M14 24H22" stroke="currentColor" strokeWidth="1.5" className="text-brand-gold" strokeLinecap="round" />
            
            {/* Light Point */}
            <circle cx="16" cy="16" r="1.5" fill="currentColor" className="text-brand-gold animate-pulse" />
          </svg>
        </motion.div>
        
        {/* Glow Effect */}
        <div className="absolute inset-0 bg-brand-gold/20 blur-xl rounded-full scale-150 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
      </div>
      
      {!iconOnly && (
        <div className="flex flex-col -space-y-1">
          <span className="text-lg md:text-xl font-serif tracking-[0.1em] text-brand-ink leading-tight font-black italic">
            DREAM<span className="text-brand-gold font-medium not-italic">LIGHT</span>
          </span>
          <span className="text-[7px] uppercase tracking-[0.4em] font-bold text-brand-gold opacity-60">
            ZAMBIA • EST 2024
          </span>
        </div>
      )}
    </div>
  );
}
