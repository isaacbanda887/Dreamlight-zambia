import { Download, Quote } from 'lucide-react';
import { motion } from 'motion/react';

export default function CEOSection() {
  return (
    <section id="ceo" className="py-24 px-6 overflow-hidden bg-brand-ink text-brand-paper">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
        >
          <div className="relative aspect-[4/5] max-w-sm mx-auto md:mx-0">
            <div className="absolute -top-4 -left-4 w-full h-full border border-brand-gold/30 rounded-2xl z-0" />
            <img 
              src="/src/assets/images/isaac_d_banda_ceo_1778569958040.png" 
              alt="Isaac D. Banda"
              className="relative z-10 w-full h-full object-cover rounded-2xl shadow-2xl grayscale hover:grayscale-0 transition-all duration-700"
              referrerPolicy="no-referrer"
            />
            <div className="absolute bottom-8 -right-8 z-20 bg-brand-gold text-brand-ink px-8 py-4 rotate-3 shadow-xl">
              <p className="text-[10px] uppercase tracking-widest font-black mb-1 underline underline-offset-4">CEO & Founder</p>
              <h4 className="text-xl font-serif">Isaac D. Banda</h4>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="flex flex-col gap-8"
        >
          <div className="flex flex-col gap-2">
            <p className="text-xs uppercase tracking-widest text-brand-gold font-black">About CEO Isaac D. Banda</p>
            <h2 className="text-4xl md:text-5xl font-serif">The Mind Behind <span className="italic">Dream Light</span></h2>
          </div>

          <div className="relative">
            <Quote className="absolute -left-8 -top-4 text-brand-gold/20" size={64} />
            <p className="text-2xl md:text-3xl font-serif leading-tight italic text-brand-gold">
              "We aren't just selling clothes; we are illuminating the pride and style of Zambia through every stitch."
            </p>
          </div>

          <div className="space-y-6 text-brand-paper/70 font-light leading-relaxed text-sm md:text-base">
            <p>
              Isaac D. Banda is a visionary entrepreneur dedicated to redefining the Zambian fashion landscape. With a deep-rooted passion for excellence and local industry, he founded <span className="text-brand-gold font-medium">Dream Light</span> to bridge the gap between world-class quality and Zambian accessibility.
            </p>
            <p>
              His vision is clear: to establish a platform where quality isn't a luxury, but a standard for every Zambian citizen. By focusing on elite textiles and modern aesthetics, Isaac continues to lead Dream Light as the premier destination for forward-thinking style in the nation.
            </p>
          </div>

          <div className="pt-8 flex flex-wrap items-center gap-12">
            <div className="border-l-2 border-brand-gold pl-4">
              <p className="text-2xl font-serif text-brand-gold">NATIONWIDE</p>
              <p className="text-[10px] uppercase tracking-widest opacity-50">Logistics Network</p>
            </div>
            <div className="border-l-2 border-brand-gold pl-4">
              <p className="text-2xl font-serif text-brand-gold">ELITE</p>
              <p className="text-[10px] uppercase tracking-widest opacity-50">Cotton Standards</p>
            </div>
          </div>
          
          <div className="pt-6">
            <button 
              onClick={() => {
                const content = `Dream Light for Clothes in Zambia\nCEO: Isaac D. Banda\n\nVision: To define the future of Zambian style through quality, accessibility, and local pride.\n\n"Every garment represents a dream of economic growth and personal expression for our country."\n\n© ${new Date().getFullYear()} Dream Light Zambia`;
                const blob = new Blob([content], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'Dream-Light-Vision.txt';
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="bg-brand-gold text-brand-ink px-10 py-5 rounded-full text-[10px] uppercase tracking-widest font-black flex items-center gap-3 hover:scale-105 hover:bg-white transition-all shadow-xl shadow-brand-gold/10"
            >
              <Download size={16} /> Download Executive Vision
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
