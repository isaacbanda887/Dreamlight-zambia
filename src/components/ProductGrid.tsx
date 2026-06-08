import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PRODUCTS } from '../constants';
import { ArrowRight, ShoppingBag, CheckCircle2, MessageCircle, Filter, X, SlidersHorizontal, ChevronDown, Heart, Search, Star, MessageSquare, Loader2, Send, User, Eye, Plus, Minus } from 'lucide-react';
import { useCart } from '../CartContext';
import { useAuth } from '../AuthContext';
import { collection, addDoc, serverTimestamp, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import Products from './Products';
import { Product } from '../types';
import { formatZMW, getOptimizedImageUrl } from '../utils';

// Lazy load dialog elements to maximize performance on page scroll & initial interaction
const AuthModal = lazy(() => import('./AuthModal'));
const ChatDrawer = lazy(() => import('./ChatDrawer'));
const ProductDetailModal = lazy(() => import('./ProductDetailModal'));

interface ProductGridProps {
  onOpenCart: () => void;
  activeCategory: string;
  setActiveCategory: (category: string) => void;
}

const PRICE_RANGES = [
  { label: 'All Prices', min: 0, max: Infinity },
  { label: 'Under ZMW 500', min: 0, max: 500 },
  { label: 'ZMW 500 - 2,000', min: 500, max: 2000 },
  { label: 'ZMW 2,000 - 10,000', min: 2000, max: 10000 },
  { label: 'Over ZMW 10,000', min: 10000, max: Infinity },
];

const SkeletonCard = () => (
  <div className="flex flex-col space-y-4">
    <div className="aspect-[4/5] bg-brand-ink/5 rounded-[40px] animate-pulse" />
    <div className="space-y-2 px-2">
      <div className="h-2 w-1/4 bg-brand-ink/5 rounded animate-pulse" />
      <div className="flex justify-between items-center">
        <div className="h-3 w-1/2 bg-brand-ink/5 rounded animate-pulse" />
        <div className="h-3 w-1/4 bg-brand-ink/5 rounded animate-pulse" />
      </div>
    </div>
  </div>
);

export default function ProductGrid({ onOpenCart, activeCategory, setActiveCategory }: ProductGridProps) {
  const { addToCart } = useCart();
  const { user, profile, toggleWishlist } = useAuth();
  const [activePriceRange, setActivePriceRange] = useState(PRICE_RANGES[0]);
  const [activeSize, setActiveSize] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sortBy, setSortBy] = useState<'Featured' | 'Price: Low' | 'Price: High'>('Featured');
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatProduct, setActiveChatProduct] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [orderStatus, setOrderStatus] = useState<string | null>(null);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [vendorRegistrations, setVendorRegistrations] = useState<any[]>([]);
  const [inactiveAlert, setInactiveAlert] = useState<string | null>(null);
  const [dbProducts, setDbProducts] = useState<Product[]>([]);

  // State elements for review & rating system
  const [allReviews, setAllReviews] = useState<any[]>([]);
  const [quickReviewProduct, setQuickReviewProduct] = useState<Product | null>(null);
  const [quickRating, setQuickRating] = useState(5);
  const [quickComment, setQuickComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  // State elements for Quick View modal
  const [quickViewProductData, setQuickViewProductData] = useState<Product | null>(null);
  const [quickViewSelectedSize, setQuickViewSelectedSize] = useState<string | null>(null);
  const [quickViewQuantity, setQuickViewQuantity] = useState(1);
  const [quickViewAddedNotification, setQuickViewAddedNotification] = useState(false);

  const handleOpenQuickView = (product: Product) => {
    if (!isCategoryActive(product.category)) {
      setInactiveAlert(`This directory campaign ("${product.category}") has completed its free 1st-month promotional trial and has been frozen. Active listings and purchase gateways will function instantly once the vendor pays & submits verification.`);
      return;
    }
    setQuickViewProductData(product);
    setQuickViewSelectedSize(product.sizes?.[0] || null);
    setQuickViewQuantity(1);
    setQuickViewAddedNotification(false);

    try {
      addDoc(collection(db, 'analytics_clicks'), {
        eventType: 'view',
        productId: product.id,
        productName: product.name,
        category: product.category,
        timestamp: serverTimestamp()
      });
    } catch (e) {
      console.error("View telemetry error in quick view:", e);
    }
  };

  const handleQuickViewAddToCart = () => {
    if (!quickViewProductData) return;
    if (quickViewProductData.sizes && !quickViewSelectedSize) {
      alert("Please select a size first");
      return;
    }
    for (let i = 0; i < quickViewQuantity; i++) {
      addToCart(quickViewProductData, quickViewSelectedSize || undefined);
    }
    setQuickViewAddedNotification(true);
    setTimeout(() => {
      setQuickViewAddedNotification(false);
    }, 2000);

    try {
      addDoc(collection(db, 'analytics_clicks'), {
        eventType: 'cart_add',
        productId: quickViewProductData.id,
        productName: quickViewProductData.name,
        category: quickViewProductData.category,
        timestamp: serverTimestamp()
      });
    } catch (e) {
      console.error("Cart telemetry error in quick view:", e);
    }
  };

  // Fetch all customer reviews in real-time to compute average ratings on the grid cards
  useEffect(() => {
    const qReviews = query(collection(db, 'reviews'));
    const unsubscribe = onSnapshot(qReviews, (snapshot) => {
      setAllReviews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      console.error("Error fetching reviews list in real time:", error);
    });
    return () => unsubscribe();
  }, []);

  const getProductRatingInfo = (prodId: string) => {
    const prodReviews = allReviews.filter(r => r.productId === prodId);
    if (prodReviews.length === 0) return { avg: 0, count: 0, list: [] };
    const sum = prodReviews.reduce((acc, r) => acc + (r.rating || 0), 0);
    return {
      avg: parseFloat((sum / prodReviews.length).toFixed(1)),
      count: prodReviews.length,
      list: prodReviews.sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
        return dateB - dateA;
      })
    };
  };

  const handleOpenQuickReview = (product: Product) => {
    setQuickReviewProduct(product);
    setQuickRating(5);
    setQuickComment('');
    setReviewError('');
  };

  const handlePublishQuickReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    if (!quickReviewProduct) return;
    if (!quickComment.trim()) {
      setReviewError('Please specify a comment first');
      return;
    }

    setIsSubmittingReview(true);
    setReviewError('');

    try {
      await addDoc(collection(db, 'reviews'), {
        productId: quickReviewProduct.id,
        userId: user.uid,
        userName: profile?.fullName || user.email?.split('@')[0] || 'Anonymous',
        rating: quickRating,
        comment: quickComment.trim(),
        createdAt: serverTimestamp()
      });
      setQuickComment('');
      setQuickRating(5);
      // Let it stay open so they can see their review instantly added to the live list
    } catch (err: any) {
      console.error("Failed to post user review:", err);
      setReviewError("Authentication or database error prevented listing your feedback.");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  useEffect(() => {
    const q = query(
      collection(db, 'registrations'), 
      where('status', '==', 'approved')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setVendorRegistrations(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const qProds = query(collection(db, 'vendor_products'));
    const unsubscribe = onSnapshot(qProds, (snapshot) => {
      setDbProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
    });
    return () => unsubscribe();
  }, []);

  const isCategoryActive = (category: string) => {
    const matching = vendorRegistrations.filter(r => r.category === category);
    if (matching.length === 0) return true; // Default fallback pieces are open
    
    return matching.some(ad => {
      if (!ad.createdAt) return true;
      const createdDate = ad.createdAt.toDate ? ad.createdAt.toDate() : new Date(ad.createdAt);
      const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
      const elapsed = new Date().getTime() - createdDate.getTime();
      const isWithinTrial = elapsed < thirtyDaysInMs;
      
      return isWithinTrial || ad.isMonthlyPaid === true;
    });
  };

  // Dynamically get available sizes
  const allSizes = ['All', ...Array.from(new Set([...PRODUCTS, ...dbProducts].flatMap(p => p.sizes || []))).sort()];

  const filteredProducts = [...PRODUCTS, ...dbProducts]
    .filter(p => {
      const isCatActive = isCategoryActive(p.category);
      // Hide expired unpaid products from generic pages so they are not promoted/advertised
      if (!isCatActive && (activeCategory === 'All' || activeCategory === 'Wishlist' || activeCategory === 'Elite' || activeCategory === 'Lifestyle')) {
        return false;
      }

      let matchesCategory = false;
      if (activeCategory === 'All') {
        matchesCategory = true;
      } else if (activeCategory === 'Wishlist') {
        matchesCategory = profile?.wishlist?.includes(p.id) || false;
      } else if (activeCategory === 'Elite') {
        matchesCategory = p.tag === 'Elite';
      } else if (activeCategory === 'Lifestyle') {
        matchesCategory = p.tag === 'Trending' || p.category === 'Clothes' || p.category === 'Shoes';
      } else {
        matchesCategory = p.category === activeCategory;
      }
      
      const matchesPrice = p.price >= activePriceRange.min && p.price <= activePriceRange.max;
      const matchesSize = activeSize === 'All' || (p.sizes && p.sizes.includes(activeSize));
      const matchesSearch = searchQuery === '' || 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.brand?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesCategory && matchesPrice && matchesSize && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'Price: Low') return a.price - b.price;
      if (sortBy === 'Price: High') return b.price - a.price;
      return 0; // Featured (original order)
    });

  const searchInputRef = React.useRef<HTMLInputElement>(null);

  // Keyboard shortcut for quick search focus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === '/') {
        // Only focus if not already in an input
        if (document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    // Simulate quick processing feel
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 300);
  };

  const clearAllFilters = () => {
    setActiveCategory('All');
    setActivePriceRange(PRICE_RANGES[0]);
    setActiveSize('All');
    setSearchQuery('');
  };

  const hasActiveFilters = activeCategory !== 'All' || activePriceRange.label !== 'All Prices' || activeSize !== 'All' || searchQuery !== '';

  const handleProductClick = (product: Product) => {
    if (!isCategoryActive(product.category)) {
      setInactiveAlert(`This directory campaign ("${product.category}") has completed its free 1st-month promotional trial and has been frozen. Active listings and purchase gateways will function instantly once the vendor pays & submits verification.`);
      return;
    }
    setSelectedProduct(product);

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
  };

  const handleOrder = async (product: any) => {
    if (!isCategoryActive(product.category)) {
      setInactiveAlert(`This directory campaign ("${product.category}") has finished its free trial month. Ordering is paused until the vendor's subscription payment is approved.`);
      return;
    }
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }

    const size = selectedSizes[product.id];
    if (product.sizes && !size) {
      alert("Please select a size first");
      return;
    }
    
    try {
      await addDoc(collection(db, 'orders'), {
        customerId: user.uid,
        productTitle: product.name,
        price: product.price,
        size: size || 'N/A',
        status: 'pending',
        createdAt: serverTimestamp()
      });
      setOrderStatus(product.id);
      setTimeout(() => setOrderStatus(null), 3000);
    } catch (error) {
      console.error("Order error:", error);
    }
  };

  const handleAddToCart = (product: any) => {
    if (!isCategoryActive(product.category)) {
      setInactiveAlert(`This directory campaign ("${product.category}") has completed its free trial month. Cart actions are suspended until the vendor's subscription payment is verified.`);
      return;
    }
    const size = selectedSizes[product.id];
    if (product.sizes && !size) {
      alert("Please select a size first");
      return;
    }
    addToCart(product, size);
    onOpenCart();

    try {
      addDoc(collection(db, 'analytics_clicks'), {
        eventType: 'cart_add',
        productId: product.id,
        productName: product.name,
        category: product.category,
        timestamp: serverTimestamp()
      });
    } catch (e) {
      console.error("Cart telemetry error:", e);
    }
  };

  const handleStartChat = (product: any) => {
    if (!isCategoryActive(product.category)) {
      setInactiveAlert(`Inquiries regarding "${product.category}" are temporarily frozen awaiting vendor subscription renewal.`);
      return;
    }
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    setActiveChatProduct(product.id);
    setIsChatOpen(true);

    try {
      addDoc(collection(db, 'analytics_clicks'), {
        eventType: 'inquire',
        productId: product.id,
        productName: product.name,
        category: product.category,
        timestamp: serverTimestamp()
      });
    } catch (e) {
      console.error("Telemetry error:", e);
    }
  };

  return (
    <section id="shop" className="py-24 px-6 bg-brand-paper relative">
      <div className="max-w-7xl mx-auto">
        {/* Filter Bar - Reimagined for Neatness */}
        <div className="flex flex-col mb-16 space-y-8">
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-12">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-[1px] w-8 bg-brand-gold" />
                <span className="text-[10px] uppercase tracking-[0.4em] font-black text-brand-gold">The Portfolio</span>
              </div>
              <h2 className="text-5xl md:text-7xl font-serif mb-6" id="shop-heading">Curated <span className="italic">Selection</span></h2>
              <p className="text-sm text-brand-ink/70 font-light leading-relaxed max-w-xl">
                Every piece is hand-selected under the vision of Isaac D. Banda. From premium textiles to elite tech, delivered with nationwide excellence.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-8">
              <div className="flex items-center gap-6 overflow-x-auto pb-4 sm:pb-0 no-scrollbar border-b border-brand-ink/5 sm:border-0 w-full sm:w-auto">
                {['All', 'Clothes', 'Shoes', 'Cars', 'Agriculture', 'Tech', 'Home', 'Services', 'Malls', 'Elite', 'Lifestyle', 'Wishlist', 'Live API'].map((cat) => (
                  <button 
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`text-[10px] uppercase tracking-[0.3em] pb-2 transition-all relative font-black ${
                      activeCategory === cat ? 'text-brand-ink' : 'text-brand-ink/50 hover:text-brand-ink/80'
                    }`}
                  >
                    {cat}
                    {activeCategory === cat && (
                      <motion.div layoutId="cat-active" className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-gold" />
                    )}
                  </button>
                ))}
              </div>

              <div className="h-8 w-[1px] bg-brand-ink/10 hidden xl:block" />

              <button 
                onClick={() => setIsFilterMenuOpen(!isFilterMenuOpen)}
                className={`flex items-center gap-3 px-8 py-4 rounded-full text-[10px] uppercase tracking-[0.2em] font-black transition-all ${
                  isFilterMenuOpen || activePriceRange.label !== 'All Prices' || activeSize !== 'All'
                    ? 'bg-brand-gold text-brand-ink shadow-2xl scale-105'
                    : 'bg-brand-ink text-brand-paper hover:bg-brand-gold hover:text-brand-ink'
                }`}
              >
                <SlidersHorizontal size={14} />
                {isFilterMenuOpen ? 'Hide Controls' : 'Refine'}
                <ChevronDown size={14} className={`transition-transform duration-500 ${isFilterMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              <div className="relative group">
                <select 
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="appearance-none bg-brand-ink text-brand-paper px-8 py-4 pr-12 rounded-full text-[10px] uppercase tracking-[0.2em] font-black cursor-pointer hover:bg-brand-gold hover:text-brand-ink transition-all outline-none"
                >
                  <option value="Featured">Sort: Featured</option>
                  <option value="Price: Low">Sort: Price Low</option>
                  <option value="Price: High">Sort: Price High</option>
                </select>
                <ChevronDown size={14} className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-brand-ink" />
              </div>
            </div>
          </div>

          <AnimatePresence>
            {isFilterMenuOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden bg-brand-ink/5 rounded-[32px] mb-8"
              >
                <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-12">
                  {/* Price Ranges */}
                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest font-black mb-6 text-brand-gold">Price Range</h4>
                    <div className="flex flex-wrap gap-3">
                      {PRICE_RANGES.map((range) => (
                        <button 
                          key={range.label}
                          onClick={() => setActivePriceRange(range)}
                          className={`px-4 py-2 rounded-xl text-[10px] uppercase tracking-widest transition-all ${
                            activePriceRange.label === range.label ? 'bg-brand-gold text-brand-ink font-bold shadow-lg' : 'bg-white/50 hover:bg-white text-brand-ink'
                          }`}
                        >
                          {range.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sizes */}
                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest font-black mb-6 text-brand-gold">Available Sizes</h4>
                    <div className="flex flex-wrap gap-2">
                      {allSizes.map((size) => (
                        <button 
                          key={size}
                          onClick={() => setActiveSize(size)}
                          className={`w-10 h-10 rounded-full text-[10px] font-black transition-all flex items-center justify-center ${
                            activeSize === size ? 'bg-brand-gold text-brand-ink shadow-lg scale-110' : 'bg-white/50 hover:bg-white text-brand-ink border border-transparent'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Search Box - Quick Processing Feature */}
          <div className="relative max-w-md w-full">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-brand-ink/20" size={18} />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Instant Search (Press / to focus)"
              value={searchQuery}
              onChange={handleSearch}
              className="w-full pl-14 pr-6 py-4 bg-brand-paper border border-brand-ink/5 focus:border-brand-gold/50 outline-none transition-all text-xs font-black uppercase tracking-[0.2em] rounded-full shadow-inner"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-6 top-1/2 -translate-y-1/2 p-1 hover:bg-brand-ink/5 rounded-full"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Active Tags */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 text-brand-gold">
              <SlidersHorizontal size={14} />
              <span className="text-[10px] uppercase tracking-widest font-black">Active Filters:</span>
            </div>
            
            {activeCategory !== 'All' && (
              <span className="flex items-center gap-2 bg-brand-ink text-brand-paper px-3 py-1.5 rounded-full text-[9px] uppercase tracking-widest font-bold">
                {activeCategory}
                <button onClick={() => setActiveCategory('All')}><X size={12} /></button>
              </span>
            )}
            
            {activePriceRange.label !== 'All Prices' && (
              <span className="flex items-center gap-2 bg-brand-ink text-brand-paper px-3 py-1.5 rounded-full text-[9px] uppercase tracking-widest font-bold">
                {activePriceRange.label}
                <button onClick={() => setActivePriceRange(PRICE_RANGES[0])}><X size={12} /></button>
              </span>
            )}

            {activeSize !== 'All' && (
              <span className="flex items-center gap-2 bg-brand-ink text-brand-paper px-3 py-1.5 rounded-full text-[9px] uppercase tracking-widest font-bold">
                Size: {activeSize}
                <button onClick={() => setActiveSize('All')}><X size={12} /></button>
              </span>
            )}

            {!hasActiveFilters && (
              <span className="text-[10px] font-light italic text-brand-ink/40">Showing all masterpieces</span>
            )}

            {hasActiveFilters && (
              <button 
                onClick={clearAllFilters}
                className="text-[10px] uppercase tracking-widest font-black text-brand-gold border-b border-brand-gold pb-0.5 hover:opacity-70 transition-opacity"
              >
                Clear All
              </button>
            )}

            <div className="flex-1 text-right">
              <span className="text-[10px] uppercase tracking-widest font-black opacity-30">
                Revealing {filteredProducts.length} <span className="italic">Exquisite</span> Pieces
              </span>
            </div>
          </div>
        </div>

        {activeCategory === 'Live API' ? (
          <Products />
        ) : (
          <>
            {activeCategory !== 'All' && activeCategory !== 'Wishlist' && activeCategory !== 'Elite' && activeCategory !== 'Lifestyle' && !isCategoryActive(activeCategory) && (
              <div className="mb-16 bg-red-500/5 border border-red-500/25 rounded-[32px] p-8 md:p-12 text-center max-w-3xl mx-auto space-y-4 shadow-xl">
                <div className="w-12 h-12 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto">
                  <X className="animate-pulse" size={24} />
                </div>
                <h3 className="text-2xl font-serif text-[#B5A642]">Campaign Over Trial Duration</h3>
                <p className="text-xs text-brand-ink/70 font-light leading-relaxed max-w-lg mx-auto">
                  The directory catalog for <strong>{activeCategory}</strong> has completed its first month of promo trial and is now frozen. Listings and booking features will automatically reactivate once the vendor pays the subscription fee and the receipt is verified by Admin.
                </p>
                <div className="pt-2">
                  <span className="text-[9px] uppercase tracking-widest font-black inline-block bg-red-500/10 text-red-600 border border-red-500/20 px-5 py-2.5 rounded-full">
                    Gated Account • Payment of Subscription Required
                  </span>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-16">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            ) : filteredProducts.length > 0 ? (
              filteredProducts.map((product, index) => (
                <motion.div
                  layout
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="group"
                  id={`product-card-${product.id}`}
                >
                  <div 
                    className="relative aspect-[4/5] overflow-hidden mb-6 bg-brand-ink/5 rounded-[40px] cursor-pointer"
                    onClick={() => handleOpenQuickView(product as any)}
                  >
                    <img 
                      src={getOptimizedImageUrl(product.image)} 
                      alt={product.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                      referrerPolicy="no-referrer"
                    />
                    
                    <div className="absolute inset-0 bg-brand-ink/0 group-hover:bg-brand-ink/40 transition-all duration-700 flex items-center justify-center backdrop-blur-[0px] group-hover:backdrop-blur-[2px]">
                      <span className="bg-brand-paper/95 backdrop-blur-md text-[8px] uppercase tracking-[0.4em] font-black px-8 py-3 rounded-full opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 shadow-2xl text-brand-ink border border-brand-ink/10">
                        Quick View
                      </span>
                    </div>

                    {product.tag && (
                      <div className="absolute top-6 left-6 z-10">
                        <span className="bg-brand-gold text-brand-ink px-4 py-1.5 rounded-full text-[8px] uppercase tracking-[0.2em] font-black shadow-xl">
                          {product.tag}
                        </span>
                      </div>
                    )}
                    
                    <div className="absolute top-6 right-6 flex flex-col gap-3 opacity-0 -translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500">
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleOpenQuickView(product as any); }}
                        className="p-3 bg-brand-paper/90 backdrop-blur-md hover:bg-brand-gold text-brand-ink rounded-full shadow-2xl transition-all border border-brand-ink/5 hover:scale-110 active:scale-95"
                        title="Quick View"
                      >
                        <Eye size={16} />
                      </button>
                      <button 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          if (!user) { setIsAuthModalOpen(true); return; }
                          toggleWishlist(product.id);
                        }}
                        className={`p-3 bg-brand-paper/90 backdrop-blur-md rounded-full shadow-2xl transition-all border border-brand-ink/5 hover:scale-110 active:scale-95 ${
                          profile?.wishlist?.includes(product.id) ? 'text-red-500' : 'text-brand-ink'
                        }`}
                        title="Wishlist"
                      >
                        <Heart size={16} className={profile?.wishlist?.includes(product.id) ? 'fill-current' : ''} />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleStartChat(product); }}
                        className="p-3 bg-brand-paper/90 backdrop-blur-md hover:bg-brand-gold text-brand-ink rounded-full shadow-2xl transition-all border border-brand-ink/5"
                        title="Direct Inquire"
                      >
                        <MessageCircle size={16} />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleAddToCart(product); }}
                        className="p-3 bg-brand-paper/90 backdrop-blur-md hover:bg-brand-ink hover:text-brand-paper text-brand-ink rounded-full shadow-2xl transition-all border border-brand-ink/5"
                        title="Add to Collection"
                      >
                        <ShoppingBag size={16} />
                      </button>
                    </div>

                    {orderStatus === product.id && (
                      <div className="absolute inset-0 bg-white/95 backdrop-blur-md flex flex-col items-center justify-center text-center p-8 z-20">
                        <CheckCircle2 className="text-brand-gold mb-4" size={48} />
                        <p className="text-[10px] uppercase tracking-[0.3em] font-black underline underline-offset-8">Order Secured</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col space-y-2 px-2">
                    {product.brand && (
                      <p className="text-[8px] uppercase tracking-[0.3em] text-brand-gold font-black opacity-80">{product.brand}</p>
                    )}
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-[10px] uppercase tracking-[0.2em] font-black mb-1 group-hover:text-brand-gold transition-colors">{product.name}</h3>
                        <div className="flex items-center gap-2">
                          <span className="text-[8px] uppercase tracking-widest text-brand-ink/60 font-black italic">{product.category}</span>
                          {selectedSizes[product.id] && (
                            <span className="text-[8px] bg-brand-gold/10 text-brand-gold px-2 py-0.5 rounded-full font-black">
                              SIZE: {selectedSizes[product.id]}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="font-sans font-black text-sm text-brand-ink/90">{formatZMW(product.price)}</p>
                    </div>

                    {/* Integrated Rating & Feedback Link */}
                    {(() => {
                      const { avg, count } = getProductRatingInfo(product.id);
                      return (
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-brand-ink/5 mt-1">
                          <div className="flex items-center gap-1.5">
                            <div className="flex gap-0.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  size={9}
                                  className={star <= (avg || 0) ? 'fill-brand-gold text-brand-gold' : 'text-brand-ink/10'}
                                />
                              ))}
                            </div>
                            <span className="text-[9px] font-mono text-brand-ink/50 leading-none">
                              {count > 0 ? `${avg} (${count})` : '0 Reviews'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenQuickView(product as any);
                              }}
                              className="text-[8px] uppercase tracking-widest font-black text-brand-gold hover:text-brand-ink transition-colors pb-0.5 border-b border-dashed border-brand-gold/40 hover:border-brand-ink"
                            >
                              Quick View
                            </button>
                            <span className="text-[8px] text-brand-ink/20 font-black">•</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenQuickReview(product as any);
                              }}
                              className="text-[8px] uppercase tracking-widest font-black text-brand-ink/60 hover:text-brand-gold transition-colors pb-0.5 border-b border-dashed border-brand-ink/25 hover:border-brand-gold"
                            >
                              Feedback
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full py-32 text-center">
                <p className="text-lg font-light text-brand-ink/40 italic mb-8">No pieces match your current selection.</p>
                <button 
                  onClick={clearAllFilters}
                  className="bg-brand-ink text-brand-paper px-8 py-4 rounded-full text-[10px] uppercase tracking-widest font-black hover:bg-brand-gold hover:text-brand-ink transition-all"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>
          </>
        )}

        <div className="mt-20 text-center">
          <button 
            onClick={clearAllFilters}
            className="inline-flex items-center gap-3 text-xs uppercase tracking-widest font-bold group" 
            id="view-all-products"
          >
            View All Collections
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-2" />
          </button>
        </div>
      </div>

      <Suspense fallback={null}>
        <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
        <ChatDrawer isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} initialProductId={activeChatProduct || undefined} />
        <ProductDetailModal 
          product={selectedProduct} 
          isOpen={!!selectedProduct} 
          onClose={() => setSelectedProduct(null)} 
          onSelectProduct={(p) => setSelectedProduct(p)}
        />
      </Suspense>

      {/* Dynamic Feedback & Stars Rating Modal */}
      <AnimatePresence>
        {quickReviewProduct && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQuickReviewProduct(null)}
              className="absolute inset-0 bg-brand-ink/40 backdrop-blur-md"
            />
            
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="relative bg-brand-paper w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden border border-brand-ink/5 z-10"
            >
              {/* Header */}
              <div className="p-8 border-b border-brand-ink/5 flex justify-between items-center bg-brand-ink/5">
                <div>
                  <span className="text-[8px] uppercase tracking-[0.4em] font-black text-brand-gold">Product Feedback</span>
                  <h3 className="font-serif text-xl text-brand-ink mt-1 truncate max-w-[280px]">
                    {quickReviewProduct.name}
                  </h3>
                </div>
                <button 
                  onClick={() => setQuickReviewProduct(null)}
                  className="w-10 h-10 rounded-full border border-brand-ink/10 flex items-center justify-center hover:bg-brand-ink hover:text-brand-paper transition-all"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="p-8 max-h-[60vh] overflow-y-auto space-y-8 no-scrollbar">
                {/* Existing Customer Feedback */}
                <div>
                  <h4 className="text-[10px] uppercase tracking-widest font-black text-brand-ink/50 mb-4 pb-1 border-b border-brand-ink/5">
                    Customer Experience ({getProductRatingInfo(quickReviewProduct.id).count})
                  </h4>
                  
                  {(() => {
                    const { list } = getProductRatingInfo(quickReviewProduct.id);
                    if (list.length === 0) {
                      return (
                        <div className="py-12 text-center border-2 border-dashed border-brand-ink/5 rounded-3xl">
                          <MessageSquare className="mx-auto text-brand-ink/10 mb-3 animate-pulse" size={28} />
                          <p className="text-xs font-light text-brand-ink/40 italic">
                            No reviews compiled yet. Be the first to grace this masterpiece!
                          </p>
                        </div>
                      );
                    }
                    return (
                      <div className="space-y-6">
                        {list.map((review) => (
                          <div key={review.id} className="border-b border-brand-ink/5 pb-6 last:border-0 last:pb-0">
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex items-center gap-2.5">
                                <div className="w-6 h-6 rounded-full bg-brand-ink/5 flex items-center justify-center text-brand-ink/40 text-[9px] font-black">
                                  {review.userName?.[0]?.toUpperCase() || <User size={12} />}
                                </div>
                                <div>
                                  <p className="text-[9px] uppercase tracking-widest font-black leading-none">
                                    {review.userName}
                                  </p>
                                  <p className="text-[7px] text-brand-ink/40 uppercase tracking-widest font-mono mt-0.5">
                                    {review.createdAt?.toDate ? review.createdAt.toDate().toLocaleDateString() : (review.createdAt ? new Date(review.createdAt).toLocaleDateString() : 'Just now')}
                                  </p>
                                </div>
                              </div>
                              <div className="flex gap-0.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    size={10}
                                    className={star <= review.rating ? 'fill-brand-gold text-brand-gold' : 'text-brand-ink/10'}
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="text-xs font-light text-brand-ink/80 leading-relaxed pl-8">
                              {review.comment}
                            </p>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {/* Submitting Feedback Area */}
                <div className="border-t border-brand-ink/5 pt-8">
                  <h4 className="text-[10px] uppercase tracking-widest font-black text-brand-ink/50 mb-4">
                    Leave Your Experience
                  </h4>
                  {user ? (
                    <form onSubmit={handlePublishQuickReview} className="space-y-4">
                      {/* Star Picker */}
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-widest font-black text-brand-ink/75 mr-2">Your Rating:</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setQuickRating(s)}
                              className="transition-transform hover:scale-110 p-1"
                            >
                              <Star
                                size={22}
                                className={s <= quickRating ? 'fill-brand-gold text-brand-gold' : 'text-brand-ink/20'}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Comment Input */}
                      <div className="relative">
                        <textarea
                          value={quickComment}
                          onChange={(e) => setQuickComment(e.target.value)}
                          placeholder="What did you think of the design, style, and fit?"
                          className="w-full bg-brand-ink/5 border border-brand-ink/5 rounded-2xl p-4 text-xs font-light focus:outline-none focus:border-brand-gold min-h-[100px] resize-none tracking-wide text-brand-ink leading-relaxed pr-16"
                          maxLength={500}
                        />
                        <button
                          type="submit"
                          disabled={isSubmittingReview || !quickComment.trim()}
                          className="absolute bottom-4 right-4 bg-brand-ink text-brand-paper hover:bg-brand-gold hover:text-brand-ink disabled:opacity-50 transition-all rounded-full w-10 h-10 flex items-center justify-center shrink-0"
                        >
                          {isSubmittingReview ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
                        </button>
                      </div>

                      {reviewError && (
                        <p className="text-red-500 text-[10px] uppercase font-bold tracking-widest mt-1">
                          {reviewError}
                        </p>
                      )}
                    </form>
                  ) : (
                    <div className="bg-brand-ink/5 p-6 rounded-3xl text-center space-y-4">
                      <p className="text-xs font-light text-brand-ink/60">
                        Sign in with your verification key to authenticate and submit feedback of this exclusive piece.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setQuickReviewProduct(null);
                          setIsAuthModalOpen(true);
                        }}
                        className="bg-brand-ink text-brand-paper hover:bg-brand-gold hover:text-[#0f0e0c] text-[9px] uppercase tracking-widest font-black py-3 px-6 rounded-full transition-all"
                      >
                        Secure Customer Authenticate
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick View Modal */}
      <AnimatePresence>
        {quickViewProductData && (
          <div className="fixed inset-0 z-[240] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQuickViewProductData(null)}
              className="absolute inset-0 bg-brand-ink/40 backdrop-blur-md"
            />
            
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="relative bg-brand-paper w-full max-w-4xl rounded-[40px] shadow-2xl overflow-hidden border border-brand-ink/5 z-10 grid grid-cols-1 md:grid-cols-2"
            >
              {/* Product Image Column */}
              <div className="relative aspect-[4/5] md:aspect-auto md:h-full bg-brand-ink/5 overflow-hidden">
                <img 
                  src={getOptimizedImageUrl(quickViewProductData.image)} 
                  alt={quickViewProductData.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                {quickViewProductData.tag && (
                  <div className="absolute top-6 left-6 z-10">
                    <span className="bg-brand-gold text-brand-ink px-4 py-1.5 rounded-full text-[8px] uppercase tracking-[0.2em] font-black shadow-xl">
                      {quickViewProductData.tag}
                    </span>
                  </div>
                )}
              </div>

              {/* Product Details Column */}
              <div className="p-8 md:p-12 flex flex-col justify-between h-full bg-brand-paper">
                <div>
                  {/* Close button at top right of the context column */}
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <span className="text-[8px] uppercase tracking-[0.4em] font-black text-brand-gold">
                        {quickViewProductData.category}
                      </span>
                      {quickViewProductData.brand && (
                        <p className="text-[9px] text-brand-ink/40 uppercase tracking-widest font-mono mt-1">
                          {quickViewProductData.brand}
                        </p>
                      )}
                    </div>
                    <button 
                      onClick={() => setQuickViewProductData(null)}
                      className="w-10 h-10 rounded-full border border-brand-ink/10 flex items-center justify-center hover:bg-brand-ink hover:text-brand-paper transition-all"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Title & Reviews */}
                  <div className="space-y-2 mb-6">
                    <h3 className="font-serif text-3xl text-brand-ink leading-tight">
                      {quickViewProductData.name}
                    </h3>
                    
                    {/* Stars average */}
                    {(() => {
                      const { avg, count } = getProductRatingInfo(quickViewProductData.id);
                      return (
                        <div className="flex items-center gap-2">
                          <div className="flex gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                size={12}
                                className={star <= (avg || 0) ? 'fill-brand-gold text-brand-gold' : 'text-brand-ink/10'}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] uppercase font-mono tracking-widest text-brand-gold font-black leading-none">
                            {count > 0 ? `${avg} (${count} Reviews)` : '0 Reviews'}
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Price */}
                  <div className="mb-6">
                    <span className="text-2xl font-mono text-brand-ink font-black">
                      {formatZMW(quickViewProductData.price)}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-xs font-light text-brand-ink/70 leading-relaxed mb-8">
                    {quickViewProductData.description}
                  </p>

                  {/* Sizes (Optional) */}
                  {quickViewProductData.sizes && quickViewProductData.sizes.length > 0 && (
                    <div className="space-y-3 mb-8">
                      <span className="text-[10px] uppercase tracking-widest font-black text-brand-ink/60 block">
                        Select Variant / Size
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {quickViewProductData.sizes.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setQuickViewSelectedSize(s)}
                            className={`px-4 py-2 border rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${
                              quickViewSelectedSize === s
                                ? 'bg-brand-ink border-brand-ink text-brand-paper scale-105'
                                : 'border-brand-ink/10 hover:border-brand-gold hover:text-brand-gold text-brand-ink/70'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quantity Counter */}
                  <div className="space-y-3 mb-8">
                    <span className="text-[10px] uppercase tracking-widest font-black text-brand-ink/60 block">
                      Quantity
                    </span>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center border border-brand-ink/10 rounded-xl overflow-hidden bg-brand-ink/5">
                        <button
                          type="button"
                          onClick={() => setQuickViewQuantity(prev => Math.max(1, prev - 1))}
                          className="p-3 hover:bg-brand-ink/10 text-brand-ink transition-colors"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="px-5 text-sm font-mono font-bold text-brand-ink">
                          {quickViewQuantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuickViewQuantity(prev => prev + 1)}
                          className="p-3 hover:bg-brand-ink/10 text-brand-ink transition-colors"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interaction Row */}
                <div className="space-y-4 pt-6 border-t border-brand-ink/5">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={handleQuickViewAddToCart}
                      className="flex-1 py-4 bg-brand-ink text-brand-paper hover:bg-brand-gold hover:text-brand-ink focus:outline-none rounded-xl text-[10px] uppercase tracking-[0.2em] font-black transition-all flex items-center justify-center gap-2"
                    >
                      {quickViewAddedNotification ? (
                        <>
                          <CheckCircle2 size={16} />
                          Added to Collection
                        </>
                      ) : (
                        <>
                          <ShoppingBag size={16} />
                          Secure & Add to Collection
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        // Switch to detailed experience
                        const prod = quickViewProductData;
                        setQuickViewProductData(null);
                        setTimeout(() => {
                          setSelectedProduct(prod);
                        }, 250);
                      }}
                      className="py-4 px-6 border border-brand-ink/10 text-brand-ink hover:bg-brand-ink/5 rounded-xl text-[10px] uppercase tracking-[0.2em] font-black transition-all flex items-center justify-center gap-2"
                    >
                      Immersive View
                    </button>
                  </div>

                  <p className="text-[9px] text-center text-brand-ink/40 font-mono tracking-wider">
                    Powered by secure standard escrow protection. Immediate response guaranteed.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Subscription Alert Notification */}
      <AnimatePresence>
        {inactiveAlert && (
          <motion.div 
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-8 right-8 z-[300] bg-brand-ink text-brand-paper border border-brand-gold/30 rounded-[24px] p-6 shadow-2xl max-w-sm space-y-4"
          >
            <div className="flex justify-between items-start">
              <p className="text-[10px] uppercase tracking-widest font-black text-brand-gold">Directory Suspension Act</p>
              <button 
                onClick={() => setInactiveAlert(null)} 
                className="text-brand-paper/50 hover:text-brand-paper p-1 rounded-full hover:bg-white/10 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
            <p className="text-xs text-brand-paper/85 font-light leading-relaxed">
              {inactiveAlert}
            </p>
            <div className="flex items-center gap-1.5 text-[9px] font-mono font-bold text-brand-gold uppercase">
              <span>DLZM Core Safety • Isaac D. Banda</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
