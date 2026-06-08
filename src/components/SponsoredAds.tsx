import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ShieldCheck, Star, ArrowUpRight } from 'lucide-react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

interface AdItem {
  id: string;
  partner: string;
  title: string;
  description: string;
  image: string;
  cta: string;
  tag: string;
  link?: string;
}

const ADS: AdItem[] = [
  {
    id: 'ad1',
    partner: 'Savannah Estates',
    title: 'Luxury Living Reimagined',
    description: 'Exclusive villa rentals in the heart of Lower Zambezi. Experience wilderness in peak comfort.',
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=1200&auto=format&fit=crop',
    cta: 'Explore Estates',
    tag: 'Elite Partner',
    link: 'https://wa.me/260770185858?text=I%27m%20interested%20in%20Savannah%20Estates%20via%20Dream%20Light'
  },
  {
    id: 'ad2',
    partner: 'Kagem Mining',
    title: 'The Green Heart of Zambia',
    description: 'World-class ethically sourced emeralds. Precision cut, naturally flawless.',
    image: 'https://images.unsplash.com/photo-1551028752-ef3564972888?q=80&w=1200&auto=format&fit=crop',
    cta: 'View Collection',
    tag: 'Authentic',
    link: 'https://wa.me/260770185858?text=I%27m%20interested%20in%20Kagem%20Mining%20Emeralds%20via%20Dream%20Light'
  }
];

interface SponsoredAdsProps {
  onInquire?: () => void;
}

