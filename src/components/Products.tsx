import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { HelpCircle, RefreshCw, Send, Globe, Info, AlertTriangle, ArrowRight } from "lucide-react";

interface ProductType {
  id: string | number;
  name: string;
  price: number | string;
  image: string;
}

// Exquisite design fallback products matching the luxury marketplace theme
const FALLBACK_PRODUCTS: ProductType[] = [
  {
    id: "fb-1",
    name: "Classic Silk Chitenge Scarf",
    price: 450,
    image: "https://images.unsplash.com/photo-1601924638867-3a6de6b7a58e?q=80&w=800&auto=format&fit=crop"
  },
  {
    id: "fb-2",
    name: "Livingstone Leather Loafers",
    price: 1800,
    image: "https://images.unsplash.com/photo-1533867617858-e7b97e060509?q=80&w=800&auto=format&fit=crop"
  },
  {
    id: "fb-3",
    name: "Safari Expedition Heritage Jacket",
    price: 2400,
    image: "https://images.unsplash.com/photo-1614032128911-379669527ecb?q=80&w=800&auto=format&fit=crop"
  },
  {
    id: "fb-4",
    name: "Tanzanite Royal Sapphire Chrono",
    price: 8900,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800&auto=format&fit=crop"
  }
];

function Products() {
  const [products, setProducts] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiUrl, setApiUrl] = useState("/products");
  const [inputUrl, setInputUrl] = useState("/products");
  const [errorInfo, setErrorInfo] = useState<string | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorInfo(null);
    setUsingFallback(false);

    // Standard requested fetch implementation
    fetch(apiUrl)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        // Verify response data is an array
        if (Array.isArray(data)) {
          setProducts(data);
        } else if (data && typeof data === "object") {
          // Sometimes APIs return { products: [...] }
          const potentialArray = data.products || data.data || Object.values(data).find(Array.isArray);
          if (Array.isArray(potentialArray)) {
            setProducts(potentialArray);
          } else {
            throw new Error("API returned data, but could not detect a product array.");
          }
        } else {
          throw new Error("Invalid response format.");
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        console.log(err);
        
        // Graceful luxurious fallback so the page works perfectly
        setErrorInfo(err.message || "Failed to fetch from the specified endpoint.");
        setProducts(FALLBACK_PRODUCTS);
        setUsingFallback(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [apiUrl]);

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputUrl.trim()) {
      setApiUrl(inputUrl.trim());
    }
  };

  if (loading) {
    return (
      <div id="dynamic-products-section" className="py-24 px-6 max-w-7xl mx-auto flex flex-col items-center justify-center min-h-[50vh]">
        <div className="w-12 h-12 border-2 border-brand-gold border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-xl font-serif text-brand-ink/70 animate-pulse tracking-widest uppercase">
          Loading products...
        </h2>
        <p className="text-[10px] text-brand-gold font-bold uppercase tracking-widest mt-2">Connecting to {apiUrl}</p>
      </div>
    );
  }

  return (
    <div id="dynamic-products-section" className="py-20 px-6 max-w-7xl mx-auto space-y-12">
      {/* Interactive API Playground Banner */}
      <div className="bg-brand-ink text-brand-paper p-8 rounded-[40px] shadow-2xl space-y-6 border border-brand-gold/15 relative overflow-hidden group">
        <div className="absolute right-0 bottom-0 translate-y-1/3 translate-x-1/3 w-96 h-96 rounded-full bg-brand-gold/5 blur-3xl pointer-events-none group-hover:scale-110 transition-transform duration-1000" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-xl">
            <span className="text-[10px] text-brand-gold font-black uppercase tracking-[0.3em] flex items-center gap-2">
              <Globe size={12} className="animate-spin-slow" /> Integration Testing Suite
            </span>
            <h2 className="text-3xl font-serif">Dynamic API <span className="italic font-light text-brand-gold">Catalyzer</span></h2>
            <p className="text-xs text-brand-paper/70 font-light leading-relaxed">
              This sandbox fetches products from direct user endpoints. Change the address below to synchronize with your custom production feed dynamically.
            </p>
          </div>

          <form onSubmit={handleUrlSubmit} className="flex-1 w-full max-w-md flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder="Enter Custom API Endpoint..."
              className="flex-1 px-6 py-4 rounded-full bg-white/5 border border-white/10 text-xs text-brand-paper focus:border-brand-gold/50 outline-none font-mono focus:bg-white/10 transition-all select-all"
            />
            <button
              type="submit"
              className="px-8 py-4 bg-brand-gold text-brand-ink rounded-full text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-brand-paper hover:text-brand-ink transition-all active:scale-95 whitespace-nowrap"
            >
              <span>Connect</span>
              <Send size={12} />
            </button>
          </form>
        </div>

        {/* Status Line */}
        <div className="flex flex-wrap items-center gap-4 text-[9px] uppercase tracking-widest font-black pt-4 border-t border-white/10 text-brand-paper/50 relative z-10">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${usingFallback ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500 animate-pulse'}`} />
            <span>Feed Address: <span className="font-mono text-brand-gold select-all">{apiUrl}</span></span>
          </div>
          
          {usingFallback ? (
            <div className="flex items-center gap-1.5 text-brand-gold">
              <AlertTriangle size={12} />
              <span>Offline Fallback Active (API Down / CORS Restricted)</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-emerald-400">
              <RefreshCw size={12} className="animate-spin-slow" />
              <span>Loaded successfully from remote server</span>
            </div>
          )}
        </div>
      </div>

      {/* Grid Layout - Standard user request class styled matching luxurious architecture */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {products.map((product) => (
          <motion.div 
            key={product.id} 
            className="card group bg-brand-paper rounded-[40px] p-6 border border-brand-ink/5 hover:border-brand-gold/30 hover:shadow-2xl hover:-translate-y-1 transition-all duration-500 flex flex-col"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {/* Image Container with elegant framing */}
            <div className="relative aspect-[4/5] w-full rounded-[30px] overflow-hidden bg-brand-ink/5 mb-6">
              <img
                src={product.image || "https://images.unsplash.com/photo-1533867617858-e7b97e060509?q=80&w=800&auto=format&fit=crop"}
                alt={product.name}
                loading="lazy"
                width="200"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-brand-ink/0 group-hover:bg-brand-ink/10 transition-all cursor-pointer" />
            </div>

            {/* Product Meta */}
            <div className="space-y-2 flex-1 flex flex-col justify-between">
              <div>
                <span className="text-[8px] uppercase tracking-widest font-bold text-brand-gold">Dynamic Inventory</span>
                <h3 className="font-serif text-lg text-brand-ink group-hover:text-brand-gold transition-colors line-clamp-2">
                  {product.name}
                </h3>
              </div>
              <div className="pt-4 border-t border-brand-ink/5 flex items-center justify-between">
                <p className="font-mono text-xs font-black text-brand-ink">
                  K{product.price}
                </p>
                <span className="text-[9px] uppercase tracking-widest font-bold opacity-30 group-hover:opacity-100 group-hover:text-brand-gold transition-all flex items-center gap-1">
                  Exquisite <ArrowRight size={10} />
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default Products;
