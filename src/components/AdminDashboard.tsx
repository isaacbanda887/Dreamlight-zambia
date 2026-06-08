import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, TrendingUp, Landmark, Users, ShieldCheck, Sparkles, Clock, CheckCircle, RefreshCcw, ShoppingBag, Store, Phone, Tag, Coins, Globe, Search, Filter, Activity, BarChart3, ArrowUpRight, ArrowDownRight, CreditCard, AlertCircle } from 'lucide-react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Order } from '../types';
import { usePaymentSettings } from '../usePaymentSettings';

interface AdminDashboardProps {
  onClose: () => void;
}

interface Registration {
  id: string;
  userId: string;
  businessName: string;
  phone: string;
  category: string;
  adTier: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  description: string;
  categoryFee?: number;
  bannerSponsorshipFee?: number;
  totalAdFee?: number;
  isMonthlyPaid?: boolean;
  paymentRef?: string;
  paymentStatus?: 'verification_pending' | 'verified' | 'rejected';
  renewalMethod?: string;
  renewalSubmittedAt?: string;
}

export default function AdminDashboard({ onClose }: AdminDashboardProps) {
  const { settings, updateSettings } = usePaymentSettings();
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'regs' | 'orders' | 'transactions' | 'settings'>('overview');

  // Client search and filter states
  const [regsSearch, setRegsSearch] = useState('');
  const [regsFilter, setRegsFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [ordersSearch, setOrdersSearch] = useState('');
  const [ordersFilter, setOrdersFilter] = useState<'all' | 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'>('all');

  const [settingsForm, setSettingsForm] = useState({
    bankName: '',
    bankAccount: '',
    accountName: '',
    mtnMomoCode: '',
    airtelNumber: '',
    googleMapsPlatformKey: '',
    twilioAccountSid: '',
    twilioAuthToken: '',
    twilioFromNumber: '',
    twilioToNumber: '',
    orderAlertWebhookUrl: ''
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  useEffect(() => {
    if (settings) {
      setSettingsForm({
        bankName: settings.bankName || '',
        bankAccount: settings.bankAccount || '',
        accountName: settings.accountName || '',
        mtnMomoCode: settings.mtnMomoCode || '',
        airtelNumber: settings.airtelNumber || '',
        googleMapsPlatformKey: settings.googleMapsPlatformKey || '',
        twilioAccountSid: settings.twilioAccountSid || '',
        twilioAuthToken: settings.twilioAuthToken || '',
        twilioFromNumber: settings.twilioFromNumber || '',
        twilioToNumber: settings.twilioToNumber || '',
        orderAlertWebhookUrl: settings.orderAlertWebhookUrl || ''
      });
    }
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSuccess(false);
    try {
      await updateSettings(settingsForm);
      setSettingsSuccess(true);
      setTimeout(() => setSettingsSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingSettings(false);
    }
  };

  useEffect(() => {
    const qRegs = query(collection(db, 'registrations'), orderBy('createdAt', 'desc'));
    const unsubscribeRegs = onSnapshot(qRegs, (snapshot) => {
      setRegistrations(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Registration[]);
    });

    const qOrders = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubscribeOrders = onSnapshot(qOrders, (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Order[]);
      setLoading(false);
    });

    return () => { unsubscribeRegs(); unsubscribeOrders(); };
  }, []);

  const handleStatusUpdate = async (id: string, newStatus: Registration['status']) => {
    try {
      await updateDoc(doc(db, 'registrations', id), { status: newStatus });
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleApprovePayment = async (id: string) => {
    try {
      await updateDoc(doc(db, 'registrations', id), {
        isMonthlyPaid: true,
        paymentStatus: 'verified'
      });
    } catch (error) {
      console.error('Failed to approve subscription payment:', error);
    }
  };

  const handleRejectPayment = async (id: string) => {
    try {
      await updateDoc(doc(db, 'registrations', id), {
        isMonthlyPaid: false,
        paymentStatus: 'rejected',
        paymentRef: ''
      });
    } catch (error) {
      console.error('Failed to reject subscription payment:', error);
    }
  };

  const handleOrderStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'orders', id), { status: newStatus });
    } catch (error) {
      console.error('Failed to update order status:', error);
    }
  };

  const totalRevenue = registrations.filter(r => r.status === 'approved').reduce((acc, r) => {
    if (r.totalAdFee !== undefined) return acc + r.totalAdFee;
    const isElite = ['Cars', 'Agriculture', 'Tech', 'Services', 'Malls'].includes(r.category);
    const listingFee = isElite ? 1500 : 500;
    const adFee = r.adTier === 'featured' ? 1500 : (r.adTier === 'standard' ? 500 : 0);
    return acc + listingFee + adFee;
  }, 0);

  const totalOrderSales = orders
    .filter(o => o.status !== 'cancelled')
    .reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0);

  const getTimestampDate = (field: any) => {
    if (!field) return new Date();
    if (typeof field.toDate === 'function') return field.toDate();
    if (field.seconds) return new Date(field.seconds * 1000);
    return new Date(field);
  };

  const filteredRegs = registrations.filter(reg => {
    const matchesSearch = reg.businessName.toLowerCase().includes(regsSearch.toLowerCase()) || 
                          reg.phone.includes(regsSearch) || 
                          reg.category.toLowerCase().includes(regsSearch.toLowerCase());
    const matchesFilter = regsFilter === 'all' || reg.status === regsFilter;
    return matchesSearch && matchesFilter;
  });

  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.phoneNumber.includes(ordersSearch) || 
                          order.city.toLowerCase().includes(ordersSearch.toLowerCase()) || 
                          order.id.toLowerCase().includes(ordersSearch.toLowerCase());
    const matchesFilter = ordersFilter === 'all' || order.status === ordersFilter;
    return matchesSearch && matchesFilter;
  });

  // Combined chronologically ordered activity log feed
  const activityLogs = [
    ...registrations.map(r => {
      const date = getTimestampDate(r.createdAt);
      return {
        id: `reg-${r.id}`,
        type: 'registration',
        text: `Vendor registration "${r.businessName}" under "${r.category}" category set to ${r.status}`,
        timestamp: date,
        status: r.status,
        meta: r.phone
      };
    }),
    ...orders.map(o => {
      const date = getTimestampDate(o.createdAt);
      return {
        id: `ord-${o.id}`,
        type: 'order',
        text: `Customer Order received: ZMW ${o.totalAmount} (${o.status})`,
        timestamp: date,
        status: o.status,
        meta: o.phoneNumber
      };
    })
  ].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, 10);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-8">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-brand-ink/90 backdrop-blur-md"
      />
      
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="relative w-full max-w-6xl bg-brand-paper rounded-3xl overflow-hidden shadow-2xl flex flex-col md:flex-row h-[90vh]"
        id="ceo-admin-panel"
      >
        {/* Sidebar */}
        <div className="bg-brand-gold p-8 text-brand-ink w-full md:w-72 flex flex-col shrink-0">
          <div className="flex items-center gap-2 mb-12">
            <ShieldCheck size={24} />
            <div>
              <span className="font-serif font-bold text-lg uppercase tracking-tighter block leading-none">CEO Access</span>
              <span className="text-[8px] tracking-widest uppercase font-black opacity-60">Dream Light Zambia</span>
            </div>
          </div>
          
          <nav className="space-y-3 flex-1">
            <button 
              onClick={() => setTab('overview')}
              className={`flex items-center gap-3 text-[10px] uppercase tracking-widest font-black w-full text-left p-3 rounded-xl transition-all ${
                tab === 'overview' ? 'bg-brand-ink text-brand-paper' : 'opacity-40 hover:opacity-100 hover:bg-brand-ink/5'
              }`}
            >
              <Activity size={16} />
              Command Overview
            </button>
            <button 
              onClick={() => setTab('regs')}
              className={`flex items-center gap-3 text-[10px] uppercase tracking-widest font-black w-full text-left p-3 rounded-xl transition-all ${
                tab === 'regs' ? 'bg-brand-ink text-brand-paper' : 'opacity-40 hover:opacity-100 hover:bg-brand-ink/5'
              }`}
            >
              <Store size={16} />
              Registrations
            </button>
            <button 
              onClick={() => setTab('orders')}
              className={`flex items-center gap-3 text-[10px] uppercase tracking-widest font-black w-full text-left p-3 rounded-xl transition-all ${
                tab === 'orders' ? 'bg-brand-ink text-brand-paper' : 'opacity-40 hover:opacity-100 hover:bg-brand-ink/5'
              }`}
            >
              <ShoppingBag size={16} />
              Order Intake
            </button>
            <button 
              onClick={() => setTab('transactions')}
              className={`flex items-center gap-3 text-[10px] uppercase tracking-widest font-black w-full text-left p-3 rounded-xl transition-all ${
                tab === 'transactions' ? 'bg-brand-ink text-brand-paper' : 'opacity-40 hover:opacity-100 hover:bg-brand-ink/5'
              }`}
            >
              <Coins size={16} />
              Transaction Monitor
            </button>
            <button 
              onClick={() => setTab('settings')}
              className={`flex items-center gap-3 text-[10px] uppercase tracking-widest font-black w-full text-left p-3 rounded-xl transition-all ${
                tab === 'settings' ? 'bg-brand-ink text-brand-paper' : 'opacity-40 hover:opacity-100 hover:bg-brand-ink/5'
              }`}
            >
              <Landmark size={16} />
              Payment Settings
            </button>
          </nav>

          <div className="mt-auto pt-8 border-t border-brand-ink/10">
            <p className="text-[10px] uppercase font-bold opacity-60">System Version</p>
            <p className="text-xs font-mono">v2.1.0-ELITE</p>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-8 md:p-12 relative flex flex-col overflow-hidden">
          <button 
            onClick={onClose}
            className="absolute top-8 right-8 p-2 hover:bg-brand-ink/5 rounded-full transition-colors z-10"
          >
            <X size={24} />
          </button>

          <header className="mb-10 shrink-0">
            <h2 className="text-4xl font-serif mb-2">Platform <span className="italic">{tab === 'overview' ? 'Overview' : tab === 'regs' ? 'Vendors' : tab === 'orders' ? 'Orders' : tab === 'transactions' ? 'Transactions' : 'Payment Settings'}</span></h2>
            <p className="text-xs uppercase tracking-widest font-bold text-brand-ink/60">Isaac D. Banda · Revenue Command Center</p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10 shrink-0 font-sans">
            <div className="bg-brand-gold/5 p-6 rounded-2xl border border-brand-gold/20">
              <div className="flex justify-between items-center mb-1">
                <p className="text-[10px] uppercase tracking-widest font-black text-brand-ink/65">SaaS Ad MRR</p>
                <TrendingUp size={14} className="text-brand-gold" />
              </div>
              <p className="text-3xl font-serif text-brand-gold">ZMW {totalRevenue}.00</p>
              <p className="text-[8px] uppercase tracking-widest font-bold opacity-50 mt-1">From Verified Directory Partners</p>
            </div>
            <div className="bg-brand-ink/5 p-6 rounded-2xl border border-brand-ink/10">
              <div className="flex justify-between items-center mb-1">
                <p className="text-[10px] uppercase tracking-widest font-black text-brand-ink/65">Storefront Sales</p>
                <ShoppingBag size={14} className="text-brand-ink/75" />
              </div>
              <p className="text-3xl font-serif text-brand-ink/90">ZMW {totalOrderSales}.00</p>
              <p className="text-[8px] uppercase tracking-widest font-bold opacity-50 mt-1">{orders.filter(o => o.status !== 'cancelled').length} Success Checkouts</p>
            </div>
            <div className="bg-brand-ink text-brand-paper p-6 rounded-2xl">
              <div className="flex justify-between items-center mb-1">
                <p className="text-[10px] uppercase tracking-widest font-black opacity-40">Active Partners</p>
                <Store size={14} className="text-brand-gold" />
              </div>
              <p className="text-3xl font-serif text-brand-gold">{registrations.filter(r => r.status === 'approved').length} Active</p>
              <p className="text-[8px] uppercase tracking-widest font-bold opacity-45 mt-1">{registrations.filter(r => r.status === 'pending').length} In Onboarding Queue</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {tab === 'overview' ? (
              <div className="space-y-6 text-left">
                {/* Welcome Card */}
                <div className="bg-brand-ink text-brand-paper p-8 rounded-3xl relative overflow-hidden border border-white/5 shadow-lg">
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                    <ShieldCheck size={120} className="text-brand-gold" />
                  </div>
                  <div className="relative z-10 max-w-xl">
                    <span className="text-[10px] uppercase font-black tracking-widest text-brand-gold bg-brand-gold/10 px-3 py-1 rounded-full">
                      Live Status Cockpit
                    </span>
                    <h3 className="text-2xl font-serif mt-3 text-brand-paper">Good day, Chief Executive</h3>
                    <p className="text-xs opacity-75 leading-relaxed mt-2 font-light">
                      Monitoring all streams: inbound and historical vendor directories, subscription SaaS renewals, and premium consumer e-commerce orders.
                    </p>
                  </div>
                </div>

                {/* Live Action Queue - Metrics Panel */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Pending Queue Alerts */}
                  <div className="border border-brand-ink/10 rounded-2xl p-6 bg-brand-ink/[0.01]">
                    <div className="flex items-center gap-2 mb-4">
                      <Activity className="text-brand-gold animate-pulse" size={18} />
                      <h4 className="text-xs uppercase font-black tracking-widest">Active Action Backlog</h4>
                    </div>

                    <div className="space-y-3">
                      {registrations.filter(r => r.status === 'pending').length > 0 ? (
                        <div className="flex items-center justify-between p-3.5 bg-yellow-500/10 border border-yellow-500/20 rounded-xl text-yellow-800 text-[11px] font-sans">
                          <span className="font-semibold">{registrations.filter(r => r.status === 'pending').length} Vendors waiting setup approval</span>
                          <button onClick={() => setTab('regs')} className="font-black underline scale-95 hover:scale-100 transition-all">Clear Queue ➔</button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/15 rounded-xl text-green-700 text-[11px]">
                          <CheckCircle size={14} className="shrink-0" /> <span>All incoming directory registers cleared!</span>
                        </div>
                      )}

                      {orders.filter(o => o.status === 'pending' || o.status === 'processing').length > 0 ? (
                        <div className="flex items-center justify-between p-3.5 bg-brand-gold/10 border border-brand-gold/25 rounded-xl text-brand-ink text-[11px] font-sans">
                          <span className="font-semibold">{orders.filter(o => o.status === 'pending' || o.status === 'processing').length} Shop orders waiting fulfillment</span>
                          <button onClick={() => setTab('orders')} className="font-black underline scale-95 hover:scale-100 transition-all">Ship Orders ➔</button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/15 rounded-xl text-green-700 text-[11px]">
                          <CheckCircle size={14} className="shrink-0" /> <span>All consumer orders shipped & cleared!</span>
                        </div>
                      )}

                      {registrations.filter(r => r.paymentStatus === 'verification_pending').length > 0 ? (
                        <div className="flex items-center justify-between p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-900 text-[11px] font-sans">
                          <span className="font-semibold">{registrations.filter(r => r.paymentStatus === 'verification_pending').length} Subscription receipts to audit</span>
                          <button onClick={() => setTab('transactions')} className="font-black underline scale-95 hover:scale-100 transition-all">Verify Receipts ➔</button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/15 rounded-xl text-green-700 text-[11px]">
                          <CheckCircle size={14} className="shrink-0" /> <span>SaaS payout matches are fully balanced</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Operator Target Tracker progress bars */}
                  <div className="border border-brand-ink/10 rounded-2xl p-6 bg-brand-ink/[0.01] flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-xs uppercase font-black tracking-widest">Active Operator Load</h4>
                        <span className="text-[9px] font-mono opacity-50">MTN VS AIRTEL</span>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <div className="flex justify-between text-[10px] mb-1 font-mono">
                            <span className="font-bold text-brand-gold">MTN MOBILE MONEY</span>
                            <span>{orders.length ? Math.round((orders.filter(o => (o as any).momoOperator?.toLowerCase().includes('mtn')).length / orders.length) * 100) : 0}%</span>
                          </div>
                          <div className="w-full bg-brand-ink/5 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-brand-gold h-full transition-all duration-500" 
                              style={{ width: `${orders.length ? (orders.filter(o => (o as any).momoOperator?.toLowerCase().includes('mtn')).length / orders.length) * 100 : 0}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[10px] mb-1 font-mono font-black text-xs">
                            <span className="font-bold text-red-600">AIRTEL MONEY</span>
                            <span>{orders.length ? Math.round((orders.filter(o => (o as any).momoOperator?.toLowerCase().includes('airtel')).length / orders.length) * 100) : 0}%</span>
                          </div>
                          <div className="w-full bg-brand-ink/5 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-red-500 h-full transition-all duration-500" 
                              style={{ width: `${orders.length ? (orders.filter(o => (o as any).momoOperator?.toLowerCase().includes('airtel')).length / orders.length) * 100 : 0}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] text-brand-ink/65 pt-3 border-t border-brand-ink/5 mt-4 leading-relaxed font-light">
                      Mobile money networks route direct client checkout settlements directly onto your dashboard pipelines.
                    </div>
                  </div>
                </div>

                {/* Chronological Activity Feed */}
                <div className="border border-brand-ink/10 rounded-3xl bg-white p-6 md:p-8 space-y-4 shadow-sm">
                  <div className="flex items-center gap-2 pb-4 border-b border-brand-ink/5">
                    <Clock className="text-brand-gold animate-bounce" size={18} />
                    <h4 className="text-xs uppercase font-black tracking-widest">Real-time Platform Logs ({activityLogs.length} events)</h4>
                  </div>

                  <div className="divide-y divide-brand-ink/[0.04]">
                    {activityLogs.map((log) => (
                      <div key={log.id} className="py-3 flex items-center justify-between text-xs gap-4 hover:bg-brand-ink/[0.01] px-2 rounded-lg transition-colors">
                        <div className="flex items-center gap-3">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${
                            log.type === 'registration' ? 'bg-brand-gold' : 'bg-green-500 animate-pulse'
                          }`} />
                          <div>
                            <p className="font-medium text-brand-ink leading-tight">{log.text}</p>
                            <span className="text-[9px] text-brand-ink/55 font-mono">{log.meta}</span>
                          </div>
                        </div>
                        <span className="text-[9px] text-brand-ink/50 whitespace-nowrap">
                          {log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : tab === 'regs' ? (
              <div className="space-y-6 text-left">
                {/* Search & Filter Toolbar */}
                <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-brand-ink/[0.02] p-4 rounded-2xl border border-brand-ink/5">
                  <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-2.5 text-brand-ink/40" size={16} />
                    <input 
                      type="text" 
                      className="w-full pl-9 pr-4 py-2 bg-white border border-brand-ink/10 rounded-xl text-xs focus:outline-none focus:border-brand-gold"
                      placeholder="Search business name or phone..."
                      value={regsSearch}
                      onChange={(e) => setRegsSearch(e.target.value)}
                    />
                  </div>
                  
                  <div className="flex gap-2 w-full md:w-auto overflow-x-auto">
                    {(['all', 'pending', 'approved', 'rejected'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => setRegsFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-[9px] uppercase tracking-widest font-black whitespace-nowrap transition-all ${
                          regsFilter === f ? 'bg-brand-ink text-brand-paper' : 'bg-white text-brand-ink hover:bg-brand-ink/5 border border-brand-ink/5'
                        }`}
                      >
                        {f === 'all' ? 'All Registrations' : f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredRegs.length === 0 && (
                    <div className="text-center py-20 border-2 border-dashed border-brand-ink/10 rounded-3xl opacity-40 italic">
                      No matching vendor registrations found.
                    </div>
                  )}
                  {filteredRegs.map(reg => (
                  <motion.div 
                    layout
                    key={reg.id}
                    className="flex flex-col lg:flex-row items-start lg:items-center justify-between p-6 bg-white rounded-2xl border border-brand-ink/5 hover:border-brand-gold/30 transition-all gap-6 shadow-sm"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold ${
                        reg.status === 'approved' ? 'bg-green-100 text-green-600' : 'bg-brand-gold/10 text-brand-gold'
                      }`}>
                        {reg.status === 'approved' ? <CheckCircle size={20} /> : <Clock size={20} />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold">{reg.businessName}</p>
                          <span className={`text-[8px] uppercase tracking-widest px-2 py-0.5 rounded-full font-black ${
                            reg.adTier === 'featured' || reg.adTier === 'standard' || reg.adTier === 'sponsorship_monthly' ? 'bg-brand-ink text-brand-gold' : 'bg-brand-gold/40 text-brand-ink'
                          }`}>
                            {reg.adTier === 'featured' ? 'Featured Slot' : reg.adTier === 'standard' ? 'Standard Slot' : reg.adTier === 'none' ? 'Directory Only' : 'Promotional Slot'}
                          </span>
                        </div>
                        <p className="text-[10px] text-brand-ink/60 uppercase tracking-widest font-bold">
                          {reg.category} · {reg.phone}
                        </p>
                        {reg.categoryFee !== undefined && (
                          <div className="text-[8px] font-mono tracking-wider font-bold text-brand-gold uppercase mt-1">
                            SaaS Directory: ZMW {reg.categoryFee} {reg.bannerSponsorshipFee ? `+ Ad Placement: ZMW ${reg.bannerSponsorshipFee}` : ''} = Total ZMW {reg.totalAdFee !== undefined ? reg.totalAdFee : (reg.categoryFee + (reg.bannerSponsorshipFee || 0))}/mo
                          </div>
                        )}

                        {/* Subscription Status Block */}
                        {(() => {
                          const createdDate = reg.createdAt && reg.createdAt.toDate ? reg.createdAt.toDate() : (reg.createdAt ? new Date(reg.createdAt) : null);
                          if (!createdDate) return null;
                          
                          const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
                          const elapsed = new Date().getTime() - createdDate.getTime();
                          const isWithinTrial = elapsed < thirtyDaysInMs;
                          const daysLeft = Math.max(0, Math.ceil((thirtyDaysInMs - elapsed) / (24 * 60 * 60 * 1000)));

                          if (isWithinTrial) {
                            return (
                              <div className="text-[9px] text-green-600 font-extrabold uppercase mt-1.5 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                                1st Month Free Trial • {daysLeft} days remaining
                              </div>
                            );
                          }

                          if (reg.isMonthlyPaid === true) {
                            return (
                              <div className="text-[9px] text-brand-gold font-extrabold uppercase mt-1.5 flex items-center gap-1 bg-brand-gold/10 px-2 py-0.5 rounded-lg border border-brand-gold/20 w-fit">
                                👑 Paid Subscription Active • Verified
                              </div>
                            );
                          }

                          if (reg.paymentRef && reg.paymentStatus === 'verification_pending') {
                            return (
                              <div className="mt-2 p-3 bg-yellow-500/5 border border-yellow-500/20 rounded-xl space-y-2 max-w-md">
                                <div className="text-[9px] text-yellow-600 font-black uppercase flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-ping" />
                                  Action Required • Renewal Receipt Submitted
                                </div>
                                <p className="text-[10px] text-brand-ink/70 leading-relaxed">
                                  Paid via <span className="font-bold uppercase">{reg.renewalMethod || 'mobile money'}</span> • Reference Code: <span className="font-mono bg-black/10 text-brand-ink px-1.5 py-0.5 rounded font-black">{reg.paymentRef}</span>
                                </p>
                                <div className="flex gap-2">
                                  <button 
                                    onClick={() => handleApprovePayment(reg.id)}
                                    className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white font-extrabold text-[8px] uppercase tracking-wider rounded-lg transition-transform hover:scale-105"
                                  >
                                    Approve Renewal
                                  </button>
                                  <button 
                                    onClick={() => handleRejectPayment(reg.id)}
                                    className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white font-extrabold text-[8px] uppercase tracking-wider rounded-lg transition-transform hover:scale-105"
                                  >
                                    Reject Receipt
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div className="text-[9px] text-red-500 font-extrabold uppercase mt-1.5 flex items-center gap-1 bg-red-500/15 px-2 py-0.5 rounded-lg border border-red-500/20 w-fit">
                              🚨 Ad Suspended • Trial Expired & Unpaid
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 w-full lg:w-auto">
                      {reg.status === 'pending' && (
                        <>
                          <button 
                            onClick={() => handleStatusUpdate(reg.id, 'approved')}
                            className="flex-1 lg:flex-none px-6 py-2.5 text-[10px] uppercase tracking-widest font-black bg-brand-gold text-brand-ink rounded-xl hover:scale-105 transition-transform"
                          >
                            Approve
                          </button>
                        </>
                      )}
                      {reg.status === 'approved' && (
                        <button 
                          onClick={() => handleStatusUpdate(reg.id, 'pending')}
                          className="flex-1 lg:flex-none px-6 py-2.5 text-[10px] uppercase tracking-widest font-black bg-green-500 text-white rounded-xl"
                        >
                          Approved
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
            ) : tab === 'orders' ? (
              <div className="space-y-6 text-left font-sans">
                {/* Search & Filter Toolbar */}
                <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-brand-ink/[0.02] p-4 rounded-2xl border border-brand-ink/5">
                  <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-2.5 text-brand-ink/40" size={16} />
                    <input 
                      type="text" 
                      className="w-full pl-9 pr-4 py-2 bg-white border border-brand-ink/10 rounded-xl text-xs focus:outline-none focus:border-brand-gold"
                      placeholder="Search order ID, phone, or city..."
                      value={ordersSearch}
                      onChange={(e) => setOrdersSearch(e.target.value)}
                    />
                  </div>
                  
                  <div className="flex gap-2 w-full md:w-auto overflow-x-auto">
                    {(['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => setOrdersFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-[9px] uppercase tracking-widest font-black whitespace-nowrap transition-all ${
                          ordersFilter === f ? 'bg-brand-ink text-brand-paper' : 'bg-white text-brand-ink hover:bg-brand-ink/5 border border-brand-ink/5'
                        }`}
                      >
                        {f === 'all' ? 'All Orders' : f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredOrders.length === 0 && (
                    <div className="text-center py-20 border-2 border-dashed border-brand-ink/10 rounded-3xl opacity-40 italic">
                      No matching consumer orders found.
                    </div>
                  )}
                  {filteredOrders.map(order => (
                    <motion.div 
                      layout
                      key={order.id}
                      className="flex flex-col lg:flex-row items-start lg:items-center justify-between p-6 bg-white rounded-2xl border border-brand-ink/5 hover:border-brand-gold/30 transition-all gap-6 shadow-sm border-l-4 border-l-brand-gold"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 bg-blue-500/10 text-blue-500 rounded-full flex items-center justify-center shrink-0">
                          <ShoppingBag size={20} />
                        </div>
                        <div>
                           <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-bold text-lg">ZMW {order.totalAmount}</h4>
                              <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                                order.status === 'delivered' ? 'bg-green-100 text-green-600' : 'bg-brand-gold/10 text-brand-gold'
                              }`}>
                                {order.status}
                              </span>
                           </div>
                          <div className="space-y-1">
                            <p className="text-[10px] uppercase tracking-widest font-black text-brand-ink/60">
                               Customer: {order.phoneNumber}
                            </p>
                            <p className="text-[10px] opacity-80 leading-none">
                              {order.address}, {order.city}
                            </p>
                            <div className="flex flex-wrap gap-1 mt-2">
                               {order.items.map((item, idx) => (
                                 <span key={idx} className="text-[8px] bg-brand-ink/5 px-2 py-0.5 rounded-md border border-brand-ink/5">
                                   {item.name} x{item.quantity} {item.selectedSize && `(${item.selectedSize})`}
                                 </span>
                               ))}
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 w-full lg:w-auto">
                        <button 
                          onClick={() => handleOrderStatusUpdate(order.id, 'shipped')}
                          disabled={order.status === 'shipped'}
                          className="flex-1 lg:flex-none px-6 py-2.5 text-[10px] uppercase tracking-widest font-black bg-brand-ink text-brand-paper rounded-xl hover:bg-brand-gold hover:text-brand-ink transition-all disabled:opacity-50"
                        >
                          Ship
                        </button>
                        <button 
                          onClick={() => handleOrderStatusUpdate(order.id, 'delivered')}
                          disabled={order.status === 'delivered'}
                          className="flex-1 lg:flex-none px-6 py-2.5 text-[10px] uppercase tracking-widest font-black bg-green-500 text-white rounded-xl hover:scale-105 transition-transform disabled:opacity-50"
                        >
                          Deliver
                        </button>
                        <button 
                           onClick={() => handleOrderStatusUpdate(order.id, 'cancelled')}
                           className="flex-1 lg:flex-none px-6 py-2.5 text-[10px] uppercase tracking-widest font-black border border-brand-ink/10 rounded-xl hover:bg-red-50 text-red-500"
                        >
                          Cancel
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            ) : tab === 'transactions' ? (
              <div className="space-y-6 text-left">
                <div className="bg-brand-ink text-brand-paper p-6 rounded-2xl border border-white/5 space-y-2 mb-6">
                  <h3 className="text-sm uppercase tracking-widest font-black text-brand-gold">💰 SaaS Subscription & Ad Fee Settlements</h3>
                  <p className="text-xs opacity-70 leading-relaxed">
                    Review incoming MTN/Airtel references, EFT bank transfers, and Flutterwave direct MoMo pings. Verify receipts to immediately green-flag vendor storefront feeds.
                  </p>
                </div>
                
                <div className="bg-white rounded-2xl border border-brand-ink/5 overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-brand-ink/5 text-[10px] uppercase font-black tracking-widest text-brand-ink/65 border-b border-brand-ink/5">
                          <th className="p-4">Vendor</th>
                          <th className="p-4">Method</th>
                          <th className="p-4">Reference</th>
                          <th className="p-4">Amt Due</th>
                          <th className="p-4">Period</th>
                          <th className="p-4">Settlement</th>
                          <th className="p-4 text-right">Approve / Decline</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-ink/[0.03] text-xs">
                        {registrations.filter(r => r.status === 'approved').map(reg => {
                          const isWithinTrial = (() => {
                            const createdVal = reg.createdAt && reg.createdAt.toDate ? reg.createdAt.toDate() : (reg.createdAt ? new Date(reg.createdAt) : null);
                            if (!createdVal) return false;
                            return (new Date().getTime() - createdVal.getTime()) < (30 * 24 * 60 * 60 * 1000);
                          })();

                          return (
                            <tr key={reg.id} className="hover:bg-brand-ink/[0.01] transition-all">
                              <td className="p-4">
                                <div className="font-bold">{reg.businessName}</div>
                                <div className="text-[10px] opacity-50 uppercase tracking-wider">{reg.category}</div>
                              </td>
                              <td className="p-4">
                                <span className="font-semibold uppercase text-[10px] bg-brand-ink/5 px-2 py-0.5 rounded border border-brand-ink/5">
                                  {reg.renewalMethod || (reg.paymentRef ? 'Manual Receipt' : 'None')}
                                </span>
                              </td>
                              <td className="p-4">
                                {reg.paymentRef ? (
                                  <span className="font-mono bg-black/10 px-2 py-0.5 rounded font-black text-brand-ink select-all">
                                    {reg.paymentRef}
                                  </span>
                                ) : (
                                  <span className="opacity-40 italic">No proof loaded</span>
                                )}
                              </td>
                              <td className="p-4 font-extrabold text-brand-gold">
                                ZMW {reg.totalAdFee || 1000}
                              </td>
                              <td className="p-4">
                                {isWithinTrial ? (
                                  <span className="text-green-600 font-extrabold uppercase text-[10px]">1st Mo Free Trial</span>
                                ) : (
                                  <span className="text-brand-ink font-bold uppercase text-[10px]">Monthly Recurring</span>
                                )}
                              </td>
                              <td className="p-4">
                                {reg.isMonthlyPaid ? (
                                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-green-100 text-green-700 font-black uppercase text-[9px] rounded-full">
                                    <CheckCircle size={10} /> Verified
                                  </span>
                                ) : reg.paymentStatus === 'verification_pending' ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-yellow-100 text-yellow-700 font-black uppercase text-[9px] rounded-full animate-pulse">
                                    <Clock size={10} /> PND Verification
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-red-100 text-red-700 font-black uppercase text-[9px] rounded-full">
                                    ⚠️ Unpaid / Suspended
                                  </span>
                                )}
                              </td>
                              <td className="p-4 text-right">
                                {reg.paymentStatus === 'verification_pending' ? (
                                  <div className="inline-flex gap-2">
                                    <button 
                                      onClick={() => handleApprovePayment(reg.id)}
                                      className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white font-extrabold text-[8px] uppercase tracking-wider rounded-lg hover:scale-105 transition-all"
                                    >
                                      Approve
                                    </button>
                                    <button 
                                      onClick={() => handleRejectPayment(reg.id)}
                                      className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white font-extrabold text-[8px] uppercase tracking-wider rounded-lg hover:scale-105 transition-all"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                ) : reg.isMonthlyPaid ? (
                                  <button 
                                     onClick={() => handleRejectPayment(reg.id)}
                                     className="px-3 py-1 bg-gray-100 hover:bg-red-50 text-red-500 font-black text-[8px] uppercase tracking-wider rounded-lg border border-red-500/10 transition-all"
                                  >
                                     Mark Unpaid
                                  </button>
                                ) : (
                                  <button 
                                     onClick={() => handleApprovePayment(reg.id)}
                                     className="px-3 py-1 bg-brand-gold text-brand-ink font-black text-[8px] uppercase tracking-wider rounded-lg hover:scale-105 transition-transform"
                                  >
                                     Override to Paid
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveSettings} className="space-y-8 max-w-2xl text-left bg-white p-8 rounded-3xl border border-brand-ink/5 shadow-sm overflow-y-auto max-h-[55vh]">
                <div className="bg-brand-gold/10 p-4 rounded-xl border border-brand-gold/20 flex gap-3 text-brand-ink">
                  <Landmark className="shrink-0 text-brand-gold mt-0.5" size={18} />
                  <div>
                    <h4 className="text-xs uppercase tracking-wider font-extrabold text-brand-gold">Administrative Authority Active</h4>
                    <p className="text-[11px] opacity-80 leading-relaxed mt-1">
                      As the administrator & CEO of DLZM, changes made to these values are saved securely in Firestore and updated live across the Partner Dashboard & Registration screens instantly.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-black opacity-60">Receiving Bank Name</label>
                    <input 
                      required
                      type="text"
                      className="w-full px-4 py-3 bg-brand-ink/[0.03] border border-brand-ink/10 rounded-xl focus:outline-none focus:border-brand-gold font-medium text-xs text-brand-ink"
                      placeholder="e.g. FNB Zambia"
                      value={settingsForm.bankName}
                      onChange={(e) => setSettingsForm({ ...settingsForm, bankName: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-black opacity-60">Bank Account Number</label>
                    <input 
                      required
                      type="text"
                      className="w-full px-4 py-3 bg-brand-ink/[0.03] border border-brand-ink/10 rounded-xl focus:outline-none focus:border-brand-gold font-mono text-xs text-brand-ink tracking-wider"
                      placeholder="e.g. 5926922100189"
                      value={settingsForm.bankAccount}
                      onChange={(e) => setSettingsForm({ ...settingsForm, bankAccount: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] uppercase tracking-widest font-black opacity-60">Account Holder Name / Beneficiary</label>
                    <input 
                      required
                      type="text"
                      className="w-full px-4 py-3 bg-brand-ink/[0.03] border border-brand-ink/10 rounded-xl focus:outline-none focus:border-brand-gold font-medium text-xs text-brand-ink"
                      placeholder="e.g. Isaac D. Banda"
                      value={settingsForm.accountName}
                      onChange={(e) => setSettingsForm({ ...settingsForm, accountName: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-black opacity-60">MTN Merchant / USSD Code</label>
                    <input 
                      required
                      type="text"
                      className="w-full px-4 py-3 bg-brand-ink/[0.03] border border-brand-ink/10 rounded-xl focus:outline-none focus:border-brand-gold font-mono text-xs text-brand-ink"
                      placeholder="e.g. 0963098853"
                      value={settingsForm.mtnMomoCode}
                      onChange={(e) => setSettingsForm({ ...settingsForm, mtnMomoCode: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-black opacity-60">Airtel Money Phone Number</label>
                    <input 
                      required
                      type="text"
                      className="w-full px-4 py-3 bg-brand-ink/[0.03] border border-brand-ink/10 rounded-xl focus:outline-none focus:border-brand-gold font-mono text-xs text-brand-ink"
                      placeholder="e.g. +260 770 185858"
                      value={settingsForm.airtelNumber}
                      onChange={(e) => setSettingsForm({ ...settingsForm, airtelNumber: e.target.value })}
                    />
                  </div>
                </div>

                {/* Advanced Integration Keys & Live Secrets */}
                <div className="border border-brand-ink/10 rounded-[28px] p-8 bg-brand-ink/[0.02] space-y-6">
                  <div>
                    <h4 className="text-sm font-sans font-semibold tracking-tight text-brand-ink">Live API Integrations & Webhooks</h4>
                    <p className="text-[10px] text-brand-ink/60 mt-1">Configure your third-party keys. Settings entered below will securely synchronize and take effect instantly.</p>
                  </div>

                  <div className="space-y-4">
                    {/* Google Maps Configuration */}
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-black text-brand-gold">Google Maps Platform Key</label>
                      <input 
                        type="text"
                        className="w-full px-4 py-3 bg-white border border-brand-ink/10 rounded-xl focus:outline-none focus:border-brand-gold font-mono text-[11px] text-brand-ink"
                        placeholder="AIzaSy..."
                        value={settingsForm.googleMapsPlatformKey}
                        onChange={(e) => setSettingsForm({ ...settingsForm, googleMapsPlatformKey: e.target.value })}
                      />
                      <p className="text-[9px] text-brand-ink/50 leading-relaxed font-light">
                        Used to run interactive parcel navigation routes and nationwide location services.
                      </p>
                    </div>

                    <div className="h-[1px] bg-brand-ink/5 my-4" />

                    {/* Discord Webhook Configuration */}
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-black text-brand-gold">Discord Order Webhook URL</label>
                      <input 
                        type="url"
                        className="w-full px-4 py-3 bg-white border border-brand-ink/10 rounded-xl focus:outline-none focus:border-brand-gold font-mono text-[11px] text-brand-ink"
                        placeholder="https://discord.com/api/webhooks/..."
                        value={settingsForm.orderAlertWebhookUrl}
                        onChange={(e) => setSettingsForm({ ...settingsForm, orderAlertWebhookUrl: e.target.value })}
                      />
                      <p className="text-[9px] text-brand-ink/50 leading-relaxed font-light">
                        Webhooks instantly push live sales notifications with receipt totals directly into your team discord chat channels.
                      </p>
                    </div>

                    <div className="h-[1px] bg-brand-ink/5 my-4" />

                    {/* Twilio SMS Configuration */}
                    <div className="space-y-4">
                      <span className="text-[10px] uppercase tracking-widest font-black block text-brand-gold">Twilio SMS Configuration (Optional)</span>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[9px] uppercase tracking-widest font-black opacity-50">Account SID</label>
                          <input 
                            type="text"
                            className="w-full px-4 py-3 bg-white border border-brand-ink/10 rounded-xl focus:outline-none focus:border-brand-gold font-mono text-[11px]"
                            placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxx"
                            value={settingsForm.twilioAccountSid}
                            onChange={(e) => setSettingsForm({ ...settingsForm, twilioAccountSid: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[9px] uppercase tracking-widest font-black opacity-50">Auth Token</label>
                          <input 
                            type="password"
                            className="w-full px-4 py-3 bg-white border border-brand-ink/10 rounded-xl focus:outline-none focus:border-brand-gold font-mono text-[11px]"
                            placeholder="••••••••••••••••••••••••"
                            value={settingsForm.twilioAuthToken}
                            onChange={(e) => setSettingsForm({ ...settingsForm, twilioAuthToken: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[9px] uppercase tracking-widest font-black opacity-50">From Sender Number</label>
                          <input 
                            type="text"
                            className="w-full px-4 py-3 bg-white border border-brand-ink/10 rounded-xl focus:outline-none focus:border-brand-gold font-mono text-[11px]"
                            placeholder="e.g. +1234567890"
                            value={settingsForm.twilioFromNumber}
                            onChange={(e) => setSettingsForm({ ...settingsForm, twilioFromNumber: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[9px] uppercase tracking-widest font-black opacity-50">Merchant Copy Recipient</label>
                          <input 
                            type="text"
                            className="w-full px-4 py-3 bg-white border border-brand-ink/10 rounded-xl focus:outline-none focus:border-brand-gold font-mono text-[11px]"
                            placeholder="e.g. +260770185858"
                            value={settingsForm.twilioToNumber}
                            onChange={(e) => setSettingsForm({ ...settingsForm, twilioToNumber: e.target.value })}
                          />
                        </div>
                      </div>
                      <p className="text-[9px] text-brand-ink/50 leading-relaxed font-light">
                        Used to automatically compose and dispatch SMS updates to buyers when purchases clear.
                      </p>
                    </div>

                  </div>
                </div>

                {/* Custom Domain & Deployment Setup (Go Live Guide) */}
                <div className="border border-brand-ink/10 rounded-3xl p-6 bg-brand-gold/[0.03] space-y-4">
                  <div className="flex items-center gap-2">
                    <Globe className="text-brand-gold animate-pulse" size={18} />
                    <h4 className="text-xs font-black uppercase tracking-widest text-brand-ink">Custom Domain & Production Deployment</h4>
                  </div>
                  <p className="text-[10px] text-brand-ink/65 leading-relaxed">
                    To connect your custom domain (<span className="font-semibold text-brand-gold font-sans underline">www.dreamlightzambia.com</span>) and secure direct transactions under your official brand name, point your domain registrar records to our live Cloud Run deployment:
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-[10px]">
                    <div className="p-3 bg-brand-ink/[0.02] rounded-xl border border-brand-ink/5">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-brand-gold block mb-1">Record 1: CNAME</span>
                      <div className="flex justify-between">
                        <span className="opacity-50">Host / Name:</span>
                        <span className="font-bold">www</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-50">Target Value:</span>
                        <span className="font-bold text-right selection:bg-brand-gold/35 text-brand-gold">ghs.googlehosted.com</span>
                      </div>
                    </div>

                    <div className="p-3 bg-brand-ink/[0.02] rounded-xl border border-brand-ink/5">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-brand-gold block mb-1">Record 2: ALIAS / ANAME</span>
                      <div className="flex justify-between">
                        <span className="opacity-50">Host / Name:</span>
                        <span className="font-bold">@ (Apex)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-50">Target Value:</span>
                        <span className="font-bold text-right text-brand-ink">216.239.32.21</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 flex gap-2.5 text-emerald-800 text-[10px] font-sans">
                    <ShieldCheck size={16} className="shrink-0 text-emerald-600 mt-0.5" />
                    <div className="space-y-1">
                      <span className="font-extrabold uppercase text-[9px] tracking-wide text-emerald-900 block">Cloud Run Container Active</span>
                      <p className="opacity-80 leading-relaxed">
                        Automatic SSL encryption active. The deployment environment is fully built, compiled, and auto-scaled down to zero when idle for ultra-low operations overhead.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-4 border-t border-brand-ink/5">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-8 py-4 bg-brand-ink text-brand-paper rounded-xl text-xs uppercase tracking-widest font-black hover:bg-brand-gold hover:text-brand-ink transition-all disabled:opacity-50"
                  >
                    {savingSettings ? 'Publishing Routes...' : 'Publish New Payout Routes'}
                  </button>

                  <AnimatePresence>
                    {settingsSuccess && (
                      <motion.span 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        className="text-[10px] font-black uppercase text-green-600 tracking-wider flex items-center gap-1 font-mono"
                      >
                        <CheckCircle size={14} /> LIVE ACCOUNTS UPDATED SUCCESSFULLY!
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </form>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
