import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, HelpCircle, Shield, Truck, CreditCard, ShoppingBag, Smartphone, 
  Sun, Moon, Star, MapPin, MessageSquare, Briefcase, Zap, 
  Instagram, UserCheck, ShieldCheck, TrendingUp
} from 'lucide-react';
import { useTheme } from '../ThemeContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenTracker?: () => void;
  onOpenVendorPortal?: () => void;
  onOpenInvestorHub?: () => void;
}

export default function SettingsModal({ isOpen, onClose, onOpenTracker, onOpenVendorPortal, onOpenInvestorHub }: SettingsModalProps) {
  const { theme, setTheme } = useTheme();

  const handleSupportClick = () => {
    window.open('https://wa.me/260770185858', '_blank');
  };

  const handleInstagramClick = () => {
    window.open('https://instagram.com/dreamlight_zambia', '_blank');
  };

  const handleAction = (label: string) => {
    onClose();
    switch (label) {
      case "Track Parcel":
        onOpenTracker?.();
        break;
      case "Partner Portal":
        onOpenVendorPortal?.();
        break;
      case "Investor Hub":
        onOpenInvestorHub?.();
        break;
      case "WhatsApp Support":
        handleSupportClick();
        break;
      case "Official Instagram":
        handleInstagramClick();
        break;
    }
  };
  
  const features = [
    {
      icon: <ShoppingBag className="text-brand-gold" size={18} />,
      title: "Curated Marketplace",
      description: "Elite selection of Cars, Agriculture, Fashion, and Tech, hand-picked for the Zambian market.",
      action: () => onClose()
    },
    {
      icon: <Truck className="text-brand-gold" size={18} />,
      title: "Logistics Hub",
      description: "Real-time tracking of all local and international parcels via our integrated dispatch system.",
      action: () => { onClose(); onOpenTracker?.(); }
    },
    {
      icon: <ShieldCheck className="text-brand-gold" size={18} />,
      title: "Investor Command Center",
      description: "Interactive simulation matrices and dividend projections for executive venture partners.",
      action: () => { onClose(); onOpenInvestorHub?.(); }
    },
    {
      icon: <Briefcase className="text-brand-gold" size={18} />,
      title: "Executive Services",
      description: "Bespoke sourcing and personal shopping for high-net-worth clients and corporate entities.",
      action: handleSupportClick
    },
    {
      icon: <CreditCard className="text-brand-gold" size={18} />,
      title: "ZMK Integrated Pay",
      description: "Seamless checkout via Airtel Money, MTN MoMo, and local bank card processing.",
      action: () => onClose()
    },
    {
      icon: <Smartphone className="text-brand-gold" size={18} />,
      title: "Enterprise Web App",
      description: "Install our PWA for offline access, lower data usage, and instant push notifications.",
      action: () => {
        // Simple PWA prompt simulation or info
        alert("To install, use your browser's 'Add to Home Screen' option.");
      }
    }
  ];

  const quickActions = [
    { label: "Track Parcel", icon: <MapPin size={14} /> },
    { label: "Investor Hub", icon: <TrendingUp size={14} className="text-brand-gold" /> },
    { label: "Partner Portal", icon: <UserCheck size={14} /> },
    { label: "WhatsApp Support", icon: <MessageSquare size={14} /> },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-brand-ink/80 backdrop-blur-md"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-brand-paper shadow-2xl overflow-hidden rounded-sm border border-brand-ink/10"
          >
            {/* Header */}
            <div className="p-8 border-b border-brand-ink/5 flex justify-between items-center bg-brand-paper/50 backdrop-blur-xl">
              <div>
                <h2 className="text-2xl font-sans font-medium tracking-tight flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-brand-gold/10 flex items-center justify-center">
                    <Zap className="text-brand-gold" size={18} />
                  </div>
                  Hub & Settings
                </h2>
                <p className="text-[9px] text-brand-gold mt-1 uppercase tracking-[0.3em] font-black">Dream Light Operations Center • Zambia</p>
              </div>
              <button 
                onClick={onClose}
                className="w-10 h-10 flex items-center justify-center hover:bg-brand-ink/5 transition-colors rounded-full text-brand-ink/60"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content Container */}
            <div className="max-h-[70vh] overflow-y-auto no-scrollbar">
              <div className="p-8 space-y-12">
                
                {/* Visual Preference Section */}
                <section>
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-1 h-4 bg-brand-gold rounded-full" />
                    <h3 className="text-xs uppercase tracking-widest font-black text-brand-ink/60">Visual Interface</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setTheme('light')}
                      className={`flex items-center justify-between p-4 border transition-all rounded-sm group ${
                        theme === 'light' 
                        ? 'border-brand-gold bg-brand-gold/5' 
                        : 'border-brand-ink/10 hover:border-brand-gold/40'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Sun size={18} className={theme === 'light' ? 'text-brand-gold' : 'text-brand-ink/60'} />
                        <span className={`text-[10px] uppercase tracking-widest font-black ${theme === 'light' ? 'text-brand-gold' : 'text-brand-ink/80'}`}>White Edition</span>
                      </div>
                      {theme === 'light' && <div className="w-1.5 h-1.5 rounded-full bg-brand-gold animate-pulse" />}
                    </button>
                    <button
                      onClick={() => setTheme('dark')}
                      className={`flex items-center justify-between p-4 border transition-all rounded-sm group ${
                        theme === 'dark' 
                        ? 'border-brand-gold bg-brand-gold/5' 
                        : 'border-brand-ink/10 hover:border-brand-gold/40'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Moon size={18} className={theme === 'dark' ? 'text-brand-gold' : 'text-brand-ink/60'} />
                        <span className={`text-[10px] uppercase tracking-widest font-black ${theme === 'dark' ? 'text-brand-gold' : 'text-brand-ink/80'}`}>Dark Fumes</span>
                      </div>
                      {theme === 'dark' && <div className="w-1.5 h-1.5 rounded-full bg-brand-gold animate-pulse" />}
                    </button>
                  </div>
                </section>

                {/* Quick Shortcuts */}
                <section>
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-1 h-4 bg-brand-gold rounded-full" />
                    <h3 className="text-xs uppercase tracking-widest font-black text-brand-ink/60">Quick Actions</h3>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {quickActions.map((action, idx) => (
                      <button 
                        key={idx}
                        onClick={() => handleAction(action.label)}
                        className="flex flex-col items-center gap-2 p-4 border border-brand-ink/10 hover:border-brand-gold bg-brand-ink/[0.04] transition-all rounded-sm group text-left"
                      >
                        <div className="text-brand-ink/60 group-hover:text-brand-gold transition-colors">{action.icon}</div>
                        <span className="text-[8px] uppercase tracking-widest font-black group-hover:text-brand-ink transition-colors">{action.label}</span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Comprehensive Feature Directory */}
                <section>
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-1 h-4 bg-brand-gold rounded-full" />
                    <h3 className="text-xs uppercase tracking-widest font-black text-brand-ink/60">Feature Directory</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {features.map((item, idx) => (
                      <button 
                        onClick={item.action}
                        key={idx} 
                        className="p-5 border border-brand-ink/10 bg-brand-ink/[0.03] rounded-sm group hover:bg-white hover:shadow-xl hover:shadow-brand-gold/5 transition-all text-left"
                      >
                        <div className="flex gap-4">
                          <div className="mt-1 opacity-80 group-hover:opacity-100 transition-opacity">{item.icon}</div>
                          <div>
                            <h4 className="text-[10px] font-black uppercase tracking-widest mb-1.5 group-hover:text-brand-gold transition-colors">{item.title}</h4>
                            <p className="text-[10px] text-brand-ink/70 leading-relaxed font-normal">{item.description}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Brand Philosophy Footer */}
                <section className="bg-brand-ink text-brand-paper p-8 rounded-sm overflow-hidden relative">
                  <div className="relative z-10">
                    <p className="text-[10px] uppercase tracking-[0.4em] font-black text-brand-gold mb-3 opacity-60">Professional Excellence</p>
                    <p className="text-sm font-serif italic text-white/90 leading-relaxed max-w-sm">
                      "Bridging the gap between global luxury and local accessibility. Our mission is to refine the Zambian digital commerce landscape through integrity, technology, and style."
                    </p>
                    <div className="mt-6 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full border border-brand-gold/30 flex items-center justify-center text-[10px] font-black text-brand-gold">IDB</div>
                      <div>
                        <p className="text-[9px] uppercase tracking-widest font-black text-white">Isaac D. Banda</p>
                        <p className="text-[8px] uppercase tracking-[0.2em] opacity-40">FOUNDER & CEO</p>
                      </div>
                    </div>
                  </div>
                  <div className="absolute top-0 right-0 w-64 h-64 bg-brand-gold/5 blur-[80px] rounded-full -translate-y-1/2 translate-x-1/2" />
                </section>

              </div>
            </div>

            {/* Bottom Bar */}
            <div className="p-6 bg-brand-paper border-t border-brand-ink/5 flex flex-col sm:flex-row justify-between items-center gap-4">
              <p className="text-[9px] uppercase tracking-[0.3em] font-black opacity-60 font-mono">DLZM OS 2.1.0 • Verified Environment</p>
              <button 
                onClick={onClose}
                className="px-10 py-4 bg-brand-ink text-white text-[10px] font-black uppercase tracking-[0.2em] hover:bg-brand-gold hover:text-brand-ink transition-all transform hover:-translate-y-0.5"
              >
                Acknowledge & Sync
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
