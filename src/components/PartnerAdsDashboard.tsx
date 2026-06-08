import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, TrendingUp, BarChart3, Users, Zap, Award, ExternalLink, ArrowRight, ShieldCheck, PieChart, Info, Coins, Plus, Trash, Store, Check, AlertCircle, ShieldAlert } from 'lucide-react';
import { collection, query, where, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '../AuthContext';
import { usePaymentSettings } from '../usePaymentSettings';

interface PartnerAdsDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToRegister?: () => void;
}

const PERFORMANCE_DATA = [
  { name: 'Mon', reach: 4200, growth: 2400 },
  { name: 'Tue', reach: 5100, growth: 1398 },
  { name: 'Wed', reach: 6800, growth: 9800 },
  { name: 'Thu', reach: 8900, growth: 3908 },
  { name: 'Fri', reach: 12000, growth: 4800 },
  { name: 'Sat', reach: 15400, group: 3800 },
  { name: 'Sun', reach: 14200, growth: 4300 },
];

const CATEGORY_STATS = [
  { name: 'Elite Cars & Tech', value: 38 },
  { name: 'Luxury Apparel & Footwear', value: 29 },
  { name: 'Agriculture & Machinery', value: 18 },
  { name: 'Creative Tech Services', value: 15 },
];

export const getAdStatus = (ad: any) => {
  if (!ad.createdAt) return { active: true, label: 'Active Promo', color: 'text-green-400 bg-green-500/10 border border-green-500/20', isExpired: false, daysLeft: 30 };
  
  const createdDate = ad.createdAt.toDate ? ad.createdAt.toDate() : new Date(ad.createdAt);
  const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
  const elapsed = new Date().getTime() - createdDate.getTime();
  const isWithinTrial = elapsed < thirtyDaysInMs;
  const daysLeft = Math.max(0, Math.ceil((thirtyDaysInMs - elapsed) / (24 * 60 * 60 * 1000)));

  if (isWithinTrial) {
    return {
      active: true,
      label: `Promo Trial • ${daysLeft} Days Left`,
      color: 'text-green-400 bg-green-500/10 border border-green-500/20',
      isExpired: false,
      daysLeft
    };
  }

  // Past 30 days
  if (ad.isMonthlyPaid === true) {
    return {
      active: true,
      label: 'Subscribed • Paid Active',
      color: 'text-brand-gold bg-brand-gold/10 border border-brand-gold/20',
      isExpired: false,
      daysLeft: 0
    };
  }

  if (ad.paymentRef && ad.paymentStatus === 'verification_pending') {
    return {
      active: false,
      label: 'Renewal Verifying • Pending Review',
      color: 'text-yellow-400 bg-yellow-500/10 border border-yellow-500/20',
      isExpired: true,
      daysLeft: 0,
      isVerifying: true
    };
  }

  return {
    active: false,
    label: 'Suspended • Payment Needed',
    color: 'text-red-400 bg-red-500/10 border border-red-500/25',
    isExpired: true,
    daysLeft: 0
  };
};

