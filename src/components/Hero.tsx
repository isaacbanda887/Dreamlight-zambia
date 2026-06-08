import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Download, ShieldCheck, CheckCircle2, QrCode, ArrowRight } from 'lucide-react';
import { usePWAInstall } from '../usePWAInstall';
import Logo from './Logo';

export default function Hero() {
  const { isInstallable, isInstalled, installApp } = usePWAInstall();

  const handleInstallClick = (e: React.MouseEvent) => {
    if (isInstallable) {
      e.preventDefault();
      installApp();
    } else {
      // Manual scroll if not installable
      const instructions = document.getElementById('manual-guide');
      if (instructions) {
        e.preventDefault();
        instructions.scrollIntoView({ behavior: 'smooth' });
      } else {
        // Fallback to section
        document.getElementById('download')?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <section 
      id="hero"
      className="relative min-h-screen flex items-center overflow-hidden bg-brand-ink"
    >
      <div className="absolute inset-y-0 right-0 w-1/2 hidden lg:block z-0">
        <motion.div 
          initial={{ scale: 1.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.7 }}
          transition={{ duration: 2 }}
          className="w-full h-full"
        >
          <img 
            src="https://images.unsplash.com/photo-1539109132304-35111fe76df0?q=80&w=1920&auto=format&fit=crop" 
            className="w-full h-full object-cover"
            alt="Zambian Luxury"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-ink via-transparent to-transparent" />
        </motion.div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 w-full py-20">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-[1px] bg-brand-gold" />
              <p className="text-[10px] uppercase tracking-[0.5em] font-black text-brand-gold">
                Founded by Isaac D. Banda
              </p>
            </div>

            <h1 className="text-6xl md:text-[10rem] font-serif leading-[0.8] text-white mb-10 tracking-tighter" id="hero-title">
              DREAM<br />
              <span className="italic font-light ml-4 md:ml-20">LIGHT</span><br />
              <span className="text-3xl md:text-5xl uppercase tracking-[0.4em] font-light opacity-90">Zambia</span>
            </h1>

            <div className="space-y-12">
              <p className="text-white font-serif text-xl md:text-2xl max-w-md italic leading-relaxed">
                "Connecting Zambia's elite vendors with customers who demand excellence from the comfort of their homes."
              </p>
              
              <div className="flex flex-wrap items-center gap-8">
                <motion.a 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  href="#shop"
                  className="bg-brand-gold text-brand-ink px-12 py-6 text-[10px] uppercase tracking-[0.3em] font-black flex items-center gap-3 group"
                >
                  Shop From Home <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </motion.a>
                
                  <a 
                    href="#partnerships"
                    className="text-white/80 hover:text-brand-gold transition-colors text-[10px] uppercase tracking-[0.3em] font-black"
                  >
                    Advertise With Us
                  </a>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="absolute bottom-12 left-6 md:left-24 flex items-end gap-12 z-20">
        <div className="hidden md:block">
          <p className="text-[8px] uppercase tracking-[0.5em] text-white/80 rotate-180 custom-vertical-text mb-4">Edition 2024</p>
        </div>
        <div className="flex flex-col gap-2">
          <div className="w-40 h-[1px] bg-white/10 relative overflow-hidden">
            <motion.div 
              animate={{ x: ['-100%', '100%'] }}
              transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
              className="absolute inset-0 bg-brand-gold w-1/2"
            />
          </div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-white font-bold">Discover Excellence</p>
        </div>
      </div>
    </section>
  );
}