export default function SponsoredAds({ onInquire }: SponsoredAdsProps) {
  const [dynamicAds, setDynamicAds] = useState<AdItem[]>([]);

  useEffect(() => {
    const q = query(
      collection(db, 'registrations'), 
      where('status', '==', 'approved')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const activePlacements = snapshot.docs.map(doc => {
        const data = doc.data();
        return { id: doc.id, ...data };
      }).filter((ad: any) => {
        // Enforce trial/payment subscription rules
        if (!ad.createdAt) return true; // fallback
        const createdDate = ad.createdAt.toDate ? ad.createdAt.toDate() : new Date(ad.createdAt);
        const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
        const elapsed = new Date().getTime() - createdDate.getTime();
        const isWithinTrial = elapsed < thirtyDaysInMs;
        
        // Active if within 30 days free trial, OR if subsequent monthly payment has been verified by CEO Banda
        return isWithinTrial || ad.isMonthlyPaid === true;
      });

      // Filter only those registered with an ad tier (featured or standard)
      const placementsWithAds = activePlacements.filter((ad: any) => ad.adTier && ad.adTier !== 'none');

      // Map registrations to actual AdItem format
      const formatted = placementsWithAds.map((ad: any) => ({
        id: ad.id,
        partner: ad.businessName,
        title: `${ad.businessName} Showcase`,
        description: ad.description || `Browse the verified collection in the DLZM ${ad.category} showcase.`,
        image: ad.category === 'Cars' 
          ? 'https://images.unsplash.com/photo-1617788138017-80ad40651399?q=80&w=1200&auto=format&fit=crop'
          : (ad.category === 'Agriculture'
            ? 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?q=80&w=1200&auto=format&fit=crop'
            : 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=1200&auto=format&fit=crop'),
        cta: `Discover ${ad.category}`,
        tag: ad.adTier === 'featured' ? 'Featured Slot' : 'Standard Slot',
        link: `https://wa.me/${ad.phone.replace(/[^0-9]/g, '') || '260770185858'}?text=I%27m%20interested%20in%20your%25DLZM%25listings`
      }));

      setDynamicAds(formatted);
    });

    return () => unsubscribe();
  }, []);

  const allAds = [...ADS, ...dynamicAds];

  return (
    <section className="py-32 px-6 bg-brand-ink text-white overflow-hidden relative">
      <div className="absolute top-0 right-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-1/4 -right-20 text-[20vw] font-serif italic text-white/5 whitespace-nowrap">
          The Future of Zambia
        </div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-24 gap-12">
          <div className="max-w-2xl">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="flex items-center gap-4 mb-6"
            >
              <div className="w-12 h-[1px] bg-brand-gold" />
              <span className="text-[10px] uppercase tracking-[0.4em] font-black text-brand-gold">
                Exclusive Partnerships
              </span>
            </motion.div>
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              viewport={{ once: true }}
              className="text-5xl md:text-8xl font-serif tracking-tighter leading-[0.9]"
            >
              The <span className="italic font-light">Partner</span> <br /> 
              <span className="text-brand-gold">Chronicles</span>
            </motion.h2>
          </div>
          <div className="bg-white/5 backdrop-blur-xl p-8 border border-white/10 rounded-sm">
            <p className="text-[10px] uppercase tracking-widest font-black opacity-40 mb-4">Verification Check</p>
            <div className="flex items-center gap-3">
              <ShieldCheck className="text-brand-gold" size={24} />
              <div className="text-xs uppercase tracking-widest font-bold">Verified Luxury Partner</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20">
          {allAds.map((ad, idx) => (
            <motion.div
              key={ad.id}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.3, duration: 1 }}
              viewport={{ once: true }}
              className="group"
            >
              <div className="relative aspect-[3/4] md:aspect-[16/10] overflow-hidden mb-10">
                <img 
                  src={ad.image} 
                  alt={ad.title}
                  className="w-full h-full object-cover transition-transform duration-[3000ms] group-hover:scale-110 ease-out"
                />
                <div className="absolute inset-0 bg-brand-ink/20 group-hover:bg-brand-ink/40 transition-colors duration-700" />
                <div className="absolute bottom-10 left-10 overflow-hidden">
                  <motion.div 
                    initial={{ y: '100%' }}
                    whileInView={{ y: 0 }}
                    transition={{ delay: 0.5, duration: 0.8 }}
                    className="flex items-center gap-4"
                  >
                    <div className="w-8 h-[1px] bg-brand-gold" />
                    <span className="text-[10px] uppercase tracking-[0.3em] font-black text-brand-gold bg-brand-ink/80 px-4 py-2 backdrop-blur-md">
                      {ad.partner}
                    </span>
                  </motion.div>
                </div>
              </div>

              <div className="space-y-6 max-w-lg">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-brand-gold" />
                  <span className="text-[10px] uppercase font-black tracking-[0.2em] opacity-60">{ad.tag}</span>
                </div>
                <h3 className="text-4xl font-serif tracking-tight font-light transition-colors group-hover:text-brand-gold duration-500">
                  {ad.title}
                </h3>
                <p className="text-white/40 leading-relaxed font-serif text-lg italic italic-small">
                  "{ad.description}"
                </p>
                <div className="pt-4 overflow-hidden">
                  <motion.button 
                    whileHover={{ x: 10 }}
                    onClick={() => ad.link && window.open(ad.link, '_blank')}
                    className="flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] font-black border-b border-brand-gold pb-2"
                  >
                    {ad.cta} <ArrowUpRight size={14} className="text-brand-gold" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-32 p-16 bg-white/[0.02] border border-white/5 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-1 h-full bg-brand-gold" />
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
            <div className="text-left max-w-xl">
              <h4 className="text-3xl font-serif mb-4">Elevate your brand alongside <span className="italic text-brand-gold">the Elite.</span></h4>
              <p className="text-white/40 text-sm font-light leading-relaxed mb-4">
                Join a curated network of visionary partners. We provide a unparalleled platform to connect with Zambia's leading professionals and cultural icons.
              </p>
              <div className="flex items-center gap-2 text-brand-gold/60">
                <Star size={10} fill="currentColor" />
                <span className="text-[8px] uppercase tracking-[0.3em] font-black">All placements subject to verified partner fees</span>
              </div>
            </div>
            <button 
              onClick={onInquire}
              className="px-12 py-5 bg-brand-gold text-brand-ink text-[10px] font-black uppercase tracking-[0.4em] hover:bg-white transition-all transform hover:-translate-y-1 shadow-2xl shrink-0"
            >
              Submit Application
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
