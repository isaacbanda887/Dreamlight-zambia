import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

interface PromotionalBannerProps {
  onOpenAds: () => void;
}

export default function PromotionalBanner({ onOpenAds }: PromotionalBannerProps) {
  return (
    <motion.div 
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      className="bg-brand-gold text-brand-ink py-2 px-6 overflow-hidden relative cursor-pointer hover:bg-brand-gold/90 transition-colors group"
      id="promo-banner"
      onClick={onOpenAds}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 text-center">
        <Sparkles size={14} className="animate-pulse" />
        <p className="text-[10px] md:text-sm uppercase tracking-[0.2em] font-bold">
          Marketplace Placements: <span className="underline decoration-2 underline-offset-4 font-black">ZMW 500 Monthly</span> (Boutique Category) or Premium <span className="underline decoration-2 underline-offset-4 font-black">ZMW 1,500 Monthly</span> (Elite Category)
        </p>
        <Sparkles size={14} className="animate-pulse" />
        <div className="hidden lg:flex items-center gap-2 bg-brand-ink/10 px-3 py-1 rounded-full text-[8px] font-black group-hover:bg-brand-ink group-hover:text-brand-gold transition-colors ml-4">
          Open Ads Dashboard
        </div>
      </div>
    </motion.div>
  );
}
