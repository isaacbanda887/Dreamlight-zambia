import React from 'react';
import { motion } from 'motion/react';
import { Quote, ArrowRight, Zap, Target, Award } from 'lucide-react';

interface StorySectionProps {
  onOpenReg: () => void;
}

export default function StorySection({ onOpenReg }: StorySectionProps) {
  return (
    <section id="vision" className="py-32 px-6 bg-brand-ink text-brand-paper overflow-hidden">
      <div className="max-w-7xl mx-auto">
        {/* Creative Bento Grid for Vision & CEO */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-32">
          {/* Main CEO Photo & Label */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="lg:col-span-5 relative group"
          >
            <div className="aspect-[4/5] rounded-[40px] overflow-hidden grayscale hover:grayscale-0 transition-all duration-1000 shadow-2xl">
              <img 
                src="/src/assets/images/isaac_d_banda_ceo_1778569958040.png" 
                alt="Isaac D. Banda" 
                className="w-full h-full object-cover scale-105 group-hover:scale-100 transition-transform duration-1000"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="absolute top-12 -right-4 bg-brand-gold text-brand-ink p-8 rounded-2xl rotate-6 shadow-xl backdrop-blur-md border border-white/20">
              <p className="text-[10px] uppercase tracking-widest font-black mb-1 underline underline-offset-4 decoration-2">Founding Visionary</p>
              <h4 className="text-2xl font-serif">Isaac D. Banda</h4>
            </div>
          </motion.div>

          {/* Vision Statement & Experience */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-12">
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 text-brand-gold">
                <div className="h-[1px] w-12 bg-current" />
                <span className="text-[10px] uppercase tracking-[0.4em] font-black">Our Narrative</span>
              </div>
              <h2 className="text-5xl md:text-7xl font-serif leading-tight">
                Crafting the <span className="italic">Zambian</span> <br /> 
                <span className="text-brand-gold">Excellence</span>
              </h2>
            </motion.div>

            <motion.div 
               initial={{ opacity: 0 }}
               whileInView={{ opacity: 1 }}
               viewport={{ once: true }}
               transition={{ delay: 0.2 }}
               className="relative border-l border-brand-gold/30 pl-8 space-y-8"
            >
              <Quote className="absolute -left-4 -top-8 text-brand-gold/10" size={80} />
              <p className="text-2xl md:text-3xl font-serif italic text-brand-gold leading-tight">
                "We aren't just selling clothes; we are illuminating the pride and style of Zambia through every stitch."
              </p>
              <div className="space-y-6 text-brand-paper/60 font-light leading-relaxed max-w-xl">
                <p>
                  Every piece in the Dream Light collection represents more than just fashion. It represents our commitment to economic empowerment and national pride.
                </p>
                <div className="grid grid-cols-2 gap-8 pt-4">
                  <div>
                    <p className="text-3xl font-serif text-white mb-1">100%</p>
                    <p className="text-[10px] uppercase tracking-widest opacity-50">Authentic Curation</p>
                  </div>
                  <div>
                    <p className="text-3xl font-serif text-white mb-1">24/7</p>
                    <p className="text-[10px] uppercase tracking-widest opacity-50">Nationwide Reach</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Partnership / How it Works section - Neatly Structured */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-10 bg-white/5 rounded-[40px] flex flex-col justify-between border border-white/5 group hover:border-brand-gold/20 transition-all cursor-default lg:col-span-1">
            <Zap className="text-brand-gold mb-12" size={32} />
            <div>
              <h3 className="text-xl font-serif mb-4">Swift Listing</h3>
              <p className="text-xs text-brand-paper/40 font-light leading-relaxed">
                Upload your curated assets to our elite catalog with zero friction.
              </p>
            </div>
          </div>

          <div className="p-10 bg-brand-gold text-brand-ink rounded-[40px] flex flex-col justify-between shadow-2xl lg:col-span-1">
            <Target className="mb-12" size={32} />
            <div>
              <h3 className="text-xl font-serif mb-4">Targeted Reach</h3>
              <p className="text-xs font-bold leading-relaxed opacity-70">
                Weekly and monthly slots optimized for maximum Zambian market penetration.
              </p>
            </div>
          </div>

          <div className="p-10 bg-white/5 rounded-[40px] flex flex-col justify-between border border-white/5 group hover:border-brand-gold/20 transition-all cursor-default lg:col-span-2">
            <div className="flex justify-between items-start mb-12">
              <Award className="text-brand-gold" size={32} />
              <button 
                onClick={onOpenReg}
                className="bg-brand-paper text-brand-ink w-12 h-12 rounded-full flex items-center justify-center hover:bg-brand-gold transition-colors"
              >
                <ArrowRight size={20} />
              </button>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="text-[10px] uppercase tracking-widest font-black opacity-40">Partnership</span>
                <div className="flex-1 h-[1px] bg-white/10" />
              </div>
              <h3 className="text-4xl font-serif mb-2">Vendor <span className="italic">Elevations</span></h3>
              <p className="text-xs text-brand-paper/40 font-light leading-relaxed max-w-sm mb-6">
                Apply to become a verified Dream Light partner. We provide the ecosystem; you provide the excellence.
              </p>
              <div className="flex gap-4">
                <div className="bg-white/10 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">K500 / month (Boutique)</div>
                <div className="bg-white/10 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border border-brand-gold/30">K1,500 / month (Elite)</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