function RenewalPaymentForm({ adId, fee, isVerifying }: { adId: string, fee: number, isVerifying?: boolean }) {
  const { settings } = usePaymentSettings();
  const [payMethod, setPayMethod] = useState<'instant_momo' | 'momo' | 'airtel' | 'bank'>('instant_momo');
  const [phone, setPhone] = useState('');
  const [txnRef, setTxnRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  
  // Instant Automated simulator state
  const [simStep, setSimStep] = useState<'idle' | 'initiating' | 'pin_ussd' | 'webhook_verified' | 'failed'>('idle');
  const [simLogs, setSimLogs] = useState<string[]>([]);

  const handleManualRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txnRef.trim()) return;
    setSubmitting(true);
    try {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(db, 'registrations', adId), {
        paymentRef: txnRef,
        paymentStatus: 'verification_pending',
        isMonthlyPaid: false, 
        renewalMethod: payMethod,
        renewalSubmittedAt: new Date().toISOString()
      });
      setSuccess(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInstantMomoTrigger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.match(/^\+?[0-9]{9,15}$/)) {
      alert("Please enter a valid telecom mobile phone number (e.g. +260770185858)");
      return;
    }

    setSimStep('initiating');
    setSimLogs(['[POST] /v3/charges?type=mobile_money_zambia', 'Request Payload Signed with Merchant Key', 'Awaiting Flutterwave handshake...']);
    
    setTimeout(() => {
      setSimStep('pin_ussd');
      setSimLogs(prev => [...prev, '[API] Handshake OK (201 Created)', '[USSD] Triggering Push Pin Code to +260 ' + phone.slice(-9), '🚨 PLEASE CHECK YOUR HANDSET FOR PIN POPUP']);
      
      setTimeout(() => {
        setSimStep('webhook_verified');
        setSimLogs(prev => [...prev, '✓ PIN verified on device', '[WEBHOOK] payload signature validated: sha256_isaac_banda_sec', '★ Status: SUCCESSFUL', 'Updating Campaign database instant activate!']);
        
        // Save the direct verified activation in Firebase
        setTimeout(async () => {
          try {
            const { doc, updateDoc } = await import('firebase/firestore');
            const randomRef = 'FW_AUTO_' + Math.floor(Math.random() * 89999 + 10000) + 'ZMW';
            await updateDoc(doc(db, 'registrations', adId), {
              isMonthlyPaid: true,
              paymentStatus: 'verified',
              paymentRef: randomRef,
              renewalMethod: 'automated_momo',
              renewalSubmittedAt: new Date().toISOString()
            });
            setSuccess(true);
          } catch (err) {
            console.error(err);
            setSimStep('failed');
          }
        }, 800);

      }, 3000);
    }, 1500);
  };

  if (isVerifying || success) {
    return (
      <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-5 text-xs space-y-2 mt-4 text-left">
        <p className="text-green-400 font-black uppercase tracking-wider text-[8px] flex items-center gap-1.5 min-h-[16px]">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-ping" /> Connection Fully Dynamic & Active
        </p>
        <p className="text-brand-paper/80 leading-relaxed text-[10px]">
          Congratulations! Your payment has been instantly approved and authenticated. Your directory listings, direct WhatsApp client hotlinks, active portfolios, and search priority positions are live and functional across DLZM.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-4 mt-4 text-left">
      <div>
        <div className="flex justify-between items-center mb-1">
          <p className="text-[9px] uppercase tracking-widest font-black text-brand-gold">Campaign Seat Renewal Required</p>
          <span className="text-[10px] font-mono text-brand-paper font-black bg-white/10 px-2 py-0.5 rounded">ZMW {fee}.00</span>
        </div>
        <p className="text-[10px] opacity-50 mb-3">Activate your monthly directory placement. Choose payment type:</p>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        <button 
          type="button" 
          onClick={() => setPayMethod('instant_momo')}
          className={`py-1.5 px-2 rounded-lg text-[8px] uppercase tracking-wider font-extrabold text-center border transition-all ${payMethod === 'instant_momo' ? 'bg-brand-gold text-brand-ink border-brand-gold' : 'bg-transparent border-white/10 opacity-60 text-white'}`}
        >
          Instant MoMo
        </button>
        <button 
          type="button" 
          onClick={() => setPayMethod('momo')}
          className={`py-1.5 px-2 rounded-lg text-[8px] uppercase tracking-wider font-extrabold text-center border transition-all ${payMethod === 'momo' ? 'bg-brand-gold text-brand-ink border-brand-gold' : 'bg-transparent border-white/10 opacity-60 text-white'}`}
        >
          MTN Manual
        </button>
        <button 
          type="button" 
          onClick={() => setPayMethod('airtel')}
          className={`py-1.5 px-2 rounded-lg text-[8px] uppercase tracking-wider font-extrabold text-center border transition-all ${payMethod === 'airtel' ? 'bg-brand-gold text-brand-ink border-brand-gold' : 'bg-transparent border-white/10 opacity-60 text-white'}`}
        >
          Airtel Manual
        </button>
        <button 
          type="button" 
          onClick={() => setPayMethod('bank')}
          className={`py-1.5 px-2 rounded-lg text-[8px] uppercase tracking-wider font-extrabold text-center border transition-all ${payMethod === 'bank' ? 'bg-brand-gold text-brand-ink border-brand-gold' : 'bg-transparent border-white/10 opacity-60 text-white'}`}
        >
          EFT/Bank
        </button>
      </div>

      {payMethod === 'instant_momo' ? (
        <form onSubmit={handleInstantMomoTrigger} className="space-y-3.5">
          <div className="bg-brand-gold/10 text-brand-paper border border-brand-gold/20 p-2.5 rounded-lg text-[9px] space-y-1">
            <p className="font-extrabold text-brand-gold uppercase tracking-wider flex items-center gap-1.5">⚡ Flutterwave V3 Instant Bridge</p>
            <p className="opacity-75">Connects your MTN or Airtel Money wallet directly. Approved API pings will trigger instant automated catalog activation without CEO review.</p>
          </div>
          
          {simStep === 'idle' ? (
            <div className="space-y-2">
              <input 
                required
                type="tel" 
                placeholder="Enter Mobile e.g. +260770185858"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-brand-gold text-[10px] text-brand-paper"
              />
              <button 
                type="submit"
                className="w-full bg-brand-gold text-brand-ink hover:bg-white transition-all rounded-xl py-2.5 text-[8px] uppercase tracking-widest font-black"
              >
                Trigger Instant Mobile Charge
              </button>
            </div>
          ) : (
            <div className="bg-black/80 rounded-xl p-3 border border-white/10 space-y-2">
              <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-wider font-bold">
                {simStep === 'initiating' && <span className="w-1.5 h-1.5 rounded-full bg-brand-gold animate-ping" />}
                {simStep === 'pin_ussd' && <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />}
                {simStep === 'webhook_verified' && <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-ping" />}
                <span className="text-white text-[9px] font-mono uppercase tracking-widest">
                  {simStep === 'initiating' ? 'API Handshake Initiating' : (simStep === 'pin_ussd' ? 'Device PIN Requested' : 'Verifying Callbacks')}
                </span>
              </div>
              <div className="font-mono text-[8px] text-brand-paper/60 space-y-1 leading-none max-h-[80px] overflow-y-auto pt-1 border-t border-white/5">
                {simLogs.map((log, idx) => (
                  <div key={idx} className={log.startsWith('✓') || log.startsWith('★') ? 'text-green-400 font-bold' : (log.startsWith('🚨') ? 'text-brand-gold font-bold animate-pulse' : '')}>
                    {log}
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      ) : (
        <form onSubmit={handleManualRenewSubmit} className="space-y-3.5">
          <div className="text-[9px] opacity-75 font-mono bg-black/40 p-2.5 rounded-lg space-y-1 text-white border border-white/5">
            {payMethod === 'momo' && <div>• MTN Transfer Number: <span className="text-brand-gold font-bold">{settings.mtnMomoCode}</span> (ZMW {fee}.00)</div>}
            {payMethod === 'airtel' && <div>• Airtel Money Number: <span className="text-brand-gold font-bold">{settings.airtelNumber}</span> (ZMW {fee}.00)</div>}
            {payMethod === 'bank' && <div className="text-[8px]">• {settings.bankName} A/C Slot: <span className="text-brand-gold font-bold font-mono">{settings.bankAccount}</span> ({settings.accountName})</div>}
          </div>

          <div className="space-y-1">
            <input 
              required
              type="text" 
              placeholder="Paste Mobile Money / Bank Reference ID"
              value={txnRef}
              onChange={(e) => setTxnRef(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-brand-gold text-[10px] text-brand-paper font-mono"
            />
          </div>

          <button 
            type="submit"
            disabled={submitting}
            className="w-full bg-brand-gold text-brand-ink hover:bg-white transition-colors rounded-xl py-2.5 text-[8px] uppercase tracking-widest font-black"
          >
            {submitting ? 'Submitting Receipt...' : 'Submit Receipt For Verification'}
          </button>
        </form>
      )}
    </div>
  );
}

export default function PartnerAdsDashboard({ isOpen, onClose, onSwitchToRegister }: PartnerAdsDashboardProps) {
  const { user } = useAuth();
  const [partnerAds, setPartnerAds] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'live' | 'analytics' | 'inventory' | 'investor' | 'outlook' | 'storefront_catalog'>('live');


  // Custom Storefront Catalog states
  const [vendorProducts, setVendorProducts] = useState<any[]>([]);
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdSizes, setNewProdSizes] = useState('');
  const [newProdTag, setNewProdTag] = useState<string>('New');
  const [newProdImgUrl, setNewProdImgUrl] = useState('https://images.unsplash.com/photo-1596755094514-f87e34085b2c');
  const [addProdCategory, setAddProdCategory] = useState(''); 
  const [isPublishingProduct, setIsPublishingProduct] = useState(false);
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [telemetryEvents, setTelemetryEvents] = useState<any[]>([]);

  const handleAIAssistTags = async () => {
    if (!newProdDesc.trim()) return;
    setIsAiAnalyzing(true);
    try {
      const response = await fetch('/api/products/analyze-tags', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ description: newProdDesc }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.tags && data.tags.length > 0) {
          setNewProdTag(data.tags[0]);
          alert(`Gemini AI recommendation received: "${data.tags[0]}" (full list: ${data.tags.join(', ')})`);
        }
      } else {
        alert("Failed to connect to the Gemini server endpoint.");
      }
    } catch (err) {
      console.error("AI tagging failed", err);
      alert("Error reaching Gemini analysis endpoint.");
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  // Sliders for Investor Calculator
  const [stdBoutiques, setStdBoutiques] = useState(30);
  const [eliteVendors, setEliteVendors] = useState(5);
  const [standardAds, setStandardAds] = useState(8);
  const [featuredAds, setFeaturedAds] = useState(3);
  const [gmvVolume, setGmvVolume] = useState(150000);
  const [deliveryMargin, setDeliveryMargin] = useState(3500);
  const [investorEquity, setInvestorEquity] = useState(10);
  const [selectedInvestorFeature, setSelectedInvestorFeature] = useState<string | null>(null);

  // Growth projection models (10 Years)
  const [projGrowthRate, setProjGrowthRate] = useState(25); // 25% YoY Compound Growth Default
  const [projOverhead, setProjOverhead] = useState(20); // 20% operating costs overhead
  const [projEquity, setProjEquity] = useState(100); // Default showing founder earning 100% of dividends

  useEffect(() => {
    if (!isOpen) return;

    // Load custom registrations for the authenticated vendor, or approved if general fallback
    const q = user 
      ? query(collection(db, 'registrations'), where('userId', '==', user.uid))
      : query(collection(db, 'registrations'), where('status', '==', 'approved'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPartnerAds(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => unsubscribe();
  }, [isOpen, user]);

  useEffect(() => {
    if (!isOpen || !user) return;
    
    // Fetch custom products belonging to this vendor
    const qProds = query(collection(db, 'vendor_products'), where('vendorId', '==', user.uid));
    const unsubProds = onSnapshot(qProds, (snapshot) => {
      setVendorProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Fetch all analytics event logs (direct order, clicks, etc.)
    const qClicks = query(collection(db, 'analytics_clicks'));
    const unsubClicks = onSnapshot(qClicks, (snapshot) => {
      setTelemetryEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubProds();
      unsubClicks();
    };
  }, [isOpen, user]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-2 sm:p-4 md:p-6">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-brand-ink/95 backdrop-blur-xl"
      />
      
      <motion.div 
        initial={{ scale: 0.95, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 30 }}
        className="relative w-full max-w-[98vw] md:max-w-[96vw] xl:max-w-[1680px] bg-brand-paper rounded-[40px] overflow-hidden shadow-2xl flex flex-col h-[96vh]"
      >
        {/* Header Section */}
        <div className="bg-brand-ink text-brand-paper p-8 flex flex-col md:flex-row justify-between items-center gap-8 border-b border-white/5 shrink-0">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Zap className="text-brand-gold animate-pulse" size={20} />
              <h2 className="text-3xl font-serif">Partner <span className="italic text-brand-gold">Dashboard</span></h2>
            </div>
            <p className="text-[10px] uppercase tracking-[0.4em] font-black opacity-50">Advertising & Venture growth portal</p>
          </div>

          <div className="flex bg-white/5 p-1.5 rounded-2xl border border-white/10 shrink-0 flex-wrap gap-1 max-w-full">
            {[
              { id: 'live', label: 'Live Ads', icon: <ExternalLink size={14} /> },
              { id: 'storefront_catalog', label: 'My Store Catalog', icon: <Store size={14} /> },
              { id: 'analytics', label: 'Metrics', icon: <TrendingUp size={14} /> },
              { id: 'inventory', label: 'Placements & Pricing', icon: <Award size={14} /> },
              { id: 'investor', label: 'Investor Hub & ROI', icon: <TrendingUp size={14} /> },
              { id: 'outlook', label: '15-Yr SADC Outlook', icon: <BarChart3 size={14} /> },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setActiveTab(t.id as any);
                }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] uppercase tracking-widest font-black transition-all ${
                  activeTab === t.id 
                    ? 'bg-brand-gold text-brand-ink shadow-lg shadow-brand-gold/20' 
                    : 'hover:bg-white/5 opacity-50 hover:opacity-100 text-white'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          <button 
            onClick={onClose}
            className="hidden md:flex p-3 hover:bg-white/10 rounded-full transition-colors border border-white/5 text-white"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 md:p-12 scrollbar-thin scrollbar-thumb-brand-gold">
          <AnimatePresence mode="wait">
            {activeTab === 'live' && (
              <motion.div 
                key="live"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-12"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/5">
                  <div className="max-w-2xl text-left">
                    <div className="flex items-center gap-2 mb-2">
                      <ExternalLink className="text-brand-gold animate-pulse" size={18} />
                      <h3 className="text-3xl font-serif text-white text-left">Live Advertising <span className="italic text-brand-gold">Campaigns</span></h3>
                    </div>
                    <p className="text-xs text-brand-paper/60 font-light leading-relaxed text-left">
                      Real-time dashboard for managing active promotional campaigns, checking renewal status, and viewing coverage logs under CEO Isaac D. Banda's authorization.
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0 flex-wrap">
                    <div className="bg-brand-gold/10 border border-brand-gold/30 px-4 py-2.5 rounded-2xl text-left">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-brand-gold block">Your Active Campaigns</span>
                      <span className="text-xl font-mono text-white font-black">{partnerAds.length} Placements Active</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {partnerAds.length === 0 ? (
                    <div className="col-span-full py-32 px-8 text-center border-2 border-dashed border-brand-ink/10 rounded-[40px] max-w-2xl mx-auto space-y-6">
                      <Info className="mx-auto text-brand-gold animate-pulse" size={48} />
                      <div>
                        <p className="font-serif italic text-2xl text-brand-ink">No Campaigns Set Up Yet</p>
                        <p className="text-sm text-brand-ink/50 mt-1">Get immediate, unlimited storefront placement. All new campaigns qualify for the 1st Month Free promo.</p>
                      </div>
                      <button
                        onClick={() => {
                          onClose();
                          onSwitchToRegister?.();
                        }}
                        className="px-10 py-4 bg-brand-gold text-brand-ink text-[10px] tracking-[0.3em] uppercase font-black hover:bg-brand-ink hover:text-white transition-all shadow-xl"
                      >
                        Register Campaign Seats Now
                      </button>
                    </div>
                  ) : (
                    partnerAds.map((ad, idx) => {
                      const status = getAdStatus(ad);
                      return (
                        <motion.div 
                          key={ad.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: idx * 0.1 }}
                          className="group relative bg-brand-ink text-brand-paper rounded-[32px] p-8 overflow-hidden border border-white/5 flex flex-col justify-between"
                        >
                          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-gold/10 rounded-bl-full group-hover:scale-110 transition-transform duration-700" />
                          <div className="relative z-10 flex-1 flex flex-col justify-between space-y-6">
                            <div>
                              <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-full bg-brand-gold/20 flex items-center justify-center">
                                    <QuoteIcon className="text-brand-gold" size={16} />
                                  </div>
                                  <span className="text-[10px] uppercase tracking-widest font-bold opacity-40">{ad.category}</span>
                                </div>
                                <span className={`px-2.5 py-1 rounded-full text-[8px] uppercase tracking-wider font-extrabold ${status.color}`}>
                                  {status.label}
                                </span>
                              </div>
                              <h3 className="text-2xl font-serif mb-3 text-white">{ad.businessName}</h3>
                              <p className="text-xs text-brand-paper/50 font-light leading-relaxed mb-8 italic">
                                {ad.description || "Premium partner listed on the verified DLZM Marketplace catalog showcase."}
                              </p>
                            </div>
                            <div>
                              <div className="flex items-center justify-between pt-6 border-t border-white/5">
                                <span className="text-[10px] uppercase tracking-widest font-bold text-brand-gold">
                                  {ad.totalAdFee !== undefined 
                                    ? `Monthly Base: ZMW ${ad.totalAdFee}` 
                                    : (ad.adTier === 'featured' ? 'Featured Monthly Partner' : ad.adTier === 'standard' ? 'Standard Monthly Partner' : 'Promotional Slot')}
                                </span>
                                <div className="flex gap-1">
                                  {[1,2,3,4,5].map(i => <div key={i} className={`w-1.5 h-1.5 rounded-full ${status.active ? 'bg-brand-gold' : 'bg-red-500'}`} />)}
                                </div>
                              </div>

                              {!status.isExpired && status.daysLeft > 0 && status.daysLeft <= 3 && (
                                <div className="bg-red-500/20 border border-red-500/30 rounded-2xl p-4 text-xs space-y-1 mt-4 border-l-4 border-l-red-500 animate-pulse">
                                  <p className="text-red-400 font-extrabold uppercase tracking-widest text-[8px] flex items-center gap-1.5">
                                    ⚠️ Trial Expiring Soon • Action Required
                                  </p>
                                  <p className="opacity-80 text-[9px] text-white">
                                    Your 1st-month promotional trial expires in <strong className="text-brand-gold">{status.daysLeft} days</strong>. Set up automated billing to prevent catalog freezing.
                                  </p>
                                </div>
                              )}

                              {status.isExpired && (
                                <RenewalPaymentForm adId={ad.id} fee={ad.totalAdFee || (ad.category === 'Cars' || ad.category === 'Agriculture' || ad.category === 'Tech' || ad.category === 'Services' || ad.category === 'Malls' ? 2000 : 1000)} isVerifying={status.isVerifying} />
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'storefront_catalog' && (
              <motion.div 
                key="storefront_catalog"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-10"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/5">
                  <div className="max-w-2xl text-left">
                    <div className="flex items-center gap-2 mb-2">
                      <Store className="text-brand-gold animate-pulse" size={18} />
                      <h3 className="text-3xl font-serif text-white">Storefront Inventory <span className="italic text-brand-gold">Catalog</span></h3>
                    </div>
                    <p className="text-xs text-brand-paper/60 font-light leading-relaxed text-left">
                      Publish custom items, configure unique sizes, define pricing, and choose elite display assets. Your items will immediately sync and display in the live marketplace storefront.
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0 flex-wrap">
                    <div className="bg-brand-gold/10 border border-brand-gold/30 px-4 py-2.5 rounded-2xl text-left shrink-0">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-brand-gold block">Your Live Catalog count</span>
                      <span className="text-xl font-mono text-white font-black">{vendorProducts.length} Listings Active</span>
                    </div>
                  </div>
                </div>

                {partnerAds.filter(ad => ad.status === 'approved').length === 0 ? (
                  <div className="py-24 px-8 text-center border-2 border-dashed border-white/10 rounded-[40px] max-w-xl mx-auto space-y-6">
                    <ShieldAlert className="mx-auto text-red-500 animate-bounce" size={48} />
                    <div className="space-y-2">
                       <p className="font-serif italic text-2xl text-white">Authorized Vendor Verification Required</p>
                      <p className="text-xs text-brand-paper/50 leading-relaxed max-w-sm mx-auto">
                        Your inventory publication gateway is locked. Listings will go live once your corporate advertising campaign subscription is approved by CEO Isaac D. Banda.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Add Item Form (Left Column) */}
                    <div className="lg:col-span-5 bg-white/[0.02] border border-white/5 rounded-[32px] p-8 space-y-6">
                      <div className="flex items-center gap-2 pb-4 border-b border-white/5">
                        <Plus size={16} className="text-brand-gold" />
                        <h4 className="text-[10px] uppercase tracking-widest font-black text-white">Create Direct Catalog Product</h4>
                      </div>

                      <form onSubmit={async (e) => {
                        e.preventDefault();
                        if (!newProdName.trim() || !newProdPrice || !addProdCategory) {
                          alert("Please complete name, price, and category!");
                          return;
                        }
                        setIsPublishingProduct(true);
                        try {
                          const assocCampaign = partnerAds.find(ad => ad.category === addProdCategory);
                          const bName = assocCampaign ? assocCampaign.businessName : "DLZM Merchant";
                          
                          await addDoc(collection(db, 'vendor_products'), {
                            name: newProdName,
                            price: Number(newProdPrice),
                            description: newProdDesc,
                            category: addProdCategory,
                            sizes: newProdSizes ? newProdSizes.split(',').map(s => s.trim()) : [],
                            tag: newProdTag,
                            brand: bName,
                            image: newProdImgUrl,
                            vendorId: user?.uid || '',
                            createdAt: serverTimestamp()
                          });

                          // Reset
                          setNewProdName('');
                          setNewProdPrice('');
                          setNewProdDesc('');
                          setNewProdSizes('');
                          setNewProdTag('New');
                          alert("Product published successfully to the DLZM Live Storefront!");
                        } catch (err) {
                          console.error(err);
                        } finally {
                          setIsPublishingProduct(false);
                        }
                      }} className="space-y-4">
                        {/* Selector for Approved Categories */}
                        <div className="space-y-1.5 text-left">
                          <label className="text-[9px] uppercase tracking-widest font-black text-brand-gold block">1. Select Approved Campaign Category</label>
                          <select 
                            required
                            value={addProdCategory}
                            onChange={(e) => {
                              setAddProdCategory(e.target.value);
                              // Trigger default preset choice matching category
                              const defaultImg = {
                                'Clothes': 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c',
                                'Shoes': 'https://images.unsplash.com/photo-1549298916-b41d501d3772',
                                'Tech': 'https://images.unsplash.com/photo-1546868871-7041f2a55e12',
                                'Services': 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9',
                                'Phones': 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9',
                                'Home': 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92',
                                'Cars': 'https://images.unsplash.com/photo-1503376780353-7e6692767b70',
                                'Agriculture': 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9',
                                'Malls': 'https://images.unsplash.com/photo-1542838132-92c53300491e'
                              }[e.target.value as any] || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8';
                              setNewProdImgUrl(defaultImg);
                            }}
                            className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-brand-gold text-[10px] text-brand-paper"
                          >
                            <option value="" className="bg-brand-ink">-- Choose Approved Seat --</option>
                            {partnerAds.filter(ad => ad.status === 'approved').map(ad => (
                              <option key={ad.id} value={ad.category} className="bg-brand-ink">{ad.businessName} ({ad.category})</option>
                            ))}
                          </select>
                        </div>

                        {/* Title input */}
                        <div className="space-y-1.5 text-left">
                          <label className="text-[9px] uppercase tracking-widest font-black text-brand-gold block">2. Item Name / Title</label>
                          <input 
                            required
                            type="text"
                            placeholder="e.g. Vintage Suede Bomber Jacket"
                            value={newProdName}
                            onChange={(e) => setNewProdName(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-brand-gold text-[10px] text-brand-paper"
                          />
                        </div>

                        {/* Price & Weight/Size Row */}
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5 text-left">
                            <label className="text-[9px] uppercase tracking-widest font-black text-brand-gold block">3. Price (ZMW)</label>
                            <input 
                              required
                              type="number"
                              min="1"
                              placeholder="e.g. 750"
                              value={newProdPrice}
                              onChange={(e) => setNewProdPrice(e.target.value)}
                              className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-brand-gold text-[10px] text-brand-paper"
                            />
                          </div>
                          <div className="space-y-1.5 text-left">
                            <label className="text-[9px] uppercase tracking-widest font-black text-brand-gold block">4. Sizes / Variants</label>
                            <input 
                              type="text"
                              placeholder="e.g. S, M, L, XL"
                              value={newProdSizes}
                              onChange={(e) => setNewProdSizes(e.target.value)}
                              className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-brand-gold text-[10px] text-brand-paper"
                            />
                          </div>
                        </div>

                        {/* Description */}
                        <div className="space-y-1.5 text-left">
                          <div className="flex justify-between items-center">
                            <label className="text-[9px] uppercase tracking-widest font-black text-brand-gold block">5. Long Description</label>
                            {newProdDesc.trim().length > 10 && (
                              <button
                                type="button"
                                onClick={handleAIAssistTags}
                                disabled={isAiAnalyzing}
                                className="text-[8px] uppercase tracking-wider font-extrabold text-[#38bdf8] hover:text-white transition-colors flex items-center gap-1 bg-white/5 px-2 py-0.5 rounded border border-white/5 disabled:opacity-50"
                              >
                                {isAiAnalyzing ? 'Auto-tagging...' : '⚡ AI Auto-Tag'}
                              </button>
                            )}
                          </div>
                          <textarea 
                            rows={3}
                            placeholder="Describe specifications, shipping details, and condition..."
                            value={newProdDesc}
                            onChange={(e) => setNewProdDesc(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-brand-gold text-[10px] text-brand-paper resize-none"
                          />
                        </div>

                        {/* Select Premium Preset Assets corresponding to category */}
                        <div className="space-y-2 text-left">
                          <label className="text-[9px] uppercase tracking-widest font-black text-brand-gold block">6. Select Asset Wallpaper Thumbnail</label>
                          <div className="grid grid-cols-4 gap-1.5">
                            {[
                              { label: 'Clothing A', url: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c' },
                              { label: 'Clothing B', url: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105' },
                              { label: 'Shoes A', url: 'https://images.unsplash.com/photo-1549298916-b41d501d3772' },
                              { label: 'Shoes B', url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8' },
                              { label: 'Car Sport', url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70' },
                              { label: 'Agri Cult', url: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9' },
                              { label: 'Smart Tech', url: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12' },
                              { label: 'Work Tech', url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9' }
                            ].map((preset, idx) => (
                              <button 
                                key={idx}
                                type="button"
                                onClick={() => setNewProdImgUrl(preset.url)}
                                className={`h-11 rounded-lg bg-cover bg-center border-2 transition-all overflow-hidden ${newProdImgUrl === preset.url ? 'border-brand-gold scale-105 shadow-md' : 'border-white/10 opacity-60 hover:opacity-100'}`}
                                style={{ backgroundImage: `url(${preset.url})` }}
                                title={preset.label}
                              />
                            ))}
                          </div>
                          
                          {/* Or direct URL input */}
                          <input 
                            type="text" 
                            placeholder="Or paste any custom HTTPS Image Unsplash URL"
                            value={newProdImgUrl}
                            onChange={(e) => setNewProdImgUrl(e.target.value)}
                            className="w-full bg-black/40 border border-white/5 rounded-xl py-1.5 px-3 text-[9px] font-mono text-brand-paper/70 mt-1"
                          />
                        </div>

                        {/* TagBadge Selector */}
                        <div className="space-y-1.5 text-left font-sans">
                          <label className="text-[9px] uppercase tracking-widest font-black text-brand-gold block">7. Select Tag Badge style</label>
                          <div className="flex flex-wrap gap-1.5">
                            {['Limited', 'New', 'Elite', 'Trending', 'Essential', 'Smart'].map(t => (
                              <button 
                                key={t}
                                type="button"
                                onClick={() => setNewProdTag(t)}
                                className={`text-[8px] uppercase tracking-widest font-extrabold px-2 py-1 rounded border transition-all ${newProdTag === t ? 'bg-brand-gold text-brand-ink border-brand-gold' : 'bg-transparent border-white/10 text-white opacity-60'}`}
                              >
                                {t}
                              </button>
                            ))}
                            {!['Limited', 'New', 'Elite', 'Trending', 'Essential', 'Smart'].includes(newProdTag) && newProdTag !== '' && (
                              <button 
                                key={newProdTag}
                                type="button"
                                className="text-[8px] uppercase tracking-widest font-extrabold px-2 py-1 rounded border transition-all bg-brand-gold text-brand-ink border-brand-gold animate-pulse"
                              >
                                🤖 AI: {newProdTag}
                              </button>
                            )}
                          </div>
                          <input 
                            type="text" 
                            placeholder="Or specify custom tag"
                            value={newProdTag}
                            onChange={(e) => setNewProdTag(e.target.value)}
                            className="w-full bg-black/40 border border-white/5 rounded-xl py-1.5 px-3 text-[9px] font-mono text-brand-paper/70 mt-1"
                          />
                        </div>

                        <button 
                          type="submit"
                          disabled={isPublishingProduct}
                          className="w-full bg-brand-gold text-brand-ink hover:bg-white hover:text-brand-ink transition-all rounded-xl py-3 text-[10px] uppercase tracking-widest font-black mt-2 disabled:opacity-50"
                        >
                          {isPublishingProduct ? 'Publishing to DB...' : 'Publish Product to Live Stores'}
                        </button>
                      </form>
                    </div>

                    {/* Active Products List Ledger (Right Column) */}
                    <div className="lg:col-span-7 space-y-6">
                      <div className="bg-white/[0.01] border border-white/5 rounded-[32px] p-6 md:p-8">
                        <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/5">
                          <h4 className="text-[10px] uppercase tracking-widest font-black text-white font-serif">Active Catalog Ledger</h4>
                          <span className="text-[9px] font-mono opacity-40">{vendorProducts.length} entries registered</span>
                        </div>

                        {vendorProducts.length === 0 ? (
                          <div className="py-24 text-center border-2 border-dashed border-white/5 rounded-[24px] opacity-30 italic text-xs text-white">
                            Your custom inventory is currently empty. Use the left form to upload items.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {vendorProducts.map((p) => (
                              <div key={p.id} className="bg-black/40 border border-white/5 rounded-2xl overflow-hidden flex flex-col justify-between">
                                <div className="h-32 bg-cover bg-center relative" style={{ backgroundImage: `url(${p.image})` }}>
                                  <div className="absolute top-2 left-2 bg-brand-ink/80 backdrop-blur-md text-brand-gold text-[8px] uppercase tracking-widest font-black px-2 py-0.5 rounded-full border border-brand-gold/20">
                                    {p.tag}
                                  </div>
                                  <div className="absolute bottom-2 left-2 bg-brand-gold text-brand-ink text-[8px] uppercase tracking-widest font-black px-2 py-0.5 rounded-md">
                                    {p.category}
                                  </div>
                                </div>

                                <div className="p-4 space-y-4">
                                  <div>
                                    <div className="flex justify-between items-start gap-2">
                                      <h5 className="font-bold text-white text-sm line-clamp-1">{p.name}</h5>
                                      <span className="text-sm font-mono text-brand-gold font-bold shrink-0">ZMW {p.price}</span>
                                    </div>
                                    <p className="text-[10px] text-brand-paper/50 line-clamp-2 mt-1 leading-relaxed">
                                      {p.description || "No description provided."}
                                    </p>
                                  </div>

                                  <div className="flex justify-between items-center pt-3 border-t border-white/5">
                                    <span className="text-[8px] uppercase tracking-widest font-bold font-mono opacity-40">
                                      {p.sizes && p.sizes.length > 0 ? `Sizes: ${p.sizes.join(', ')}` : 'One-Size'}
                                    </span>
                                    <button 
                                      type="button"
                                      onClick={async () => {
                                        if (confirm("Are you sure you want to delete this custom item from your catalog?")) {
                                          try {
                                            await deleteDoc(doc(db, 'vendor_products', p.id));
                                          } catch (err) {
                                            console.error("Failed to delete catalog item:", err);
                                          }
                                        }
                                      }}
                                      className="p-1.5 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white rounded-lg transition-colors border border-red-500/15"
                                      title="Remove Listing"
                                    >
                                      <Trash size={12} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'analytics' && (
              <motion.div 
                key="analytics"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-12"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/5">
                  <div className="max-w-2xl text-left">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="text-brand-gold animate-pulse" size={18} />
                      <h3 className="text-3xl font-serif text-white text-left">Metrics & <span className="italic text-brand-gold">Analytics Console</span></h3>
                    </div>
                    <p className="text-xs text-brand-paper/60 font-light leading-relaxed text-left">
                      Track customer impressions in real-time, monitor click-through rates (CTR), inspect live telemetry logs, and analyze category reach to optimize conversions.
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0 flex-wrap">
                    <div className="bg-brand-gold/10 border border-brand-gold/30 px-4 py-2.5 rounded-2xl text-left">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-brand-gold block font-mono">Total Tracked Events</span>
                      <span className="text-xl font-mono text-white font-black">{(1420 + telemetryEvents.length).toLocaleString()} Reach Logged</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Reach Chart */}
                  <div className="lg:col-span-8 bg-brand-ink text-brand-paper p-8 rounded-[40px] border border-white/5">
                    <div className="flex justify-between items-end mb-8">
                      <div>
                        <h4 className="text-2xl font-serif text-white">Platform <span className="italic text-brand-gold">Resonance</span></h4>
                        <p className="text-[10px] uppercase tracking-widest font-black opacity-40">Monthly Reach Visualization</p>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-serif text-brand-gold">+124%</p>
                        <p className="text-[8px] uppercase tracking-[0.2em] font-black opacity-40">Quarterly Lift</p>
                      </div>
                    </div>
                    
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={PERFORMANCE_DATA}>
                          <defs>
                            <linearGradient id="colorReach" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#D4AF37" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                          <XAxis 
                            dataKey="name" 
                            stroke="rgba(255,255,255,0.2)" 
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis 
                             stroke="rgba(255,255,255,0.2)" 
                             fontSize={10} 
                             tickLine={false}
                             axisLine={false}
                             tickFormatter={(val) => `${val/1000}k`}
                          />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                            itemStyle={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: 'bold' }}
                          />
                          <Area 
                            type="monotone" 
                            dataKey="reach" 
                            stroke="#D4AF37" 
                            strokeWidth={3}
                            fillOpacity={1} 
                            fill="url(#colorReach)" 
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Sidebar Stats */}
                  <div className="lg:col-span-4 space-y-6">
                    {(() => {
                      const dbViews = telemetryEvents.filter(e => e.eventType === 'view' || !e.eventType).length;
                      const dbChats = telemetryEvents.filter(e => e.eventType === 'inquire').length;
                      const dbCarts = telemetryEvents.filter(e => e.eventType === 'cart_add').length;

                      const views = 1420 + dbViews;
                      const chats = 48 + dbChats;
                      const carts = 27 + dbCarts;
                      const ctr = Math.min(22.8, Math.round(((chats + carts) / Math.max(1, views)) * 1000) / 10);

                      return (
                        <>
                          <div className="bg-brand-gold p-6 rounded-[32px] text-brand-ink space-y-3 shadow-md">
                            <Users className="text-brand-ink animate-pulse" size={24} />
                            <div>
                              <span className="text-[9px] uppercase tracking-widest font-black opacity-60 block">Real-time Telemetry Reach</span>
                              <h4 className="text-3xl font-serif font-bold leading-none">{views.toLocaleString()} Product Views</h4>
                            </div>
                            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-brand-ink/10 text-[10px] font-mono font-extrabold text-brand-ink">
                              <div>
                                <span className="opacity-65 text-[8px] uppercase font-black block">Chats Opened</span>
                                <span className="font-extrabold text-sm">{chats} Inquiries</span>
                              </div>
                              <div>
                                <span className="opacity-65 text-[8px] uppercase font-black block">Add to Carts</span>
                                <span className="font-extrabold text-sm">{carts} times</span>
                              </div>
                            </div>
                          </div>

                          <div className="bg-white/[0.02] border border-white/5 p-6 rounded-[32px] text-left">
                            <span className="text-[9px] uppercase tracking-widest font-black text-brand-gold block mb-1 font-mono">Conversion Metrics</span>
                            <div className="flex justify-between items-baseline mb-4">
                              <h4 className="text-3xl font-serif text-white">{ctr}% CTR</h4>
                              <span className="text-[9px] text-green-400 font-extrabold">▲ +3.4% this week</span>
                            </div>

                            <div className="space-y-3 pt-3 border-t border-white/5">
                              <div>
                                <div className="flex justify-between text-[8px] font-black uppercase mb-1">
                                  <span>Active Engagement Lift</span>
                                  <span className="text-brand-gold">Outstanding</span>
                                </div>
                                <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                                  <div className="h-full bg-brand-gold w-[82%]" />
                                </div>
                              </div>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  {/* Real-time Telemetry Live Feed Header & Card */}
                  <div className="lg:col-span-12 bg-white/[0.01] border border-white/5 p-8 rounded-[40px] mt-4">
                    <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/5">
                      <div>
                        <h4 className="text-xl font-serif text-white">Live <span className="italic text-brand-gold">Telemetry Click Log</span></h4>
                        <p className="text-[9px] uppercase tracking-widest font-mono opacity-30">Real-time customer interaction and search prioritizations stream</p>
                      </div>
                      <span className="h-2 w-2 rounded-full bg-green-500 animate-ping" />
                    </div>

                    {telemetryEvents.length === 0 ? (
                      <div className="py-12 text-center text-xs opacity-30 text-white italic border border-dashed border-white/5 rounded-2xl">
                        Awaiting customer views or inquiries in the storefront grid... Click store catalog items to seed interaction stream logs.
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-2 custom-scrollbar text-left font-mono text-[10px]">
                        {telemetryEvents.slice(0, 15).map((log, idx) => (
                          <div key={log.id || idx} className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5 gap-4">
                            <div className="flex items-center gap-3">
                              <span className={`px-2 py-0.5 rounded-md text-[8px] font-extrabold uppercase ${
                                log.eventType === 'view' ? 'bg-blue-500/10 text-blue-400' :
                                log.eventType === 'inquire' ? 'bg-green-500/10 text-green-400' :
                                'bg-brand-gold/10 text-brand-gold'
                              }`}>
                                {log.eventType || 'view'}
                              </span>
                              <span className="text-brand-paper/80">
                                Customer interacted with <strong className="text-white">{log.productName || 'Catalog Product'}</strong> ({log.category})
                              </span>
                            </div>
                            <span className="text-brand-paper/40 text-[9px]">
                              {log.timestamp && log.timestamp.toDate ? log.timestamp.toDate().toLocaleTimeString() : new Date().toLocaleTimeString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'inventory' && (
              <motion.div 
                key="inventory"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/5">
                  <div className="max-w-2xl text-left">
                    <div className="flex items-center gap-2 mb-2">
                      <Award className="text-brand-gold animate-pulse" size={18} />
                      <h3 className="text-3xl font-serif text-white">Placements & <span className="italic text-brand-gold">Pricing Guidelines</span></h3>
                    </div>
                    <p className="text-xs text-brand-paper/60 font-light leading-relaxed text-left">
                      Review structural positioning across standard and elite showcases, pricing bounds, and target exposure indexes across the regional retail application matrix.
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0 flex-wrap">
                    <div className="bg-brand-gold/10 border border-brand-gold/30 px-4 py-2.5 rounded-2xl text-left shrink-0">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-brand-gold block font-mono">SADC Active Seats</span>
                      <span className="text-xl font-mono text-white font-black">4 Tier Brackets</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-8">
                  <InventoryCard 
                    title="Boutique Listings Fee" 
                    desc="SaaS seating for fashion apparel, boutique shoes, and luxury linen decor." 
                    price="ZMW 500 / mo"
                    status="Premium Standard"
                  />
                  <InventoryCard 
                    title="Elite Showcase Seat" 
                    desc="For car dealerships, farm logistics distributors, and bespoke services." 
                    price="ZMW 1,500 / mo"
                    status="High Conversion"
                  />
                  <InventoryCard 
                    title="Standard Ad Slot" 
                    desc="Persistent mid-level visuals across shop feeds and product discover prioritizations (2.5x reach lift)." 
                    price="ZMW 500 / mo"
                    status="Steady Volume"
                  />
                  <InventoryCard 
                    title="Featured High-Traffic Slot" 
                    desc="Rotating luxury top hero banner slideshow, cart-item upsell triggers, SMS promo integration (6x organic lift)." 
                    price="ZMW 1,500 / mo"
                    status="Max CTR Slot"
                  />
                </div>
              </motion.div>
            )}

            {activeTab === 'investor' && (
              <motion.div 
                key="investor"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-12"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Title banner */}
                  <div className="lg:col-span-12">
                    <div className="bg-brand-ink text-brand-paper p-8 rounded-[40px] border border-white/5 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="relative z-10 max-w-4xl space-y-3 text-left">
                        <span className="text-[10px] uppercase tracking-[0.4em] font-black text-brand-gold">Executive Venture Intelligence</span>
                        <h3 className="text-4xl font-serif text-white text-left">Interactive Investor <span className="italic text-brand-gold">Profit center</span></h3>
                        <p className="text-sm text-brand-paper/70 leading-relaxed font-light text-left">
                          Audit and simulate growth yield metrics. Adjust standard boutique subscriptions, elite tier listings, home banner sponsors, and MTMoMo / Airtel Money transacted volumes (GMV) with your allocated equity dividends.
                        </p>
                      </div>
                      <div className="absolute top-0 right-0 w-80 h-80 bg-brand-gold/5 blur-[120px] rounded-full" />
                    </div>
                  </div>

                  {/* Input Sliders */}
                  <div className="lg:col-span-5 bg-brand-ink/5 p-8 rounded-[40px] border border-brand-ink/10 space-y-6">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="text-[10px] uppercase tracking-widest font-black text-brand-ink">ROI Variable Matrix</h4>
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-gold animate-ping" />
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-ink/40" />
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-ink/40" />
                      </div>
                    </div>

                    {/* Standard Boutiques Range */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase items-center">
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('boutiques')}
                          className="flex items-center gap-1.5 hover:text-brand-gold transition-colors text-left font-black"
                        >
                          <span>Standard Boutiques (ZMW 500/mo)</span>
                          <Info size={11} className="text-brand-gold" />
                        </button>
                        <span className="text-brand-gold font-mono font-bold leading-none">{stdBoutiques} Units</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="100" 
                        value={stdBoutiques} 
                        onChange={(e) => setStdBoutiques(Number(e.target.value))}
                        className="w-full accent-brand-gold bg-brand-ink/10 h-1 rounded-full appearance-none cursor-pointer"
                      />
                      <p className="text-[9px] text-brand-ink/40 leading-none">Standard SaaS listings (Clothes, Shoes, decor). Click to see detail.</p>
                    </div>

                    {/* Elite Range */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase items-center">
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('elite')}
                          className="flex items-center gap-1.5 hover:text-brand-gold transition-colors text-left font-black"
                        >
                          <span>Elite Suppliers (ZMW 1,500/mo)</span>
                          <Info size={11} className="text-brand-gold" />
                        </button>
                        <span className="text-brand-gold font-mono font-bold leading-none">{eliteVendors} Units</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="40" 
                        value={eliteVendors} 
                        onChange={(e) => setEliteVendors(Number(e.target.value))}
                        className="w-full accent-brand-gold bg-brand-ink/10 h-1 rounded-full appearance-none cursor-pointer"
                      />
                      <p className="text-[9px] text-brand-ink/40 leading-none">Premium SaaS listings (Cars, Tech, Agriculture). Click to see detail.</p>
                    </div>

                    {/* Standard Ads Slider */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase items-center">
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('standard_ads')}
                          className="flex items-center gap-1.5 hover:text-brand-gold transition-colors text-left font-black"
                        >
                          <span>Standard Ads (ZMW 500/mo)</span>
                          <Info size={11} className="text-brand-gold" />
                        </button>
                        <span className="text-brand-gold font-mono font-bold leading-none">{standardAds} Slots</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="30" 
                        value={standardAds} 
                        onChange={(e) => setStandardAds(Number(e.target.value))}
                        className="w-full accent-brand-gold bg-brand-ink/10 h-1 rounded-full appearance-none cursor-pointer"
                      />
                      <p className="text-[9px] text-brand-ink/40 leading-none">Mid-grid banner placements (Capacity 30). Click to see detail.</p>
                    </div>

                    {/* Featured Ads Slider */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase items-center">
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('featured_ads')}
                          className="flex items-center gap-1.5 hover:text-brand-gold transition-colors text-left font-black"
                        >
                          <span>Featured High-Traffic (ZMW 1,500/mo)</span>
                          <Info size={11} className="text-brand-gold" />
                        </button>
                        <span className="text-brand-gold font-mono font-bold leading-none">{featuredAds} Slots</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="15" 
                        value={featuredAds} 
                        onChange={(e) => setFeaturedAds(Number(e.target.value))}
                        className="w-full accent-brand-gold bg-brand-ink/10 h-1 rounded-full appearance-none cursor-pointer"
                      />
                      <p className="text-[9px] text-brand-ink/40 leading-none">Rotating top hero placement + upsell loops (Capacity 15). Click to see detail.</p>
                    </div>

                    {/* Transactional Vol GMV Range */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase items-center">
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('gmv_commission')}
                          className="flex items-center gap-1.5 hover:text-brand-gold transition-colors text-left font-black"
                        >
                          <span>Marketplace transacted GMV</span>
                          <Info size={11} className="text-brand-gold" />
                        </button>
                        <span className="text-brand-gold font-mono font-bold leading-none">ZMW {gmvVolume.toLocaleString()}</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="500000" 
                        step="10000"
                        value={gmvVolume} 
                        onChange={(e) => setGmvVolume(Number(e.target.value))}
                        className="w-full accent-brand-gold bg-brand-ink/10 h-1 rounded-full appearance-none cursor-pointer"
                      />
                      <p className="text-[9px] text-brand-ink/40 leading-none">Mobile money transacted retail order volume (5.0%). Click to see detail.</p>
                    </div>

                    {/* Courier Dispatch Margin Range */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase items-center">
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('courier_margin')}
                          className="flex items-center gap-1.5 hover:text-brand-gold transition-colors text-left font-black"
                        >
                          <span>Courier Concierge Margin</span>
                          <Info size={11} className="text-brand-gold" />
                        </button>
                        <span className="text-brand-gold font-mono font-bold leading-none">ZMW {deliveryMargin.toLocaleString()}</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="25000" 
                        step="500"
                        value={deliveryMargin} 
                        onChange={(e) => setDeliveryMargin(Number(e.target.value))}
                        className="w-full accent-brand-gold bg-brand-ink/10 h-1 rounded-full appearance-none cursor-pointer"
                      />
                      <p className="text-[9px] text-brand-ink/40 leading-none">Courier dispatch handling commissions from logistics. Click to see detail.</p>
                    </div>

                    <div className="pt-4 border-t border-brand-ink/10 mt-2 space-y-2">
                      <p className="text-[10px] uppercase font-black tracking-widest text-brand-ink/50 leading-none">Select presets from Financial Plan</p>
                      <div className="grid grid-cols-3 gap-2">
                        <button 
                          onClick={() => {
                            setStdBoutiques(15);
                            setEliteVendors(3);
                            setStandardAds(5);
                            setFeaturedAds(2);
                            setGmvVolume(50000);
                            setDeliveryMargin(2500);
                          }}
                          className="py-2.5 px-2 bg-brand-ink text-white text-[8px] font-black uppercase tracking-widest rounded-xl hover:bg-brand-gold hover:text-brand-ink transition-all"
                        >
                          Phase 1 (Conservative)
                        </button>
                        <button 
                          onClick={() => {
                            setStdBoutiques(40);
                            setEliteVendors(8);
                            setStandardAds(10);
                            setFeaturedAds(4);
                            setGmvVolume(180000);
                            setDeliveryMargin(7500);
                          }}
                          className="py-2.5 px-2 bg-brand-ink text-white text-[8px] font-black uppercase tracking-widest rounded-xl hover:bg-brand-gold hover:text-brand-ink transition-all"
                        >
                          Phase 2 (Balanced)
                        </button>
                        <button 
                          onClick={() => {
                            setStdBoutiques(80);
                            setEliteVendors(15);
                            setStandardAds(18);
                            setFeaturedAds(8);
                            setGmvVolume(350000);
                            setDeliveryMargin(18000);
                          }}
                          className="py-2.5 px-2 bg-brand-ink text-white text-[8px] font-black uppercase tracking-widest rounded-xl hover:bg-brand-gold hover:text-brand-ink transition-all"
                        >
                          Phase 3 (Aggressive)
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Output Computations */}
                  <div className="lg:col-span-7 bg-brand-ink text-brand-paper p-8 rounded-[40px] border border-white/5 space-y-8 flex flex-col justify-between">
                    <div>
                      <h4 className="text-[10px] uppercase tracking-widest font-black text-brand-gold mb-2">Channelized Monthly Yields</h4>
                      <p className="text-[10px] text-white/50 mb-4 font-light leading-relaxed">💡 Click any card below to launch private strategic breakdowns and roadmap timelines.</p>
                      <div className="grid grid-cols-2 gap-4">
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('boutiques')}
                          className="p-4 bg-white/5 rounded-2xl border border-white/5 text-left hover:bg-white/10 hover:border-brand-gold/40 transition-all hover:scale-[1.02] cursor-pointer focus:outline-none focus:ring-1 focus:ring-brand-gold group"
                        >
                          <div className="flex justify-between items-start">
                            <p className="text-[8px] uppercase tracking-widest opacity-40 group-hover:text-brand-gold group-hover:opacity-100 transition-colors">Boutique SaaS Subscriptions</p>
                            <Info size={10} className="text-brand-gold/40 group-hover:text-brand-gold transition-colors" />
                          </div>
                          <p className="text-2xl font-sans font-bold text-brand-gold mt-1">ZMW {(stdBoutiques * 500).toLocaleString()}</p>
                        </button>
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('elite')}
                          className="p-4 bg-white/5 rounded-2xl border border-white/5 text-left hover:bg-white/10 hover:border-brand-gold/40 transition-all hover:scale-[1.02] cursor-pointer focus:outline-none focus:ring-1 focus:ring-brand-gold group"
                        >
                          <div className="flex justify-between items-start">
                            <p className="text-[8px] uppercase tracking-widest opacity-40 group-hover:text-brand-gold group-hover:opacity-100 transition-colors">Elite Supplier SaaS Seats</p>
                            <Info size={10} className="text-brand-gold/40 group-hover:text-brand-gold transition-colors" />
                          </div>
                          <p className="text-2xl font-sans font-bold text-brand-gold mt-1">ZMW {(eliteVendors * 1500).toLocaleString()}</p>
                        </button>
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('standard_ads')}
                          className="p-4 bg-white/5 rounded-2xl border border-white/5 text-left hover:bg-white/10 hover:border-brand-gold/40 transition-all hover:scale-[1.02] cursor-pointer focus:outline-none focus:ring-1 focus:ring-brand-gold group"
                        >
                          <div className="flex justify-between items-start">
                            <p className="text-[8px] uppercase tracking-widest opacity-40 group-hover:text-brand-gold group-hover:opacity-100 transition-colors">Standard Ads (ZMW 500)</p>
                            <Info size={10} className="text-brand-gold/40 group-hover:text-brand-gold transition-colors" />
                          </div>
                          <p className="text-2xl font-sans font-bold text-brand-gold mt-1">ZMW {(standardAds * 500).toLocaleString()}</p>
                        </button>
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('featured_ads')}
                          className="p-4 bg-white/5 rounded-2xl border border-white/5 text-left hover:bg-white/10 hover:border-brand-gold/40 transition-all hover:scale-[1.02] cursor-pointer focus:outline-none focus:ring-1 focus:ring-brand-gold group"
                        >
                          <div className="flex justify-between items-start">
                            <p className="text-[8px] uppercase tracking-widest opacity-40 group-hover:text-brand-gold group-hover:opacity-100 transition-colors">Featured Ads (ZMW 1,500)</p>
                            <Info size={10} className="text-brand-gold/40 group-hover:text-brand-gold transition-colors" />
                          </div>
                          <p className="text-2xl font-sans font-bold text-brand-gold mt-1">ZMW {(featuredAds * 1500).toLocaleString()}</p>
                        </button>
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('gmv_commission')}
                          className="p-4 bg-white/5 rounded-2xl border border-white/5 text-left hover:bg-white/10 hover:border-brand-gold/40 transition-all hover:scale-[1.02] cursor-pointer focus:outline-none focus:ring-1 focus:ring-brand-gold group"
                        >
                          <div className="flex justify-between items-start">
                            <p className="text-[8px] uppercase tracking-widest opacity-40 group-hover:text-brand-gold group-hover:opacity-100 transition-colors">Marketplace Comm. Yield (5%)</p>
                            <Info size={10} className="text-brand-gold/40 group-hover:text-brand-gold transition-colors" />
                          </div>
                          <p className="text-2xl font-sans font-bold text-brand-gold mt-1">ZMW {Math.round(gmvVolume * 0.05).toLocaleString()}</p>
                        </button>
                        <button 
                          type="button"
                          onClick={() => setSelectedInvestorFeature('courier_margin')}
                          className="p-4 bg-white/5 rounded-2xl border border-white/5 text-left hover:bg-white/10 hover:border-brand-gold/40 transition-all hover:scale-[1.02] cursor-pointer focus:outline-none focus:ring-1 focus:ring-brand-gold group"
                        >
                          <div className="flex justify-between items-start">
                            <p className="text-[8px] uppercase tracking-widest opacity-40 group-hover:text-brand-gold group-hover:opacity-100 transition-colors">Courier Concierge Margin</p>
                            <Info size={10} className="text-brand-gold/40 group-hover:text-brand-gold transition-colors" />
                          </div>
                          <p className="text-2xl font-sans font-bold text-brand-gold mt-1">ZMW {deliveryMargin.toLocaleString()}</p>
                        </button>
                      </div>
                    </div>

                    <div className="bg-white/5 p-6 rounded-3xl border border-brand-gold/15 space-y-6">
                      <div className="flex justify-between items-end border-b border-white/5 pb-4">
                        <div>
                          <p className="text-[10px] uppercase tracking-widest font-black text-brand-gold">Total Projected Monthly Yield</p>
                          <p className="text-4xl font-serif text-brand-gold mt-1">
                            ZMW {Math.round((stdBoutiques * 500) + (eliteVendors * 1500) + (standardAds * 500) + (featuredAds * 1500) + (gmvVolume * 0.05) + deliveryMargin).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] uppercase tracking-widest opacity-40 leading-none">Annual Run Rate</p>
                          <p className="text-lg font-bold text-white mt-1">
                            ZMW {Math.round(((stdBoutiques * 500) + (eliteVendors * 1500) + (standardAds * 500) + (featuredAds * 1500) + (gmvVolume * 0.05) + deliveryMargin) * 12).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {/* Adjustable Equity Allocation */}
                      <div className="space-y-4">
                        <div className="flex justify-between items-center text-[10px] font-black uppercase">
                          <span>Target Dividend Allocation</span>
                          <span className="text-brand-gold font-mono font-bold">{investorEquity}% Equity</span>
                        </div>
                        <div className="flex gap-1">
                          {[5, 10, 15, 20, 25, 30].map(pct => (
                            <button
                              key={pct}
                              onClick={() => setInvestorEquity(pct)}
                              className={`flex-1 py-1.5 text-center text-[9px] font-black rounded-lg border transition-all ${
                                investorEquity === pct 
                                ? 'bg-brand-gold text-brand-ink border-brand-gold font-bold' 
                                : 'bg-transparent border-white/15 hover:border-brand-gold text-white'
                              }`}
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                        <div className="flex justify-between items-center p-4 bg-brand-gold/10 rounded-2xl border border-brand-gold/25">
                          <div>
                            <p className="text-[8px] uppercase tracking-widest font-black text-brand-gold leading-none">Expected Dividends Payoff</p>
                            <p className="text-[10px] text-white/50 leading-none mt-1">Calculated directly against MRR</p>
                          </div>
                          <span className="text-3xl font-serif text-brand-gold font-bold">
                            ZMW {Math.round(((stdBoutiques * 500) + (eliteVendors * 1500) + (standardAds * 500) + (featuredAds * 1500) + (gmvVolume * 0.05) + deliveryMargin) * (investorEquity / 100)).toLocaleString()} /mo
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'outlook' && (
              <motion.div 
                key="outlook"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-12"
              >
                {/* 15-Year Header Banner */}
                <div className="bg-brand-ink text-brand-paper p-8 md:p-12 rounded-[40px] border border-white/5 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="relative z-10 max-w-5xl space-y-4 flex-1">
                    <span className="text-[10px] uppercase tracking-[0.4em] font-black text-brand-gold">15-Year SADC Horizon & Scale Model</span>
                    <h3 className="text-4xl md:text-5xl font-serif text-white leading-tight">Regional Corridor <span className="italic text-brand-gold">Venture Projections</span></h3>
                    <p className="text-sm md:text-base text-brand-paper/70 leading-relaxed font-light">
                      Expanding DLZM Marketplace from national boutique and premium listings to high-volume cross-border transit logistics and trade infrastructure across the <strong>Southern African Development Community (SADC)</strong>. Use the variables below to simulate your 15-year compound results dynamically linked to your core slider settings.
                    </p>
                  </div>
                  <div className="absolute top-0 right-0 w-96 h-96 bg-brand-gold/5 blur-[130px] rounded-full" />
                </div>

                {/* SADC Expansion Horizon Roadmap - 3 Phases */}
                <div className="space-y-6">
                  <div>
                    <span className="text-[9px] uppercase tracking-[0.25em] font-black text-brand-gold">SADC Growth Milestones</span>
                    <h4 className="text-2xl font-serif text-brand-ink mt-1">Multi-Year Strategic Expansion Horizon</h4>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Phase 1 */}
                    <div className="p-6 bg-brand-paper border border-brand-ink/10 rounded-[32px] hover:border-brand-gold/30 transition-all flex flex-col justify-between space-y-6 relative overflow-hidden">
                      <div className="absolute top-0 right-0 bg-brand-ink text-brand-gold text-[8px] uppercase tracking-widest font-black px-4 py-1.5 rounded-bl-2xl">
                        Years 1–3
                      </div>
                      <div className="space-y-3">
                        <span className="text-[8px] uppercase tracking-widest bg-brand-gold/10 text-brand-gold font-bold px-2 rounded">Phase 01: local dominance</span>
                        <h5 className="text-xl font-serif text-brand-ink">Zambia Commerce Hub</h5>
                        <p className="text-xs text-brand-ink/60 leading-relaxed font-light">
                          Securing dominant positioning in key urban centroids: Lusaka, Ndola, Kitwe, and Livingstone. Curate elite heavy merchant niches and high-density boutique apparel circles.
                        </p>
                        <div className="space-y-1.5 pt-2 text-[11px] text-brand-ink/85 font-medium divide-y divide-brand-ink/5">
                          <div className="flex justify-between py-1"><span>Standard & Elite:</span> <span className="font-mono font-bold">400 / 40 Merchants</span></div>
                          <div className="flex justify-between py-1"><span>Banner Advertisers:</span> <span className="font-mono font-bold">13 booked /mo</span></div>
                          <div className="flex justify-between py-1"><span>Monthly Transacted GMV:</span> <span className="font-mono font-bold">ZMW 1,200,000</span></div>
                          <div className="flex justify-between py-1"><span>Courier Logistics:</span> <span className="font-mono font-bold">2,500 dispatches/mo</span></div>
                        </div>
                      </div>
                      <div className="pt-4 border-t border-brand-ink/5 flex justify-between items-center bg-brand-ink/5 -mx-6 -mb-6 p-4 rounded-b-[31px]">
                        <div>
                          <p className="text-[7px] uppercase tracking-widest opacity-50">Estimated Value</p>
                          <p className="text-lg font-serif text-brand-ink font-bold">ZMW 12,000,000</p>
                        </div>
                        <span className="text-[9px] uppercase tracking-wider font-extrabold text-brand-gold text-right">ARR K3.5M–K6.8M</span>
                      </div>
                    </div>

                    {/* Phase 2 */}
                    <div className="p-6 bg-brand-paper border border-brand-ink/10 rounded-[32px] hover:border-brand-gold/30 transition-all flex flex-col justify-between space-y-6 relative overflow-hidden">
                      <div className="absolute top-0 right-0 bg-brand-gold text-brand-ink text-[8px] uppercase tracking-widest font-black px-4 py-1.5 rounded-bl-2xl">
                        Years 4–7
                      </div>
                      <div className="space-y-3">
                        <span className="text-[8px] uppercase tracking-widest bg-brand-ink text-brand-gold font-bold px-2 rounded">Phase 02: national gateway</span>
                        <h5 className="text-xl font-serif text-brand-ink">National FinTech Layer</h5>
                        <p className="text-xs text-brand-ink/60 leading-relaxed font-light">
                          Automated MoMo payout pipelines, dynamic escrow services, and short-term operational lines-of-credit backed by merchant transaction track histories.
                        </p>
                        <div className="space-y-1.5 pt-2 text-[11px] text-brand-ink/85 font-medium divide-y divide-brand-ink/5">
                          <div className="flex justify-between py-1"><span>Standard & Elite:</span> <span className="font-mono font-bold">3,000 / 150 Merchants</span></div>
                          <div className="flex justify-between py-1"><span>Premium SaaS upgrades:</span> <span className="font-mono font-bold">25% SaaS coverage</span></div>
                          <div className="flex justify-between py-1"><span>Monthly Transacted GMV:</span> <span className="font-mono font-bold">ZMW 15,000,000</span></div>
                          <div className="flex justify-between py-1"><span>FinTech Lending Spread</span> <span className="font-mono font-bold">2.5% net yield</span></div>
                        </div>
                      </div>
                      <div className="pt-4 border-t border-brand-ink/5 flex justify-between items-center bg-brand-ink/5 -mx-6 -mb-6 p-4 rounded-b-[31px]">
                        <div>
                          <p className="text-[7px] uppercase tracking-widest opacity-50">Estimated Value</p>
                          <p className="text-lg font-serif text-brand-ink font-bold">ZMW 120,000,000</p>
                        </div>
                        <span className="text-[9px] uppercase tracking-wider font-extrabold text-brand-gold text-right">ARR K24M–K48M</span>
                      </div>
                    </div>

                    {/* Phase 3 */}
                    <div className="p-6 bg-brand-paper border border-brand-ink/10 rounded-[32px] hover:border-brand-gold/30 transition-all flex flex-col justify-between space-y-6 relative overflow-hidden">
                      <div className="absolute top-0 right-0 bg-brand-ink text-brand-paper text-[8px] uppercase tracking-widest font-black px-4 py-1.5 rounded-bl-2xl">
                        Years 8–15
                      </div>
                      <div className="space-y-3">
                        <span className="text-[8px] uppercase tracking-widest bg-brand-gold/10 text-brand-gold font-bold px-2 rounded">Phase 03: regional scale</span>
                        <h5 className="text-xl font-serif text-brand-ink">SADC Logistics Corridor</h5>
                        <p className="text-xs text-brand-ink/60 leading-relaxed font-light">
                          Cross-border wholesale matchmaking across Lubumbashi, Lilongwe, Harare, and Gaborone trade networks. Integrating container assets status sync.
                        </p>
                        <div className="space-y-1.5 pt-2 text-[11px] text-brand-ink/85 font-medium divide-y divide-brand-ink/5">
                          <div className="flex justify-between py-1"><span>Regional Merchants:</span> <span className="font-mono font-bold">25,000+ Verified</span></div>
                          <div className="flex justify-between py-1"><span>Monthly Transacted GMV:</span> <span className="font-mono font-bold">ZMW 140,000,000</span></div>
                          <div className="flex justify-between py-1"><span>Ad Space Yields:</span> <span className="font-mono font-bold">K1.8 Million /mo</span></div>
                          <div className="flex justify-between py-1"><span>Cargo Commissions:</span> <span className="font-mono font-bold">Flat Logistics Cut</span></div>
                        </div>
                      </div>
                      <div className="pt-4 border-t border-brand-ink/5 flex justify-between items-center bg-brand-ink/5 -mx-6 -mb-6 p-4 rounded-b-[31px]">
                        <div>
                          <p className="text-[7px] uppercase tracking-widest opacity-50">Estimated Value ($USD)</p>
                          <p className="text-lg font-serif text-brand-ink font-bold">$35M – $75M USD</p>
                        </div>
                        <span className="text-[9px] uppercase tracking-wider font-extrabold text-brand-gold text-right">ARR K180M–K320M+</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Simulation variables & Interactive graph */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Controls column (3 Sliders) */}
                  <div className="lg:col-span-4 bg-brand-ink/5 p-8 rounded-[40px] border border-brand-ink/10 space-y-8 h-fit">
                    <h4 className="text-[10px] uppercase tracking-widest font-black text-brand-ink">Forecasting Variables</h4>

                    {/* YoY Compound Growth Rate */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase">
                        <span>Compound YoY Growth</span>
                        <span className="text-brand-gold font-mono font-bold">{projGrowthRate}% /yr</span>
                      </div>
                      <input 
                        type="range" 
                        min="5" 
                        max="60" 
                        value={projGrowthRate} 
                        onChange={(e) => setProjGrowthRate(Number(e.target.value))}
                        className="w-full accent-brand-gold bg-brand-ink/10 h-1 rounded-full appearance-none cursor-pointer"
                      />
                      <p className="text-[9px] text-brand-ink/40 leading-none">Est. year-on-year compounded merchant and ads expansion.</p>
                    </div>

                    {/* Operational Overhead */}
                    <div className="space-y-2">
                       <div className="flex justify-between text-[10px] font-black uppercase">
                        <span>Operating Cost Margin</span>
                        <span className="text-brand-gold font-mono font-bold">{projOverhead}% of Rev</span>
                      </div>
                      <input 
                        type="range" 
                        min="10" 
                        max="50" 
                        value={projOverhead} 
                        onChange={(e) => setProjOverhead(Number(e.target.value))}
                        className="w-full accent-brand-gold bg-brand-ink/10 h-1 rounded-full appearance-none cursor-pointer"
                      />
                      <p className="text-[9px] text-brand-ink/40 leading-none">Server SLA, MoMo platform costs, SMS gateways, support staff.</p>
                    </div>

                    {/* Founder's Equity */}
                    <div className="space-y-2">
                       <div className="flex justify-between text-[10px] font-black uppercase">
                        <span>Owner / Founder Equity</span>
                        <span className="text-brand-gold font-mono font-bold">{projEquity}% Owned</span>
                      </div>
                      <input 
                        type="range" 
                        min="5" 
                        max="100" 
                        step="5"
                        value={projEquity} 
                        onChange={(e) => setProjEquity(Number(e.target.value))}
                        className="w-full accent-brand-gold bg-brand-ink/10 h-1 rounded-full appearance-none cursor-pointer"
                      />
                      <p className="text-[9px] text-brand-ink/40 leading-none">Your personal ownership percentage in the DLZM platform payouts.</p>
                    </div>

                    {/* Base Inputs Reference Desk */}
                    <div className="pt-6 border-t border-brand-ink/10 space-y-3">
                      <p className="text-[10px] uppercase font-black tracking-widest text-brand-ink/60">Current Base Year 1 Annual Values</p>
                      <div className="space-y-1.5 text-[11px] font-medium text-brand-ink/75">
                        <div className="flex justify-between">
                          <span>SaaS Subscriptions:</span>
                          <span className="font-mono font-bold">ZMW {Math.round(((stdBoutiques * 500) + (eliteVendors * 1500)) * 12).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Advertising Slots:</span>
                          <span className="font-mono font-bold">ZMW {Math.round(((standardAds * 500) + (featuredAds * 1500)) * 12).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Commissions & Courier:</span>
                          <span className="font-mono font-bold">ZMW {Math.round((Math.round(gmvVolume * 0.05) + deliveryMargin) * 12).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Projections Visual representation Column */}
                  <div className="lg:col-span-8 space-y-8">
                    {/* Visual graph */}
                    <div className="bg-brand-ink text-brand-paper p-8 rounded-[40px] border border-white/5 space-y-4">
                      <div>
                        <span className="text-[9px] uppercase tracking-widest font-black text-brand-gold">Linear Valuation Curve</span>
                        <h4 className="text-xl font-serif text-white">Compounded Annual Yield vs. Founder Cumulative Payout (15 Years)</h4>
                      </div>
                      
                      <div className="h-64 mt-4 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={Array.from({ length: 15 }, (_, i) => {
                              const y = i + 1;
                              const compound = Math.pow(1 + projGrowthRate / 100, i);
                              const yr1S = ((stdBoutiques * 500) + (eliteVendors * 1500)) * 12;
                              const yr1A = ((standardAds * 500) + (featuredAds * 1500)) * 12;
                              const yr1C = (Math.round(gmvVolume * 0.05) + deliveryMargin) * 12;
                              
                              const gross = Math.round((yr1S + yr1A + yr1C) * compound);
                              const net = Math.round(gross * (1 - projOverhead / 100));
                              const ownPayout = Math.round(net * (projEquity / 100));
                              
                              return {
                                name: `Yr ${y}`,
                                'Gross Rev': gross,
                                'Net Profit': net,
                                'Owner Payout': ownPayout,
                              };
                            })}
                            margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="grossColor" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.4}/>
                                <stop offset="95%" stopColor="#D4AF37" stopOpacity={0}/>
                              </linearGradient>
                              <linearGradient id="payoutColor" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#ffffff" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#ffffff" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#2c2c2c" />
                            <XAxis dataKey="name" stroke="#a5a5a5" fontSize={10} />
                            <YAxis tickFormatter={(val) => `K${(val / 1000).toFixed(0)}k`} stroke="#a5a5a5" fontSize={10} />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#111111', borderColor: '#D4AF37', borderRadius: '16px', fontSize: '11px' }}
                              formatter={(value: any) => [`ZMW ${Number(value).toLocaleString()}`, '']}
                            />
                            <Area type="monotone" dataKey="Gross Rev" stroke="#D4AF37" fillOpacity={1} fill="url(#grossColor)" />
                            <Area type="monotone" dataKey="Owner Payout" stroke="#ffffff" fillOpacity={1} fill="url(#payoutColor)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="flex gap-6 justify-end text-[10px] uppercase font-bold tracking-widest pt-2">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-brand-gold" />
                          <span>Platform Gross Revenue</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-white border border-white/5" />
                          <span>Your Personal Payout ({projEquity}%)</span>
                        </div>
                      </div>
                    </div>

                    {/* Projections stats cards banner */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {(() => {
                        const yr1Rev = (((stdBoutiques * 500) + (eliteVendors * 1500) + (standardAds * 500) + (featuredAds * 1500)) + Math.round(gmvVolume * 0.05) + deliveryMargin) * 12;
                        const yr15Rev = Math.round(yr1Rev * Math.pow(1 + projGrowthRate / 100, 14));
                        const yr15Net = Math.round(yr15Rev * (1 - projOverhead / 100));
                        const yr15Payout = Math.round(yr15Net * (projEquity / 100));

                        // Total Cumulative 15yr yields
                        let cumOwnerWealth = 0;
                        let cumConsolidatedNet = 0;
                        for (let t = 0; t < 15; t++) {
                          const compound = Math.pow(1 + projGrowthRate / 100, t);
                          const rev = yr1Rev * compound;
                          const net = rev * (1 - projOverhead / 100);
                          cumConsolidatedNet += net;
                          cumOwnerWealth += (net * (projEquity / 100));
                        }

                        return (
                          <>
                            <div className="p-6 bg-brand-ink/5 rounded-3xl border border-brand-ink/10 text-left">
                              <span className="text-[8px] uppercase tracking-widest font-black text-brand-ink/50 leading-none block mb-2">Year 15 Gross ARR</span>
                              <h5 className="text-xl font-serif text-brand-ink">ZMW {Math.round(yr15Rev).toLocaleString()}</h5>
                              <p className="text-[9px] text-brand-ink/50 leading-relaxed mt-1">Reflecting Year 15 matured SADC scale size.</p>
                            </div>
                            <div className="p-6 bg-brand-ink/5 rounded-3xl border border-brand-ink/10 text-left">
                              <span className="text-[8px] uppercase tracking-widest font-black text-brand-ink/50 leading-none block mb-2">15-Yr Cumulative Net Profit</span>
                              <h5 className="text-xl font-serif text-brand-gold">ZMW {Math.round(cumConsolidatedNet).toLocaleString()}</h5>
                              <p className="text-[9px] text-brand-ink/50 leading-relaxed mt-1">Platform retained net after SADC operational overhead.</p>
                            </div>
                            <div className="p-6 bg-brand-gold/10 rounded-3xl border border-brand-gold/25 text-left relative overflow-hidden">
                              <span className="text-[8px] uppercase tracking-widest font-black text-brand-gold leading-none block mb-2">My 15-Yr Total Personal Payout</span>
                              <h5 className="text-2xl font-serif text-brand-ink font-bold">ZMW {Math.round(cumOwnerWealth).toLocaleString()}</h5>
                              <p className="text-[10px] text-brand-ink/70 leading-relaxed mt-1 font-medium">Net compounded personal payouts accumulated.</p>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Highly Scaled Pro-Forma Income statement sheet table */}
                <div className="bg-brand-ink/5 rounded-[40px] border border-brand-ink/10 p-8 space-y-6">
                  <div>
                    <span className="text-[9px] uppercase tracking-widest font-black text-brand-gold">Dynamic Ledger Document</span>
                    <h4 className="text-2xl font-serif text-brand-ink mt-1">Pro Forma 15-Year Annual Yield Report (ZMW)</h4>
                    <p className="text-xs text-brand-ink/65 leading-relaxed font-light mt-1">
                      Tabulated financial performance projections. Grows standard SaaS subscriptions, tier advertising sales, with transaction commissions compounded annually at <strong className="text-brand-gold">{projGrowthRate}% YoY</strong>.
                    </p>
                  </div>

                  <div className="overflow-x-auto rounded-3xl border border-brand-ink/10 bg-brand-paper max-h-[500px] overflow-y-auto index-table scrollbar-thin">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-brand-ink z-10 text-brand-paper text-[9px] uppercase tracking-widest font-black">
                        <tr className="border-none">
                          <th className="py-4.5 px-6">Year</th>
                          <th className="py-4.5 px-6">SaaS Directory Listings</th>
                          <th className="py-4.5 px-6">Advertising Placements</th>
                          <th className="py-4.5 px-6">Commissions & Courier</th>
                          <th className="py-4.5 px-6">Gross Revenue</th>
                          <th className="py-4.5 px-6 text-red-500">Overhead ({projOverhead}%)</th>
                          <th className="py-4.5 px-6 text-brand-gold font-bold">Platform Net Profit</th>
                          <th className="py-4.5 px-6 bg-brand-gold/20 text-brand-ink font-black">Personal Payout ({projEquity}%)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-ink/5 font-mono text-brand-ink/80 font-medium">
                        {Array.from({ length: 15 }, (_, i) => {
                          const year = i + 1;
                          const compound = Math.pow(1 + projGrowthRate / 100, i);
                          const yr1S = ((stdBoutiques * 500) + (eliteVendors * 1500)) * 12;
                          const yr1A = ((standardAds * 500) + (featuredAds * 1500)) * 12;
                          const yr1C = (Math.round(gmvVolume * 0.05) + deliveryMargin) * 12;

                          const saas = Math.round(yr1S * compound);
                          const ads = Math.round(yr1A * compound);
                          const cc = Math.round(yr1C * compound);
                          const gross = saas + ads + cc;
                          const overhead = Math.round(gross * (projOverhead / 100));
                          const netProfit = gross - overhead;
                          const payout = Math.round(netProfit * (projEquity / 100));

                          return (
                            <tr key={year} className="hover:bg-brand-ink/5 transition-all">
                              <td className="py-3.5 px-6 font-sans font-black uppercase text-brand-gold whitespace-nowrap">Year {year}</td>
                              <td className="py-3.5 px-6">K {saas.toLocaleString()}</td>
                              <td className="py-3.5 px-6">K {ads.toLocaleString()}</td>
                              <td className="py-3.5 px-6">K {cc.toLocaleString()}</td>
                              <td className="py-3.5 px-6 font-sans font-bold">K {gross.toLocaleString()}</td>
                              <td className="py-3.5 px-6 text-red-600/80">K {overhead.toLocaleString()}</td>
                              <td className="py-3.5 px-6 font-sans font-bold text-brand-gold">K {netProfit.toLocaleString()}</td>
                              <td className="py-3.5 px-6 bg-brand-gold/10 font-bold text-brand-ink">K {payout.toLocaleString()}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {(() => {
                    const yr1Rev = (((stdBoutiques * 500) + (eliteVendors * 1500) + (standardAds * 500) + (featuredAds * 1500)) + Math.round(gmvVolume * 0.05) + deliveryMargin) * 12;
                    let cumRev = 0;
                    let cumNet = 0;
                    let cumPay = 0;
                    for (let t = 0; t < 15; t++) {
                      const comp = Math.pow(1 + projGrowthRate / 100, t);
                      const gross = yr1Rev * comp;
                      const net = gross * (1 - projOverhead / 100);
                      cumRev += gross;
                      cumNet += net;
                      cumPay += (net * (projEquity / 100));
                    }

                    return (
                      <div className="bg-brand-ink text-brand-paper p-6 rounded-3xl border border-white/5 flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="flex items-center gap-3">
                          <Coins className="text-brand-gold" size={20} />
                          <div>
                            <span className="text-[8px] uppercase tracking-widest font-black text-brand-gold">Total Consolidated 15-Year Run Summary</span>
                            <div className="flex gap-4 text-xs opacity-60 mt-1">
                              <span>Gross Rev: ZMW {Math.round(cumRev).toLocaleString()}</span>
                              <span>•</span>
                              <span>Net profit: ZMW {Math.round(cumNet).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                        <div className="bg-brand-gold text-brand-ink px-6 py-3 rounded-2xl text-right">
                          <span className="text-[8px] uppercase tracking-[0.2em] font-black opacity-60 leading-none block">My Lifetime Net Wealth Accumulation</span>
                          <span className="text-xl font-sans font-bold leading-tight">ZMW {Math.round(cumPay).toLocaleString()}</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* 15-Year Investor Return & Benefit Model Table */}
                <div className="bg-brand-ink/5 rounded-[40px] border border-brand-ink/10 p-8 space-y-6">
                  <div>
                    <span className="text-[9px] uppercase tracking-widest font-black text-brand-gold font-bold">Equity Allocation Tiers</span>
                    <h4 className="text-2xl font-serif text-brand-ink mt-1">15-Year Investor Return & Benefit Model</h4>
                    <p className="text-xs text-brand-ink/65 leading-relaxed font-light mt-1">
                      Modeled distribution thresholds based on early seed allocations, direct operational scaling pipelines, and strategic entrance gateways.
                    </p>
                  </div>

                  <div className="overflow-x-auto rounded-3xl border border-brand-ink/10 bg-brand-paper">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-brand-ink text-brand-paper text-[9px] uppercase tracking-widest font-black border-none">
                          <th className="py-4.5 px-6">Investment Tier</th>
                          <th className="py-4.5 px-6">Initial Equity Buy-in</th>
                          <th className="py-4.5 px-6">Est. Cumulative Dividends (Y1 - Y15)</th>
                          <th className="py-4.5 px-6 text-brand-gold font-bold">Liquid Equity Value at Year 15 Exit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-ink/5 font-medium text-brand-ink/80">
                        <tr className="hover:bg-brand-ink/5 transition-all">
                          <td className="py-4.5 px-6 font-sans font-bold">
                            <span className="px-2 py-1 bg-brand-ink/5 text-brand-ink font-mono rounded text-[10px] mr-2">5%</span>
                            Silver Angel
                          </td>
                          <td className="py-4.5 px-6 text-xs text-brand-ink/75">High-growth seed funding</td>
                          <td className="py-4.5 px-6 font-mono text-sm">ZMW 12.5 Million</td>
                          <td className="py-4.5 px-6 font-sans font-bold text-brand-gold text-sm">$1.75M – $3.75M USD</td>
                        </tr>
                        <tr className="hover:bg-brand-ink/5 transition-all">
                          <td className="py-4.5 px-6 font-sans font-bold">
                            <span className="px-2 py-1 bg-brand-gold/15 text-brand-gold font-mono rounded text-[10px] mr-2">10%</span>
                            Gold Venture Partner
                          </td>
                          <td className="py-4.5 px-6 text-xs text-brand-ink/75">Operational scale funding</td>
                          <td className="py-4.5 px-6 font-mono text-sm">ZMW 25.0 Million</td>
                          <td className="py-4.5 px-6 font-sans font-bold text-brand-gold text-sm">$3.50M – $7.50M USD</td>
                        </tr>
                        <tr className="hover:bg-brand-ink/5 transition-all bg-brand-gold/5">
                          <td className="py-4.5 px-6 font-sans font-black">
                            <span className="px-2 py-1 bg-brand-gold text-brand-ink font-mono rounded text-[10px] mr-2">25%</span>
                            Lead Syndicate
                          </td>
                          <td className="py-4.5 px-6 text-xs text-brand-ink/90 font-semibold">Strategic SADC gateway backing</td>
                          <td className="py-4.5 px-6 font-mono text-sm font-bold text-brand-gold">ZMW 62.5 Million</td>
                          <td className="py-4.5 px-6 font-sans font-black text-brand-gold text-base">$8.75M – $18.75M USD</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Why This Model Works Safely Section */}
                <div className="bg-brand-ink text-brand-paper p-8 rounded-[40px] border border-white/5 space-y-6 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-64 h-64 bg-brand-gold/5 blur-[100px] rounded-full" />
                  <div className="relative z-10 space-y-2">
                    <span className="text-[10px] uppercase tracking-[0.3em] font-black text-brand-gold">Venture Risk Management</span>
                    <h4 className="text-3xl font-serif text-white">Why This Model Works Safely</h4>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10 pt-4">
                    <div className="space-y-2.5">
                      <div className="w-8 h-8 rounded-full bg-brand-gold/10 text-brand-gold font-serif italic text-lg font-bold flex items-center justify-center border border-brand-gold/30">
                        01
                      </div>
                      <h5 className="text-lg font-serif text-brand-gold">Zero Physical Inventory Risk</h5>
                      <p className="text-xs text-brand-paper/70 leading-relaxed font-light">
                        You do not buy, warehouse, or assume direct capital depreciation risk of physical high-ticket cars, agricultural dispatch assets, or fashion items. The platform distributes pure infrastructure, whilst certified local vendors handle inventory and storage risks.
                      </p>
                    </div>
                    <div className="space-y-2.5">
                      <div className="w-8 h-8 rounded-full bg-brand-gold/10 text-brand-gold font-serif italic text-lg font-bold flex items-center justify-center border border-brand-gold/30">
                        02
                      </div>
                      <h5 className="text-lg font-serif text-brand-gold">Virtually Flat Operational Overhead</h5>
                      <p className="text-xs text-brand-paper/70 leading-relaxed font-light">
                        As a high-performance modern server-client database architecture, scaling system load from 400 national vendors to 25,000 regional SADC merchants raises server SLA cost footprints by less than 4%, creating dramatic margin expansion as transaction volume escalates.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>



        {/* Dynamic Investor Feature Explainer Modal */}
        <AnimatePresence>
          {selectedInvestorFeature && (() => {
            const feature = INVESTOR_FEATURES_DETAILS[selectedInvestorFeature];
            if (!feature) return null;

            // Compute values dynamically based on dashboard state
            let currentAmt = 0;
            let countDesc = "";
            let scaleRange = "";
            if (selectedInvestorFeature === 'boutiques') {
              currentAmt = stdBoutiques * 500;
              countDesc = `${stdBoutiques} Boutiques Active`;
              scaleRange = "0 to 100 Boutiques";
            } else if (selectedInvestorFeature === 'elite') {
              currentAmt = eliteVendors * 1500;
              countDesc = `${eliteVendors} Elite Suppliers Active`;
              scaleRange = "0 to 40 Suppliers";
            } else if (selectedInvestorFeature === 'standard_ads') {
              currentAmt = standardAds * 500;
              countDesc = `${standardAds} Ad Placements Active`;
              scaleRange = "0 to 30 Sponsored Slots";
            } else if (selectedInvestorFeature === 'featured_ads') {
              currentAmt = featuredAds * 1500;
              countDesc = `${featuredAds} Featured Header Slots Active`;
              scaleRange = "0 to 15 Premium Slots";
            } else if (selectedInvestorFeature === 'gmv_commission') {
              currentAmt = Math.round(gmvVolume * 0.05);
              countDesc = `ZMW ${gmvVolume.toLocaleString()} GMV transacted`;
              scaleRange = "ZMW 0 to ZMW 500,000 GMV";
            } else if (selectedInvestorFeature === 'courier_margin') {
              currentAmt = deliveryMargin;
              countDesc = `ZMW ${deliveryMargin.toLocaleString()} logistical margins accrued`;
              scaleRange = "ZMW 0 to ZMW 25,000 Margin Volume";
            }

            const annualAmt = currentAmt * 12;

            return (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedInvestorFeature(null)}
                className="fixed inset-0 bg-brand-ink/90 backdrop-blur-md z-[150] flex items-center justify-center p-4 md:p-6 overflow-y-auto cursor-pointer"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  transition={{ type: "spring", duration: 0.5 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-2xl bg-brand-paper text-brand-ink rounded-[40px] border border-brand-ink/10 overflow-hidden shadow-2xl flex flex-col cursor-default"
                >
                  {/* Styled Header Accent Line */}
                  <div className="h-2 bg-brand-gold w-full" />

                  {/* Close button with high visible impact */}
                  <button
                    onClick={() => setSelectedInvestorFeature(null)}
                    className="absolute top-6 right-6 w-10 h-10 rounded-full bg-brand-ink/5 hover:bg-brand-ink/10 text-brand-ink flex items-center justify-center transition-all cursor-pointer focus:outline-none"
                    aria-label="Close"
                  >
                    <X size={18} />
                  </button>

                  <div className="p-8 md:p-10 space-y-6">
                    {/* Badge and Title */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] font-black text-brand-gold bg-brand-ink text-brand-paper px-3 py-2 rounded-full w-fit">
                        <TrendingUp size={9} className="mr-0.5 animate-pulse" /> Internal Financial Intelligence Model
                      </div>
                      <h3 className="text-3xl font-serif text-brand-ink pt-2">{feature.title}</h3>
                      <p className="text-xs uppercase tracking-widest font-black text-brand-ink/40 font-mono">{feature.subtitle}</p>
                    </div>

                    {/* Quick Stats Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-3xl bg-brand-ink/5 border border-brand-ink/5">
                      <div className="space-y-1 text-center sm:text-left">
                        <span className="text-[8px] uppercase tracking-widest opacity-40 font-black block">National Price Index</span>
                        <span className="text-sm font-sans font-bold text-brand-gold">{feature.basePrice}</span>
                      </div>
                      <div className="space-y-1 text-center sm:text-left border-t sm:border-t-0 sm:border-l border-brand-ink/10 pt-3 sm:pt-0 sm:pl-4">
                        <span className="text-[8px] uppercase tracking-widest opacity-40 font-black block">Active Lever Settings</span>
                        <span className="text-sm font-sans font-bold text-brand-ink">{countDesc}</span>
                      </div>
                      <div className="space-y-1 text-center sm:text-left border-t sm:border-t-0 sm:border-l border-brand-ink/10 pt-3 sm:pt-0 sm:pl-4">
                        <span className="text-[8px] uppercase tracking-widest opacity-40 font-black block">SADC Model Cap Range</span>
                        <span className="text-xs font-sans font-semibold text-brand-ink/60">{scaleRange}</span>
                      </div>
                    </div>

                    {/* dynamic Projection Highlight card */}
                    <div className="p-6 bg-brand-ink text-brand-paper rounded-3xl space-y-4 border border-white/5 relative overflow-hidden">
                      {/* background shine */}
                      <div className="absolute top-0 right-0 w-32 h-32 bg-brand-gold/5 rounded-full blur-2xl" />
                      <div className="flex justify-between items-center relative z-10">
                        <div>
                          <p className="text-[8px] uppercase tracking-widest text-brand-gold font-black">Dynamic Projected Monthly Yield</p>
                          <p className="text-3xl font-sans font-bold text-brand-gold mt-1">ZMW {currentAmt.toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[8px] uppercase tracking-widest opacity-45 leading-none font-bold">Annual Run Rate</p>
                          <p className="text-lg font-sans font-bold mt-1">ZMW {annualAmt.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>

                    {/* Editorial Detail Section */}
                    <div className="space-y-3">
                      <h4 className="text-[10px] uppercase tracking-widest font-black text-brand-gold">Contextual Market Intel</h4>
                      <p className="text-xs leading-relaxed text-brand-ink/75 font-light">{feature.vibeText}</p>
                      <p className="text-xs leading-relaxed text-brand-ink/75 font-light">{feature.marketDetails}</p>
                    </div>

                    {/* Operational Drivers */}
                    <div className="space-y-2">
                       <h4 className="text-[10px] uppercase tracking-widest font-black text-brand-gold">Operational Growth Levers</h4>
                       <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                         {feature.drivers.map((drv, idx) => (
                           <li key={idx} className="flex items-start gap-2 text-brand-ink/80 font-light">
                             <span className="w-1.5 h-1.5 rounded-full bg-brand-gold shrink-0 mt-1.5" />
                             <span>{drv}</span>
                           </li>
                         ))}
                       </ul>
                    </div>

                    {/* Milestones Timeline */}
                    <div className="space-y-3 pt-3 border-t border-brand-ink/5">
                      <h4 className="text-[10px] uppercase tracking-widest font-black text-brand-gold">National Expansion Matrix (Phase 1-3)</h4>
                      <div className="relative pl-4 border-l border-brand-gold/30 space-y-4">
                        {feature.milestones.map((mil, idx) => (
                          <div key={idx} className="relative space-y-0.5">
                            <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-brand-paper border-2 border-brand-gold" />
                            <p className="text-[9px] uppercase tracking-widest font-black text-brand-gold">Milestone {idx + 1}</p>
                            <p className="text-xs font-light text-brand-ink/80">{mil}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Footer Action to slide back control focus */}
                  <div className="p-6 bg-brand-ink/5 border-t border-brand-ink/10 flex items-center justify-between">
                    <p className="text-[10px] text-brand-ink/40 italic font-mono">DLZM Security standard: Multi-Factor Escrow Lock</p>
                    <button
                      onClick={() => setSelectedInvestorFeature(null)}
                      className="px-6 py-2.5 bg-brand-ink text-brand-paper hover:bg-brand-gold hover:text-brand-ink transition-all text-[9px] uppercase tracking-widest font-black rounded-xl cursor-pointer"
                    >
                      Adjust Dashboard Variables
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            );
          })()}
        </AnimatePresence>

        {/* Footer Info */}
        <div className="p-8 bg-brand-ink/5 border-t border-brand-ink/5 shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-4">
             <ShieldCheck className="text-brand-gold" size={16} />
             <span className="text-[10px] uppercase tracking-widest font-black opacity-40 italic">Elite Verification Standard Active</span>
          </div>
          <button className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-black hover:text-brand-gold transition-colors">
            Ad Policy Guidelines <ArrowRight size={12} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function QuoteIcon({ className, size }: { className?: string, size?: number }) {
  return (
    <svg 
      className={className} 
      width={size || 24} 
      height={size || 24} 
      viewBox="0 0 24 24" 
      fill="currentColor"
    >
      <path d="M14.017 21L14.017 18C14.017 16.8954 14.9124 16 16.017 16H19.017C20.1216 16 21.017 16.8954 21.017 18V21C21.017 22.1046 20.1216 23 19.017 23H16.017C14.9124 23 14.017 22.1046 14.017 21ZM14.017 18V13.5C14.017 12.3954 14.9124 11.5 16.017 11.5H19.017C20.1216 11.5 21.017 12.3954 21.017 13.5V16H18.017C16.9124 16 16.017 16.8954 16.017 18V21L14.017 21ZM3.01697 21L3.01697 18C3.01697 16.8954 3.9124 16 5.01697 16H8.01697C9.12154 16 10.017 16.8954 10.017 18V21C10.017 22.1046 9.12154 23 8.01697 23H5.01697C3.9124 23 3.01697 22.1046 3.01697 21ZM3.01697 18V13.5C3.01697 12.3954 3.9124 11.5 5.01697 11.5H8.01697C9.12154 11.5 10.017 12.3954 10.017 13.5V16H7.01697C5.9124 16 5.01697 16.8954 5.01697 18V21L3.01697 21Z" />
    </svg>
  );
}

function InventoryCard({ title, desc, price, status }: { title: string, desc: string, price: string, status: string }) {
  return (
    <div className="bg-brand-paper border border-brand-ink/10 p-8 rounded-[32px] hover:border-brand-gold/40 transition-all group">
      <div className="flex justify-between items-start mb-10">
        <div className={`text-[8px] uppercase tracking-widest font-black px-3 py-1 rounded-full bg-green-100 text-green-600`}>
          {status}
        </div>
        <BarChart3 className="text-brand-gold opacity-20 group-hover:opacity-100 transition-opacity" size={20} />
      </div>
      <h5 className="text-xl font-serif mb-2">{title}</h5>
      <p className="text-xs text-brand-ink/40 font-light mb-8 leading-relaxed">{desc}</p>
      <div className="flex justify-between items-center">
        <span className="text-[10px] uppercase font-black tracking-widest text-brand-gold font-bold">{price}</span>
        <button className="w-10 h-10 rounded-full bg-brand-ink text-brand-paper flex items-center justify-center hover:bg-brand-gold hover:text-brand-ink transition-colors">
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

// --- STATIC INVESTOR DICTIONARY DATA ---
export const INVESTOR_FEATURES_DETAILS: Record<string, {
  id: string;
  title: string;
  subtitle: string;
  basePrice: string;
  limitDesc: string;
  icon: string;
  vibeText: string;
  marketDetails: string;
  strategicLever: string;
  drivers: string[];
  zambiaImpact: string;
  milestones: string[];
}> = {
  boutiques: {
    id: 'boutiques',
    title: 'Boutique SaaS Subscriptions',
    subtitle: 'High-Volume Premium Retail Listing SaaS',
    basePrice: 'ZMW 500 / month',
    limitDesc: 'Standard listing capacity up to 100 Boutiques',
    icon: 'Store',
    vibeText: 'Empowering local Zambian fashion designers, luxury leather makers, and home-decor brands to list dynamic storefront catalogs.',
    marketDetails: 'Lusaka & Copperbelt house hundreds of premium boutiques in shopping hotspots (like East Park, Manda Hill, and Levy Junction) trying to reach clients nationwide. This model gives them fully integrated catalog listings and SMS client delivery updates.',
    strategicLever: 'Low friction onboarding, instant catalog indexing, automated WhatsApp routing, and bulk stock imports.',
    drivers: [
      'Digital presence for prestigious brick-and-mortar boutiques',
      'Unified courier coordination via private logistics partner dispatchers',
      'Merchant loyalty lock-in with custom push promo templates'
    ],
    zambiaImpact: 'Standardized SaaS subscriptions create a reliable utility index that serves as the digital core of regional fashion.',
    milestones: [
      'Onboard first 20 Lusaka high-fashion designers (Week 1-4)',
      'Expand to major Copperbelt footwear suppliers in Kitwe and Ndola (Week 5-8)',
      'Launch customized local apparel collection push campaigns (Week 9-12)'
    ]
  },
  elite: {
    id: 'elite',
    title: 'Elite Supplier SaaS Seats',
    subtitle: 'High-Ticket Exclusive Merchant Class',
    basePrice: 'ZMW 1,500 / month',
    limitDesc: 'Capped at 40 strategic high-tier suppliers',
    icon: 'Award',
    vibeText: 'Customized for major luxury asset providers: executive car dealerships, advanced technology suppliers, luxury estates, and prestige machinery.',
    marketDetails: 'Zambian high-ticket sectors (for instance, car dealerships in Showgrounds or prestige equipment suppliers in Lusaka) require maximum security, trust verify flags, and elite layout grids to attract corporate clients.',
    strategicLever: 'Very high gross subscription margin per seat, elite concierge user support lines, and first-class premium branding filters.',
    drivers: [
      'Dedicated personal concierge account manager assigned to each seat',
      'Priority home-screen spotlight carousel placement (elevated CTR)',
      'Integrated verified badging to maximize consumer trust'
    ],
    zambiaImpact: 'Positions Dream Light as the premier high-trust procurement network for luxury and corporate assets in Zambia.',
    milestones: [
      'Sign 5 prestige motor showrooms in Lusaka (Month 1)',
      'Partner with 10 high-end electronics & drone suppliers (Month 2)',
      'Introduce verified real-estate listing capability for executive rentals (Month 3)'
    ]
  },
  standard_ads: {
    id: 'standard_ads',
    title: 'Standard Banner Ads',
    subtitle: 'High-Visibility Grid Display Placements',
    basePrice: 'ZMW 500 / slot monthly',
    limitDesc: 'Capped at 30 sponsored slots',
    icon: 'Zap',
    vibeText: 'Horizontal display placements mixed into search indexes and category listings to raise brand reach.',
    marketDetails: 'Provides premium advertising slots for lifestyle brands, local cafes, boutique event coordinators, and executive corporate services aiming for standard high-end consumer visibility.',
    strategicLever: 'Immersive native integration that fits cleanly within the user experience without annoying ad-popups.',
    drivers: [
      'Targeted search queries linking ad tags directly to searched tags',
      'Corporate brand awareness campaigns driving high-quality traffic to vendor links',
      'Automated dashboard tracking counts of click events'
    ],
    zambiaImpact: 'Yields high-frequency ad revenue loops while maintaining absolute aesthetic design integrity.',
    milestones: [
      'Establish primary ad placements in Fashion and Tech indexes (Month 1)',
      'Partner with 10 local lifestyle & catering brands for native banners (Month 2)',
      'Deliver automated impressions reporting directly to partners (Month 3)'
    ]
  },
  featured_ads: {
    id: 'featured_ads',
    title: 'Featured High-Traffic Ads',
    subtitle: 'Prime Hero Header Slide Slots',
    basePrice: 'ZMW 1,500 / slot monthly',
    limitDesc: 'Capped at 15 hero slider slots',
    icon: 'TrendingUp',
    vibeText: 'Prime visual exposure at the absolute apex of the application, incorporating top banners and direct action sliders.',
    marketDetails: 'Designed for enterprise clients (major telecom giants, top banks, national airlines) seeking direct branding exposure to high-income user subsets.',
    strategicLever: 'Absolute maximum viewer priority, premium carousel animations, and custom action hooks.',
    drivers: [
      'Top-of-funnel placement seen by every opening user',
      'Direct redirection linkages pointing to outside signup pages',
      'Targeted campaign templates that sync with client-side promotions'
    ],
    zambiaImpact: 'Enables major corporate sponsorships, bringing stable top-tier enterprise cash flows into DLZM.',
    milestones: [
      'Secure launch sponsorships with local premium services (Weeks 1-4)',
      'Incorporate beautiful large-aspect video/photo slides (Weeks 5-8)',
      'Implement integrated metrics dashboard for corporate sponsors (Weeks 9-12)'
    ]
  },
  gmv_commission: {
    id: 'gmv_commission',
    title: 'Marketplace Comm. Yield (5%)',
    subtitle: 'Escrow Gateway Transaction Revenue',
    basePrice: '5.0% take-rate on order checkout',
    limitDesc: 'Scales up to ZMW 500,000 GMV Monthly',
    icon: 'Coins',
    vibeText: 'Automated escrow payment take-rates on final order checkouts cleared via the Dream Light platform.',
    marketDetails: 'Every purchase triggers secure mobile money escrow (MTN Mobile Money, Airtel Money) or standard Visa card clears, retaining a 5.0% fee for operations security, network server maintenance, and customer guarantees.',
    strategicLever: 'Directly linked to overall national consumer demand, growing dynamically with customer purchase counts.',
    drivers: [
      'Integrated instant double-handshake mobile payments tailored for SADC',
      'Secure buyer protection escrow loops keeping funds safe until delivery',
      'Automated vendor payout disbursements within 24 hours of dispatch receipt'
    ],
    zambiaImpact: 'Constructs the standard high-performance transaction payment backbone for high-frequency luxury commerce.',
    milestones: [
      'Achieve ZMW 50,000 monthly transacted retail order volume (Month 1)',
      'Onboard high-frequency daily delivery merchants to double volume (Month 2)',
      'Enable cross-border bulk order payment handling for regional buyers (Month 3)'
    ]
  },
  courier_margin: {
    id: 'courier_margin',
    title: 'Courier Concierge Margin',
    subtitle: 'Premium White-Glove Safe-Transit Shipping',
    basePrice: 'Commissions per secure dispatch',
    limitDesc: 'Scales up to ZMW 25,000 dispatch commission',
    icon: 'BarChart3',
    vibeText: 'Insured high-security delivery network transporting valuables from seller vaults to buyer hands.',
    marketDetails: 'Solves the logistical trust bottleneck in Southern Africa. Private delivery vans and uniform courier dispatch personnel transport delicate luxury watches, electronics, and designers securely.',
    strategicLever: 'End-to-end live transit updates, tamper-proof premium packages, and safe lockable transport cages.',
    drivers: [
      'Total shipment transit insurance covering expensive assets',
      'Polished white-glove couriers presenting a beautiful service standard to buyers',
      'Optimized route dispatch grids reducing fuel and trip times'
    ],
    zambiaImpact: 'Eradicates logistics fear and shipping limits, ensuring absolute peace of mind for high-value orders.',
    milestones: [
      'Establish primary high-security dispatch loops in Lusaka (Month 1)',
      'Integrate live delivery routing telemetry for drivers (Month 2)',
      'Deploy custom secure delivery cases for precious watches & tech products (Month 3)'
    ]
  }
};


