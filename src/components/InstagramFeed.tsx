import React from 'react';
import { motion } from 'motion/react';
import { Instagram, Heart, MessageCircle } from 'lucide-react';

const INSTAGRAM_POSTS = [
  {
    id: 1,
    url: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop",
    likes: "1.2k",
    comments: 45
  },
  {
    id: 2,
    url: "https://images.unsplash.com/photo-1539109132314-34a9c615b2d1?q=80&w=800&auto=format&fit=crop",
    likes: "892",
    comments: 21
  },
  {
    id: 3,
    url: "https://images.unsplash.com/photo-1529139572311-07d273929b3a?q=80&w=800&auto=format&fit=crop",
    likes: "2.4k",
    comments: 112
  },
  {
    id: 4,
    url: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=800&auto=format&fit=crop",
    likes: "567",
    comments: 12
  },
  {
    id: 5,
    url: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=800&auto=format&fit=crop",
    likes: "3.1k",
    comments: 89
  },
  {
    id: 6,
    url: "https://images.unsplash.com/photo-1492707892479-7bc8d5a4ee93?q=80&w=800&auto=format&fit=crop",
    likes: "1.5k",
    comments: 34
  }
];

export default function InstagramFeed() {
  return (
    <div className="py-16 border-b border-brand-ink/5">
      <div className="flex flex-col md:flex-row justify-between items-end mb-10 gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 flex items-center justify-center text-white">
              <Instagram size={16} />
            </div>
            <h3 className="text-xl font-serif">On the <span className="italic">Gram</span></h3>
          </div>
          <p className="text-sm text-brand-ink/40 font-light font-sans">Follow @dreamlightzambia for daily rotations and elite drops.</p>
        </div>
        <a 
          href="https://instagram.com" 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-[10px] uppercase tracking-widest font-black border-b border-brand-gold pb-1 hover:text-brand-gold transition-colors"
        >
          View Full Feed
        </a>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {INSTAGRAM_POSTS.map((post) => (
          <motion.a
            key={post.id}
            href="https://instagram.com"
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ y: -5 }}
            className="group relative aspect-square rounded-2xl overflow-hidden bg-brand-ink/5"
          >
            <img 
              src={post.url} 
              alt="Dream Light Instagram Post" 
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-brand-ink/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-white">
               <div className="flex items-center gap-1.5">
                 <Heart size={14} className="fill-white" />
                 <span className="text-[10px] font-black">{post.likes}</span>
               </div>
               <div className="flex items-center gap-1.5">
                 <MessageCircle size={14} className="fill-white" />
                 <span className="text-[10px] font-black">{post.comments}</span>
               </div>
            </div>
          </motion.a>
        ))}
      </div>
    </div>
  );
}
