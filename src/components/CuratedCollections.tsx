import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';

const COLLECTIONS = [
  {
    id: 'c1',
    title: 'The Royal Edition',
    subtitle: 'Fall 2024',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop',
    size: 'large',
    category: 'Elite'
  },
  {
    id: 'c2',
    title: 'Minimal Tech',
    subtitle: 'Innovation Suite',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800&auto=format&fit=crop',
    size: 'small',
    category: 'Tech'
  },
  {
    id: 'c3',
    title: 'Savannah Home',
    subtitle: 'Interior Grace',
    image: 'https://images.unsplash.com/photo-1616489953149-755e14e2a230?q=80&w=800&auto=format&fit=crop',
    size: 'small',
    category: 'Home'
  },
  {
    id: 'c4',
    title: 'Lusaka After Dark',
    subtitle: 'Evening Gala',
    image: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?q=80&w=800&auto=format&fit=crop',
    size: 'medium',
    category: 'Lifestyle'
  }
];

interface CuratedCollectionsProps {
  onSelectCategory: (category: string) => void;
}

export default function CuratedCollections({ onSelectCategory }: CuratedCollectionsProps) {
  return (
    <section className="py-32 px-6 bg-brand-paper overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-end mb-20 gap-8">
          <div className="max-w-2xl">
            <motion.span 
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              className="text-xs uppercase tracking-[0.5em] text-brand-gold font-bold mb-4 block"
            >
              Exclusivity Defined
            </motion.span>
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-5xl md:text-7xl font-serif leading-tight"
            >
              Curated <span className="italic font-light">Exhibition</span>
            </motion.h2>
          </div>
          <div className="hidden lg:block text-right">
            <p className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-40 mb-2">Since 2024</p>
            <div className="w-24 h-[1px] bg-brand-ink ml-auto" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 min-h-[800px]">
          {/* Large Card */}
          <div className="lg:col-span-2 lg:row-span-2 relative group overflow-hidden cursor-pointer" onClick={() => onSelectCategory(COLLECTIONS[0].category)}>
            <CollectionCard item={COLLECTIONS[0]} onSelectCategory={onSelectCategory} />
          </div>

          {/* Medium Card */}
          <div className="lg:col-span-2 relative group overflow-hidden cursor-pointer" onClick={() => onSelectCategory(COLLECTIONS[3].category)}>
            <CollectionCard item={COLLECTIONS[3]} onSelectCategory={onSelectCategory} />
          </div>

          {/* Small Cards */}
          <div className="relative group overflow-hidden cursor-pointer" onClick={() => onSelectCategory(COLLECTIONS[1].category)}>
            <CollectionCard item={COLLECTIONS[1]} onSelectCategory={onSelectCategory} />
          </div>
          <div className="relative group overflow-hidden cursor-pointer" onClick={() => onSelectCategory(COLLECTIONS[2].category)}>
            <CollectionCard item={COLLECTIONS[2]} onSelectCategory={onSelectCategory} />
          </div>
        </div>
      </div>
    </section>
  );
}

function CollectionCard({ item, onSelectCategory }: { item: typeof COLLECTIONS[0], onSelectCategory: (category: string) => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 1.05 }}
      whileInView={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1 }}
      className="w-full h-full relative"
    >
      <div className="absolute inset-0 bg-brand-ink/40 group-hover:bg-brand-ink/60 transition-all duration-700 z-10" />
      <img 
        src={item.image} 
        alt={item.title} 
        className="w-full h-full object-cover transition-transform duration-[2000ms] group-hover:scale-110"
      />
      
      <div className="absolute inset-0 z-20 p-8 flex flex-col justify-between">
        <div className="flex justify-between items-start">
          <span className="text-[8px] uppercase tracking-[0.4em] font-bold py-1 px-3 border border-white/30 rounded-full text-white/80">
            {item.category}
          </span>
          <motion.div 
            whileHover={{ scale: 1.2, rotate: 45 }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectCategory(item.category);
            }}
            className="w-10 h-10 border border-white/30 rounded-full flex items-center justify-center text-white cursor-pointer"
          >
            <ArrowUpRight size={18} />
          </motion.div>
        </div>
        
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-brand-gold font-bold mb-2 opacity-0 group-hover:opacity-100 transition-opacity translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
            {item.subtitle}
          </p>
          <h3 className="text-3xl font-serif text-white tracking-tight">
            {item.title}
          </h3>
        </div>
      </div>
    </motion.div>
  );
}
