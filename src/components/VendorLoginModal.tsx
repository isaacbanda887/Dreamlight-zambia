import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Store, Lock, Mail, ArrowRight, ShieldCheck, Eye, EyeOff } from 'lucide-react';

interface VendorLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVendorLogin: () => void;
  onSwitchToApply?: () => void;
}

export default function VendorLoginModal({ isOpen, onClose, onVendorLogin, onSwitchToApply }: VendorLoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulate vendor auth
    setTimeout(() => {
      setIsLoading(false);
      onVendorLogin();
      onClose();
    }, 1500);
  };

  const handleApplyClick = () => {
    onClose();
    onSwitchToApply?.();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-brand-ink/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-md bg-white shadow-2xl overflow-hidden rounded-sm"
          >
            <div className="p-8 border-b border-brand-ink/5 flex justify-between items-center bg-brand-paper">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-brand-gold flex items-center justify-center">
                  <Store className="text-brand-ink" size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-sans font-medium tracking-tight">Vendor Portal</h2>
                  <p className="text-[10px] text-brand-ink/50 mt-1 uppercase tracking-widest font-bold">Advertise & Manage Products</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-brand-ink/5 transition-colors rounded-full"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-bold opacity-40 flex items-center gap-2">
                    <Mail size={12} /> Vendor Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-brand-paper border border-brand-ink/5 focus:border-brand-gold/50 outline-none transition-all text-sm font-light"
                    placeholder="vendor@company.zm"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-bold opacity-40 flex items-center gap-2">
                    <Lock size={12} /> Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-4 pr-12 py-3 bg-brand-paper border border-brand-ink/5 focus:border-brand-gold/50 outline-none transition-all text-sm font-light"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-brand-ink/40 hover:text-brand-gold rounded-full hover:bg-brand-ink/5 transition-all outline-none"
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <div className="flex justify-end">
                    <button type="button" className="text-[9px] uppercase tracking-widest font-black text-brand-gold hover:text-brand-ink transition-colors">
                      Forgot Password?
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-brand-gold/5 border border-brand-gold/10 rounded-sm">
                <div className="flex gap-3">
                  <ShieldCheck className="text-brand-gold shrink-0" size={18} />
                  <div>
                    <p className="text-[10px] leading-relaxed text-brand-ink/60 uppercase tracking-wider font-bold">
                      Verified Vendor Access
                    </p>
                    <p className="text-[8px] text-brand-gold font-black uppercase mt-1">
                      Placement Fees Required for Advertisers
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 bg-brand-ink text-white text-xs font-bold uppercase tracking-[0.2em] hover:bg-brand-gold hover:text-brand-ink transition-all flex items-center justify-center gap-3 group disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white animate-spin" />
                ) : (
                  <>
                    Secure Login <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
              
              <div className="text-center">
                <p className="text-[10px] text-brand-ink/40 uppercase tracking-widest font-bold">
                  Not a vendor yet? <button type="button" onClick={handleApplyClick} className="text-brand-gold hover:underline">Apply for Placement</button>
                </p>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
