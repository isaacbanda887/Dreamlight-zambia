import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CheckCircle2, ChevronRight, Store, Phone, CreditCard, Tag, LogIn, Sparkles, Coins, HelpCircle } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../AuthContext';
import AuthModal from './AuthModal';
import { usePaymentSettings } from '../usePaymentSettings';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function RegistrationModal({ isOpen, onClose }: RegistrationModalProps) {
  const { user, profile, updateProfile } = useAuth();
  const { settings } = usePaymentSettings();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    businessName: '',
    phone: '',
    category: 'Clothes',
    description: '',
    adTier: 'standard' // 'standard' | 'featured' | 'none'
  });

  const getCategoryDetails = (cat: string) => {
    const eliteCategories = ['Cars', 'Agriculture', 'Tech', 'Services', 'Malls'];
    const isElite = eliteCategories.includes(cat);
    return {
      isElite,
      listingFee: isElite ? 1500 : 500,
      tierName: isElite ? 'Elite Enterprise Partner' : 'Standard Boutique Partner',
      description: isElite 
        ? 'SaaS directory placement in luxury vehicles, heavy farming tech, hardware, or bespoke agency services.' 
        : 'Elegant boutique product listing for premium garments, footwear, and luxury linen accessories.'
    };
  };

  const getAdTierFee = (tier: string) => {
    if (tier === 'standard') return 500;
    if (tier === 'featured') return 1500;
    return 0;
  };

  const activeDetails = getCategoryDetails(formData.category);
  const totalAppliedFee = activeDetails.listingFee + getAdTierFee(formData.adTier);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setLoading(true);
    try {
      if (profile?.role === 'customer') {
        await updateProfile({ role: 'vendor' });
      }

      await addDoc(collection(db, 'registrations'), {
        businessName: formData.businessName,
        phone: formData.phone,
        category: formData.category,
        description: formData.description || 'Premium partner listed on the verified DLZM Marketplace catalog showcase.',
        adTier: formData.adTier,
        categoryFee: activeDetails.listingFee,
        bannerSponsorshipFee: getAdTierFee(formData.adTier),
        totalAdFee: totalAppliedFee,
        userId: user.uid,
        status: 'approved',
        isMonthlyPaid: false, // first month is free trial
        createdAt: serverTimestamp()
      });
      setStep(3);
    } catch (error) {
      console.error('Registration failed:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-brand-ink/80 backdrop-blur-sm"
      />

      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="relative w-full max-w-xl bg-brand-paper rounded-3xl overflow-hidden shadow-2xl"
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 hover:bg-brand-ink/5 rounded-full transition-colors z-10"
        >
          <X size={20} />
        </button>

        <div className="p-8 md:p-12">
          {!user ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-brand-gold/10 rounded-full flex items-center justify-center mx-auto mb-6 text-brand-gold">
                <Store size={32} />
              </div>
              <h2 className="text-3xl font-serif mb-4">Vendor <span className="italic">Gateway</span></h2>
              <p className="text-sm text-brand-ink/60 mb-8 max-w-xs mx-auto">
                Sign in or register your platform account to apply for advertising slots and reach thousands of customers.
              </p>
              <button 
                onClick={() => setIsAuthModalOpen(true)}
                className="bg-brand-ink text-brand-paper px-8 py-3 rounded-full text-xs uppercase tracking-widest font-black hover:scale-105 transition-transform flex items-center gap-2 mx-auto"
              >
                <LogIn size={16} /> Sign In / Register
              </button>
            </div>
          ) : (
            <>
              {step === 1 && (
                <div className="space-y-6">
                  <header>
                    <p className="text-[10px] uppercase tracking-[0.3em] font-black text-brand-gold mb-2">Step 01 / 02</p>
                    <h2 className="text-4xl font-serif">Vendor <span className="italic">Ad Application</span></h2>
                    {profile?.role === 'customer' && (
                      <p className="text-[10px] text-brand-gold font-bold uppercase mt-2">Note: You are currently a Customer. Applying will upgrade your role.</p>
                    )}
                  </header>

                  <div className="space-y-4 max-h-[45vh] overflow-y-auto pr-1 no-scrollbar">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-brand-ink/80">Business Name</label>
                      <div className="relative">
                        <Store className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-gold" size={18} />
                        <input 
                          type="text" 
                          placeholder="e.g. Lusaka Luxury Linens"
                          className="w-full bg-brand-ink/5 border-none rounded-xl py-4 pl-12 pr-4 focus:ring-1 focus:ring-brand-gold transition-all text-xs"
                          value={formData.businessName}
                          onChange={(e) => setFormData({...formData, businessName: e.target.value})}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-brand-ink/80">Business Phone</label>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-gold" size={18} />
                        <input 
                          type="tel" 
                          placeholder="+260 ..."
                          className="w-full bg-brand-ink/5 border-none rounded-xl py-4 pl-12 pr-4 focus:ring-1 focus:ring-brand-gold transition-all text-xs"
                          value={formData.phone}
                          onChange={(e) => setFormData({...formData, phone: e.target.value})}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-brand-ink/80">Ad Description / Brand Tagline</label>
                      <textarea 
                        placeholder="Describe your boutique or brand... (e.g., Premium bespoke imported Italian footwear and couture styling clients.)"
                        rows={2}
                        className="w-full bg-brand-ink/5 border-none rounded-xl py-3 px-4 focus:ring-1 focus:ring-brand-gold transition-all text-xs resize-none"
                        value={formData.description}
                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-brand-ink/80">Premium Category</label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {['Clothes', 'Shoes', 'Cars', 'Agriculture', 'Tech', 'Home', 'Services', 'Malls'].map((cat) => {
                          const isElite = ['Cars', 'Agriculture', 'Tech', 'Services', 'Malls'].includes(cat);
                          return (
                            <button
                              key={cat}
                              onClick={() => {
                                setFormData({...formData, category: cat});
                              }}
                              className={`py-3 px-4 rounded-xl text-xs font-bold transition-all border flex flex-col items-center justify-center gap-1 ${
                                formData.category === cat 
                                  ? 'bg-brand-gold text-brand-ink border-brand-gold' 
                                  : 'bg-transparent border-brand-ink/10 hover:border-brand-gold/30'
                              }`}
                            >
                              <span>{cat}</span>
                              <span className={`text-[7px] uppercase font-mono px-1 rounded-sm ${
                                formData.category === cat ? 'bg-brand-ink/20 text-brand-ink' : (isElite ? 'bg-yellow-500/10 text-brand-gold' : 'bg-brand-ink/5 text-brand-ink/40')
                              }`}>
                                {isElite ? 'Elite' : 'Boutique'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <button 
                    disabled={!formData.businessName || !formData.phone}
                    onClick={() => setStep(2)}
                    className="w-full bg-brand-ink text-brand-paper py-4 rounded-xl text-xs uppercase tracking-widest font-black flex items-center justify-center gap-2 hover:bg-brand-gold hover:text-brand-ink transition-all disabled:opacity-50 disabled:hover:bg-brand-ink disabled:hover:text-brand-paper"
                  >
                    Continue to Promotion <ChevronRight size={16} />
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <header>
                    <p className="text-[10px] uppercase tracking-[0.3em] font-black text-brand-gold mb-1">Step 02 / 02</p>
                    <h2 className="text-3xl font-serif">Monetization <span className="italic">& Placement</span></h2>
                    <p className="text-[9px] uppercase tracking-widest font-black text-brand-ink/50 leading-relaxed mt-1">
                      Category: {formData.category} ({activeDetails.tierName})
                    </p>
                  </header>

                  <div className="space-y-4 max-h-[48vh] overflow-y-auto pr-1 no-scrollbar">
                    {/* Mandatory Listing SaaS Fee */}
                    <div className="p-4 rounded-2xl bg-brand-ink/5 flex flex-col justify-between text-left border border-brand-ink/5">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <Store size={16} className="text-brand-gold" />
                          <span className="font-bold uppercase tracking-widest text-[9px] text-brand-ink">SaaS Directory Seat</span>
                        </div>
                        <span className="text-sm font-bold font-sans text-brand-gold">ZMW {activeDetails.listingFee}/mo</span>
                      </div>
                      <p className="text-[10px] text-brand-ink/75 mt-1 leading-relaxed">
                        {activeDetails.description} Includes active customer routing.
                      </p>
                    </div>

                    <p className="text-[10px] uppercase tracking-widest font-black text-brand-ink/65 pt-2">Select Advertising level</p>

                    {/* Standard Slot Card */}
                    <button 
                      onClick={() => setFormData({...formData, adTier: 'standard'})}
                      className={`w-full p-5 rounded-2xl border text-left transition-all relative ${
                        formData.adTier === 'standard' 
                        ? 'border-brand-gold bg-brand-gold/5' 
                        : 'border-brand-ink/10 hover:border-brand-gold/35 bg-transparent opacity-80'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className={`text-[8px] uppercase tracking-widest px-2.5 py-1 rounded-md font-black ${
                            formData.adTier === 'standard' ? 'bg-brand-ink text-brand-gold' : 'bg-brand-ink/5 text-brand-ink/50'
                          }`}>
                            Standard Ad Slot
                          </span>
                          <h4 className="text-xl font-serif mt-2">ZMW 500 <span className="text-xs font-sans text-brand-ink/60 font-normal">/ mo</span></h4>
                        </div>
                        <div className="w-5 h-5 rounded-full border border-brand-gold flex items-center justify-center">
                          {formData.adTier === 'standard' && <div className="w-2.5 h-2.5 rounded-full bg-brand-gold" />}
                        </div>
                      </div>
                      <p className="text-[11px] text-brand-ink/70 leading-relaxed font-light mb-3">
                        Promotes your brand across mid-level category feeds, search rankings, and product discover loops with an interactive catalog.
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[9px] uppercase font-bold tracking-wider text-brand-ink/60">
                        <span>• 2.5x Typical Organic Lift</span>
                        <span>• Standard Search Priority</span>
                        <span>• Mixed feed grid banners</span>
                      </div>
                    </button>

                    {/* Featured High-Traffic Slot Card */}
                    <button 
                      onClick={() => setFormData({...formData, adTier: 'featured'})}
                      className={`w-full p-5 rounded-2xl border text-left transition-all relative overflow-hidden ${
                        formData.adTier === 'featured' 
                        ? 'border-brand-gold bg-brand-gold/10' 
                        : 'border-brand-ink/10 hover:border-brand-gold/35 bg-transparent'
                      }`}
                    >
                      <div className="absolute top-0 right-0 bg-brand-gold text-brand-ink text-[7px] uppercase tracking-[0.2em] font-black px-4 py-1.5 rounded-bl-xl">
                        High Traffic
                      </div>

                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className={`text-[8px] uppercase tracking-widest px-2.5 py-1 rounded-md font-black ${
                            formData.adTier === 'featured' ? 'bg-brand-gold text-brand-ink' : 'bg-brand-gold/20 text-brand-gold'
                          }`}>
                            Featured High-Traffic Slot
                          </span>
                          <h4 className="text-xl font-serif mt-2 text-brand-gold">ZMW 1,500 <span className="text-xs font-sans text-brand-ink/60 font-normal">/ mo</span></h4>
                        </div>
                        <div className="w-5 h-5 rounded-full border border-brand-gold flex items-center justify-center">
                          {formData.adTier === 'featured' && <div className="w-2.5 h-2.5 rounded-full bg-brand-gold" />}
                        </div>
                      </div>
                      <p className="text-[11px] text-brand-ink/75 leading-relaxed font-light mb-3">
                        Maximum visibility. Pin your brand to the hero slideshow, premium checkout flow recommendation loops, cart upsell slides, and gain priority messaging.
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[9px] uppercase font-black tracking-widest text-brand-gold">
                        <span>• 6x Elite Traffic Surge</span>
                        <span>• Hero Home Showcase</span>
                        <span>• Active Cart upsell loop</span>
                        <span>• Priority push priority</span>
                      </div>
                    </button>

                    {/* No Ad Tier Option */}
                    <button 
                      onClick={() => setFormData({...formData, adTier: 'none'})}
                      className={`w-full p-3.5 rounded-xl border text-left transition-all ${
                        formData.adTier === 'none' 
                        ? 'border-brand-gold bg-brand-gold/5' 
                        : 'border-brand-ink/10 hover:border-brand-gold/20 bg-transparent opacity-60'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] uppercase tracking-widest font-black text-brand-ink/60">No Premium Advertising Seat</span>
                          <span className="text-[10px] text-brand-ink/40 font-mono font-bold">(Directory Listing Only - ZMW 0)</span>
                        </div>
                        <div className="w-4 h-4 rounded-full border border-brand-ink/20 flex items-center justify-center">
                          {formData.adTier === 'none' && <div className="w-2 h-2 rounded-full bg-brand-gold" />}
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Calculated summary */}
                  <div className="border-y border-brand-ink/5 py-4 space-y-2 shrink-0">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase tracking-widest font-black opacity-60">1st Month Billing</span>
                      <span className="text-lg font-serif text-green-550 font-bold uppercase tracking-wider">ZMW 0.00 (Promo Trial)</span>
                    </div>
                    <div className="flex justify-between items-center text-xs opacity-80">
                      <span className="text-[10px] uppercase tracking-widest font-bold opacity-40">Subsequent Monthly Fee</span>
                      <span className="font-sans font-black text-brand-gold text-sm">ZMW {totalAppliedFee}.00 / month</span>
                    </div>
                  </div>

                  <div className="bg-brand-gold/10 p-4 rounded-xl border border-brand-gold/25 space-y-2">
                    <p className="text-[9px] uppercase tracking-widest font-black text-brand-gold flex items-center gap-1.5 leading-none">
                      <Coins size={10} /> Free Month Active (No Deposito Required)
                    </p>
                    <p className="text-[11px] leading-relaxed font-light">
                      Welcome to DLZM! Your first month is 100% free with unlimited advertising functionality. Ads will go live instantly. To maintain coverage after 30 days, simply complete a monthly transfer of <span className="font-bold text-brand-gold">ZMW {totalAppliedFee}.00</span> to <span className="font-medium">{settings.bankName}</span> A/C: <span className="font-mono font-bold tracking-wider text-brand-ink">{settings.bankAccount}</span> ({settings.accountName}).
                    </p>
                  </div>

                  <div className="flex gap-4">
                    <button 
                      onClick={() => setStep(1)}
                      className="px-6 py-4 rounded-xl border border-brand-ink/10 text-xs font-bold hover:bg-brand-ink/5 transition-all text-[10px] uppercase tracking-widest font-black"
                    >
                      Back
                    </button>
                    <button 
                      onClick={handleSubmit}
                      disabled={loading}
                      className="flex-1 bg-brand-ink text-brand-paper py-4 rounded-xl text-xs uppercase tracking-widest font-black flex items-center justify-center gap-2 hover:bg-brand-gold hover:text-brand-ink transition-all disabled:opacity-50"
                    >
                      {loading ? 'Processing...' : 'Acknowledge & Apply'}
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="text-center py-12">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="w-20 h-20 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mx-auto mb-8"
                  >
                    <CheckCircle2 size={40} />
                  </motion.div>
                  <h2 className="text-3xl font-serif mb-4">Trial <span className="italic text-brand-gold">Active</span></h2>
                  <p className="text-sm text-brand-ink/65 mb-12 max-w-xs mx-auto leading-relaxed">
                    Thank you, {formData.businessName}. Your free promotional advertiser month is active instantly! Your listed items in the <strong className="text-brand-gold font-bold">{formData.category}</strong> category and your dynamic campaign slots are live on our storefront right now.
                  </p>
                  <button 
                    onClick={onClose}
                    className="bg-brand-ink text-brand-paper px-12 py-4 rounded-full text-xs uppercase tracking-widest font-black hover:bg-brand-gold hover:text-brand-ink transition-all shadow-xl"
                  >
                    Back to Shop
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
    </div>
  );
}
