import React from 'react';
import { motion } from 'motion/react';
import { Award, Zap, Shield, Crown, Sparkles, Gem } from 'lucide-react';

const PARTNERS = [
  { name: 'Elite Capital', icon: <Crown size={16} />, desc: 'Global Finance' },
  { name: 'Z-Net Global', icon: <Zap size={16} />, desc: 'Telecommunications' },
  { name: 'Zambian Heritage', icon: <Gem size={16} />, desc: 'Fine Jewelry' },
  { name: 'Copperbelt Pro', icon: <Shield size={16} />, desc: 'Mining & Industry' },
  { name: 'Victoria Power', icon: <Sparkles size={16} />, desc: 'Energy Solutions' },
  { name: 'Harvest Hub', icon: <Award size={16} />, desc: 'Retail Giants' },
  { name: 'Zambia Air', icon: <Zap size={16} />, desc: 'Aviation Leader' },
  { name: 'TechValley', icon: <Crown size={16} />, desc: 'Software Titans' },
];

export default function PartnerStrip() {
  return (
    <div className="bg-brand-ink/5 py-12 border-y border-brand-ink/5 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 mb-8">
        <h2 className="text-[10px] uppercase tracking-[0.4em] font-black opacity-60 text-center">
          The <span className="italic">Authorized</span> Inner Circle
        </h2>
      </div>
      
      <div className="flex overflow-hidden group">
        <div className="flex animate-scroll whitespace-nowrap gap-12 py-4">
          {[...PARTNERS, ...PARTNERS].map((partner, idx) => (
            <motion.div 
              key={`${partner.name}-${idx}`}
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-4 px-8 py-4 bg-brand-paper rounded-2xl border border-brand-ink/10 shadow-sm transition-all hover:bg-brand-ink hover:text-brand-paper hover:border-brand-gold cursor-default shrink-0"
            >
              <div className="text-brand-gold">{partner.icon}</div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest">{partner.name}</p>
                <p className="text-[8px] uppercase tracking-wider text-brand-ink/70 font-bold">{partner.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
