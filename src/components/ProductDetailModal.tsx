import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingBag, Plus, Minus, Star, Heart, Share2, Info, Sparkles } from 'lucide-react';
import { Product } from '../types';
import { useCart } from '../CartContext';
import { useAuth } from '../AuthContext';
import ProductReviews from './ProductReviews';
import AuthModal from './AuthModal';
import { PRODUCTS } from '../constants';
import { collection, addDoc, serverTimestamp, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { WhatsAppButton } from './WhatsAppButton';
import FaceTryOnMirror from './FaceTryOnMirror';

interface ProductDetailModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

export default function ProductDetailModal({ product, isOpen, onClose, onSelectProduct }: ProductDetailModalProps) {
  const { addToCart } = useCart();
  const { user, profile, toggleWishlist } = useAuth();
  const [selectedSize, setSelectedSize] = React.useState<string | null>(null);
  const [quantity, setQuantity] = React.useState(1);
  const [isAuthModalOpen, setIsAuthModalOpen] = React.useState(false);
  const [vendorRegistrations, setVendorRegistrations] = React.useState<any[]>([]);
  const [isTryOnOpen, setIsTryOnOpen] = React.useState(false);

  React.useEffect(() => {
    const qRegs = query(
      collection(db, 'registrations'),
      where('status', '==', 'approved')
    );
    const unsubscribe = onSnapshot(qRegs, (snapshot) => {
      setVendorRegistrations(snapshot.docs.map(doc => doc.data()));
    });
    return () => unsubscribe();
  }, []);

  const getVendorPhone = () => {
    const prodWithVendor = product as any;
    if (prodWithVendor && prodWithVendor.vendorId) {
      const vendorReg = vendorRegistrations.find(r => r.userId === prodWithVendor.vendorId);
      if (vendorReg && vendorReg.phone) {
        return vendorReg.phone;
      }
    }
    return '260770185858';
  };

  React.useEffect(() => {
    if (product && isOpen) {
      try {
        addDoc(collection(db, 'analytics_clicks'), {
          eventType: 'view',
          productId: product.id,
          productName: product.name,
          category: product.category,
          timestamp: serverTimestamp()
        });
      } catch (e) {
        console.error("View telemetry error:", e);
      }
    }
  }, [product, isOpen]);

  if (!product) return null;

  const handleAddToCart = () => {
    if (product.sizes && !selectedSize) {
      alert("Please select a size");
      return;
    }
    for (let i = 0; i < quantity; i++) {
      addToCart(product, selectedSize || undefined);
    }
    try {
      addDoc(collection(db, 'analytics_clicks'), {
        eventType: 'cart_add',
        productId: product.id,
        productName: product.name,
        category: product.category,
        timestamp: serverTimestamp()
      });
    } catch(e) {
      console.error("Cart telemetry error:", e);
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-brand-ink/40 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 z-[70] h-full w-full max-w-2xl bg-brand-paper shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 md:p-8 flex items-center justify-between border-b border-brand-ink/5 bg-white/50 backdrop-blur-md sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <p className="text-[10px] uppercase tracking-[0.2em] font-black text-brand-gold">{product.category}</p>
                <div className="w-1 h-1 rounded-full bg-brand-ink/20" />
                <p className="text-[10px] uppercase tracking-[0.2em] font-black text-brand-ink/40 italic">Elite Series</p>
              </div>
              <button 
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-brand-ink/5 flex items-center justify-center hover:bg-brand-ink/10 transition-all"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className="p-6 md:p-12 space-y-16">
                {/* Product Info Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-4">
                    <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-brand-ink/5 relative group">
                      <img 
                        src={product.image} 
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-4 right-4 flex flex-col gap-2">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!user) { setIsAuthModalOpen(true); return; }
                            toggleWishlist(product.id);
                          }}
                          className={`w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center transition-all hover:scale-110 active:scale-95 ${
                            profile?.wishlist?.includes(product.id) ? 'text-red-500' : 'hover:bg-brand-gold'
                          }`}
                        >
                          <Heart size={14} className={profile?.wishlist?.includes(product.id) ? 'fill-current' : ''} />
                        </button>
                        <button className="w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center hover:bg-brand-gold transition-colors">
                          <Share2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col h-full">
                    <div className="flex-1">
                      <h2 className="text-3xl md:text-4xl font-serif mb-4 leading-tight">{product.name}</h2>
                      <div className="flex items-center gap-4 mb-8">
                        <p className="text-2xl font-sans font-bold text-brand-gold">ZMW {product.price}</p>
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map(s => (
                            <Star key={s} size={14} className="fill-brand-gold text-brand-gold" />
                          ))}
                        </div>
                      </div>

                      <div className="space-y-8">
                        <div>
                          <p className="text-[10px] uppercase tracking-widest font-black mb-4 flex items-center gap-2">
                            <Info size={12} className="text-brand-gold" />
                            Description
                          </p>
                          <p className="text-sm font-light text-brand-ink/60 leading-relaxed italic">
                            {product.description}
                          </p>
                        </div>

                        {product.sizes && (
                          <div>
                            <p className="text-[10px] uppercase tracking-widest font-black mb-4">Select Size</p>
                            <div className="flex flex-wrap gap-2">
                              {product.sizes.map(size => (
                                <button
                                  key={size}
                                  onClick={() => setSelectedSize(size)}
                                  className={`px-4 py-2 rounded-xl text-[10px] font-black border transition-all ${
                                    selectedSize === size 
                                      ? 'bg-brand-gold border-brand-gold text-brand-ink shadow-lg scale-105' 
                                      : 'bg-brand-paper border-brand-ink/10 text-brand-ink hover:border-brand-gold'
                                  }`}
                                >
                                  {size}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div>
                          <p className="text-[10px] uppercase tracking-widest font-black mb-4">Quantity</p>
                          <div className="flex items-center gap-4">
                            <div className="flex items-center border border-brand-ink/10 rounded-xl px-2 py-1 bg-brand-ink/5">
                              <button 
                                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                className="p-2 hover:text-brand-gold transition-colors"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-12 text-center text-xs font-bold">{quantity}</span>
                              <button 
                                onClick={() => setQuantity(quantity + 1)}
                                className="p-2 hover:text-brand-gold transition-colors"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-12 pt-12 border-t border-brand-ink/5 space-y-4">
                      <button 
                        onClick={handleAddToCart}
                        className="w-full bg-brand-ink text-brand-paper py-5 rounded-[20px] text-[10px] uppercase tracking-[0.3em] font-black hover:bg-brand-gold hover:text-brand-ink transition-all shadow-xl flex items-center justify-center gap-3 active:scale-95 transform"
                      >
                        <ShoppingBag size={16} />
                        Add to Collection
                      </button>
                      <WhatsAppButton vendorPhone={getVendorPhone()} itemName={product.name} />
                      
                      <button 
                        onClick={() => setIsTryOnOpen(true)}
                        className="w-full border border-brand-gold/30 bg-brand-gold/10 hover:bg-brand-gold text-brand-gold hover:text-brand-ink py-4 rounded-[20px] text-[10px] uppercase tracking-[0.25em] font-black transition-all shadow-md flex items-center justify-center gap-2 active:scale-95 transform cursor-pointer"
                      >
                        <Sparkles size={14} className="animate-pulse" />
                        AR Virtual Face Mirror
                      </button>
                      <p className="text-center text-[8px] uppercase tracking-widest opacity-20 mt-4">Handcrafted Excellence in Zambia • Instant WhatsApp Handshakes</p>
                    </div>
                  </div>
                </div>

                {/* Reviews Section */}
                <div className="pt-16 border-t border-brand-ink/5">
                  <ProductReviews productId={product.id} />
                </div>

                {/* Nationwide Logistics Banner */}
                <div className="bg-brand-ink/5 p-8 rounded-[40px] border border-brand-gold/10">
                  <h4 className="text-[10px] uppercase tracking-widest font-black mb-2 text-brand-gold">Logistics Network</h4>
                  <p className="text-xs font-light text-brand-ink/60">
                    Nationwide distribution integrated via elite tracking systems. Your piece moves directly from our vault to your door.
                  </p>
                </div>

                {/* Recommended Products */}
                <div className="pt-16 border-t border-brand-ink/5">
                  <h3 className="text-xl font-serif mb-10 flex items-center gap-3">
                    Recommended <span className="italic">Elevations</span>
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    {PRODUCTS
                      .filter(p => p.category === product.category && p.id !== product.id)
                      .slice(0, 3)
                      .map(rec => (
                        <motion.div 
                          key={rec.id}
                          whileHover={{ y: -5 }}
                          className="cursor-pointer group"
                          onClick={() => {
                            onSelectProduct(rec);
                            setSelectedSize(null);
                            setQuantity(1);
                          }}
                        >
                          <div className="aspect-[4/5] rounded-xl overflow-hidden bg-brand-ink/5 mb-4 relative">
                            <img 
                              src={rec.image} 
                              alt={rec.name} 
                              loading="lazy"
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-brand-ink/0 group-hover:bg-brand-ink/10 transition-colors" />
                          </div>
                          <h4 className="text-[10px] uppercase tracking-widest font-black mb-1 group-hover:text-brand-gold transition-colors">{rec.name}</h4>
                          <p className="text-[10px] opacity-40 font-bold">ZMW {rec.price}</p>
                        </motion.div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      <AnimatePresence>
        {isTryOnOpen && (
          <FaceTryOnMirror 
            productName={product?.name} 
            onClose={() => setIsTryOnOpen(false)} 
          />
        )}
      </AnimatePresence>
    </AnimatePresence>
  );
}
