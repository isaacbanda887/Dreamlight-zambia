import { motion, AnimatePresence } from 'motion/react';
import { X, User, Package, MapPin, Phone, LogOut, Loader2, Save, Truck, Plus, Trash2, Heart, ShoppingBag } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useCart } from '../CartContext';
import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../firebase';
import { Order, SavedAddress, Product } from '../types';
import { PRODUCTS } from '../constants';
import { formatZMW, getOptimizedImageUrl } from '../utils';
import ParcelTracker from './ParcelTracker';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ProfileModal({ isOpen, onClose }: ProfileModalProps) {
  const { profile, updateProfile, logOut, toggleWishlist } = useAuth();
  const { addToCart } = useCart();
  const [activeTab, setActiveTab] = useState<'info' | 'addresses' | 'orders' | 'wishlist'>('info');
  const [isSaving, setIsSaving] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [dbProducts, setDbProducts] = useState<Product[]>([]);

  // Real-time notification for order status updates
  const [notifications, setNotifications] = useState<{ id: string; orderId: string; status: string; itemsSummary: string }[]>([]);
  const prevStatuses = useRef<Record<string, string>>({});
  const isFirstLoad = useRef(true);
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [newAddrData, setNewAddrData] = useState({
    name: '',
    addressLine: '',
    city: 'Lusaka',
    isDefault: false
  });

  const [formData, setFormData] = useState({
    fullName: profile?.fullName || '',
    phoneNumber: profile?.phoneNumber || '',
    address: profile?.address || '',
    city: profile?.city || '',
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({
        fullName: profile?.fullName || '',
        phoneNumber: profile?.phoneNumber || '',
        address: profile?.address || '',
        city: profile?.city || '',
      });
    }
  }, [isOpen, profile]);

  // Load vendor products in real time to resolve wishlist titles and details
  useEffect(() => {
    if (!isOpen) return;
    const qProds = query(collection(db, 'vendor_products'));
    const unsubscribe = onSnapshot(qProds, (snapshot) => {
      setDbProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'vendor_products');
    });
    return () => unsubscribe();
  }, [isOpen]);

  // Real-time Firestore onSnapshot listener for tracking orders & status changes
  useEffect(() => {
    if (!isOpen || !profile?.uid) return;

    setLoadingOrders(true);
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', profile.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Order[];

      setOrders(ordersData);
      setLoadingOrders(false);

      // Track status transitions
      ordersData.forEach(order => {
        const prevStatus = prevStatuses.current[order.id];

        // Notify if status transitions to shipped or delivered
        if (!isFirstLoad.current && prevStatus && prevStatus !== order.status) {
          if (order.status === 'shipped' || order.status === 'delivered') {
            const itemsSummary = order.items.map(i => `${i.name}`).join(', ');
            const newNotif = {
              id: `${order.id}-${order.status}-${Date.now()}`,
              orderId: order.id,
              status: order.status,
              itemsSummary
            };
            setNotifications(prev => [newNotif, ...prev]);
          }
        }

        // Cache state value
        prevStatuses.current[order.id] = order.status;
      });

      isFirstLoad.current = false;
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'orders');
      setLoadingOrders(false);
    });

    return () => {
      unsubscribe();
      // Reset first load when closing the modal
      isFirstLoad.current = true;
    };
  }, [isOpen, profile?.uid]);

  const handleAddAddress = async () => {
    if (!newAddrData.name || !newAddrData.addressLine || !newAddrData.city) {
      alert("Please fill in all address components.");
      return;
    }

    const currentSaved = profile?.savedAddresses || [];
    const makeDefault = newAddrData.isDefault || currentSaved.length === 0;

    const newAddr: SavedAddress = {
      id: Date.now().toString(),
      name: newAddrData.name,
      addressLine: newAddrData.addressLine,
      city: newAddrData.city,
      isDefault: makeDefault
    };

    let updatedList = [...currentSaved];
    if (makeDefault) {
      updatedList = updatedList.map(a => ({ ...a, isDefault: false }));
    }
    updatedList.push(newAddr);

    const updatePayload: any = { savedAddresses: updatedList };
    if (makeDefault) {
      updatePayload.address = newAddr.addressLine;
      updatePayload.city = newAddr.city;
    }

    try {
      await updateProfile(updatePayload);
      setShowAddForm(false);
      setNewAddrData({ name: '', addressLine: '', city: 'Lusaka', isDefault: false });
    } catch (e) {
      console.error(e);
      alert("Failed to save address.");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const currentSaved = profile?.savedAddresses || [];
    const deleting = currentSaved.find(a => a.id === id);
    let updatedList = currentSaved.filter(a => a.id !== id);

    const updatePayload: any = { savedAddresses: updatedList };
    if (deleting?.isDefault && updatedList.length > 0) {
      updatedList[0].isDefault = true;
      updatePayload.address = updatedList[0].addressLine;
      updatePayload.city = updatedList[0].city;
    }

    try {
      await updateProfile(updatePayload);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    const currentSaved = profile?.savedAddresses || [];
    const updatedList = currentSaved.map(a => ({
      ...a,
      isDefault: a.id === id
    }));
    const target = updatedList.find(a => a.id === id);

    const updatePayload: any = { 
      savedAddresses: updatedList,
      address: target?.addressLine || '',
      city: target?.city || ''
    };

    try {
      await updateProfile(updatePayload);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateProfile(formData);
    } catch (error) {
      console.error("Update profile error:", error);
      alert("Failed to update profile.");
    } finally {
      setIsSaving(false);
    }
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
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[150]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl max-h-[90vh] bg-brand-paper shadow-2xl z-[151] rounded-[2.5rem] overflow-hidden flex flex-col"
          >
            <div className="p-8 border-b border-brand-ink/10 flex justify-between items-center bg-brand-ink text-brand-paper">
              <div>
                <h2 className="text-3xl font-serif">Elite Profile</h2>
                <p className="text-[10px] uppercase tracking-[0.2em] opacity-60">Member of Dream Light Zambia</p>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex border-b border-brand-ink/10">
              <button 
                onClick={() => setActiveTab('info')}
                className={`flex-1 py-4 text-[10px] uppercase tracking-widest font-black transition-all ${
                  activeTab === 'info' ? 'bg-brand-ink text-brand-paper' : 'hover:bg-brand-ink/5'
                }`}
              >
                Personal Info
              </button>
              <button 
                onClick={() => setActiveTab('addresses')}
                className={`flex-1 py-4 text-[10px] uppercase tracking-widest font-black transition-all ${
                  activeTab === 'addresses' ? 'bg-brand-ink text-brand-paper' : 'hover:bg-brand-ink/5'
                }`}
              >
                Saved Addresses
              </button>
              <button 
                onClick={() => setActiveTab('orders')}
                className={`flex-1 py-4 text-[10px] uppercase tracking-widest font-black transition-all ${
                  activeTab === 'orders' ? 'bg-brand-ink text-brand-paper' : 'hover:bg-brand-ink/5'
                }`}
              >
                Order History
              </button>
              <button 
                onClick={() => setActiveTab('wishlist')}
                className={`flex-1 py-4 text-[10px] uppercase tracking-widest font-black transition-all ${
                  activeTab === 'wishlist' ? 'bg-brand-ink text-brand-paper' : 'hover:bg-brand-ink/5'
                }`}
              >
                Wishlist
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8">
              {activeTab === 'info' ? (
                <form onSubmit={handleSave} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-brand-ink/80">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-gold" size={16} />
                        <input 
                          type="text" 
                          value={formData.fullName}
                          onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                          className="w-full bg-brand-ink/5 border border-brand-ink/10 rounded-xl py-4 pl-12 pr-4 text-sm focus:outline-none focus:border-brand-gold transition-colors"
                          placeholder="Your Name"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-brand-ink/80">Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-gold" size={16} />
                        <input 
                          type="tel" 
                          value={formData.phoneNumber}
                          onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
                          className="w-full bg-brand-ink/5 border border-brand-ink/10 rounded-xl py-4 pl-12 pr-4 text-sm focus:outline-none focus:border-brand-gold transition-colors"
                          placeholder="+260 9xx xxx xxx"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-bold text-brand-ink/80">Delivery Address</label>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-4 text-brand-gold" size={16} />
                      <textarea 
                        value={formData.address}
                        onChange={(e) => setFormData({...formData, address: e.target.value})}
                        className="w-full bg-brand-ink/5 border border-brand-ink/10 rounded-xl py-4 pl-12 pr-4 text-sm focus:outline-none focus:border-brand-gold transition-colors min-h-[100px]"
                        placeholder="House number, Street name, Area"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-bold text-brand-ink/80">City</label>
                    <input 
                      type="text" 
                      value={formData.city}
                      onChange={(e) => setFormData({...formData, city: e.target.value})}
                      className="w-full bg-brand-ink/5 border border-brand-ink/10 rounded-xl py-4 px-4 text-sm focus:outline-none focus:border-brand-gold transition-colors"
                      placeholder="e.g. Lusaka"
                      required
                    />
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button 
                      type="submit"
                      disabled={isSaving}
                      className="flex-1 bg-brand-gold text-brand-ink py-4 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:scale-[1.02] transition-all disabled:opacity-50"
                    >
                      {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                      Update Profile
                    </button>
                    <button 
                      type="button"
                      onClick={() => {
                        logOut();
                        onClose();
                      }}
                      className="bg-red-500/10 text-red-500 px-6 py-4 rounded-xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-red-500 hover:text-white transition-all"
                    >
                      <LogOut size={16} />
                      Sign Out
                    </button>
                  </div>
                </form>
              ) : activeTab === 'addresses' ? (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-xl font-serif">Saved Addresses</h3>
                      <p className="text-xs text-brand-ink/60">Manage your shipping and delivery destinations across Zambia.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddForm(!showAddForm)}
                      className="bg-brand-ink text-brand-paper px-4 py-2.5 rounded-xl text-[9px] uppercase tracking-widest font-black flex items-center gap-1 hover:bg-brand-gold hover:text-brand-ink transition-all"
                    >
                      <Plus size={12} />
                      {showAddForm ? 'Cancel' : 'Add New'}
                    </button>
                  </div>

                  {showAddForm && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-5 border border-brand-gold/30 bg-brand-gold/5 rounded-2xl space-y-4"
                    >
                      <h4 className="text-xs uppercase tracking-widest font-bold text-brand-gold">New Address Details</h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase tracking-widest font-bold opacity-60">Label Name</label>
                          <input 
                            type="text"
                            placeholder="e.g. Home, Office"
                            className="w-full bg-brand-paper border border-brand-ink/10 rounded-lg py-2.5 px-3 text-xs focus:ring-1 focus:ring-brand-gold focus:outline-none transition-all"
                            value={newAddrData.name}
                            onChange={(e) => setNewAddrData({...newAddrData, name: e.target.value})}
                          />
                        </div>
                        <div className="space-y-1 md:col-span-2">
                          <label className="text-[9px] uppercase tracking-widest font-bold opacity-60">Full Shipping Address</label>
                          <input 
                            type="text"
                            placeholder="Plot number, street name, area/suburb"
                            className="w-full bg-brand-paper border border-brand-ink/10 rounded-lg py-2.5 px-3 text-xs focus:ring-1 focus:ring-brand-gold focus:outline-none transition-all"
                            value={newAddrData.addressLine}
                            onChange={(e) => setNewAddrData({...newAddrData, addressLine: e.target.value})}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase tracking-widest font-bold opacity-60">City</label>
                          <input 
                            type="text"
                            placeholder="e.g. Lusaka, Ndola"
                            className="w-full bg-brand-paper border border-brand-ink/10 rounded-lg py-2.5 px-3 text-xs focus:ring-1 focus:ring-brand-gold focus:outline-none transition-all"
                            value={newAddrData.city}
                            onChange={(e) => setNewAddrData({...newAddrData, city: e.target.value})}
                          />
                        </div>
                        <div className="flex items-center h-full pt-4">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input 
                              type="checkbox"
                              checked={newAddrData.isDefault}
                              onChange={(e) => setNewAddrData({...newAddrData, isDefault: e.target.checked})}
                              className="accent-brand-gold rounded border-brand-ink/20 focus:ring-brand-gold"
                            />
                            <span className="text-[10px] uppercase tracking-widest font-bold opacity-75">Set as default delivery address</span>
                          </label>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddAddress}
                        className="w-full bg-brand-ink text-brand-paper py-3 rounded-lg text-[9px] uppercase tracking-widest font-black hover:bg-brand-gold hover:text-brand-ink transition-all flex items-center justify-center gap-1"
                      >
                        Save Address to Profile
                      </button>
                    </motion.div>
                  )}

                  <div className="space-y-4">
                    {!(profile?.savedAddresses) || profile.savedAddresses.length === 0 ? (
                      <div className="p-8 border border-dashed border-brand-ink/10 rounded-2xl text-center text-brand-ink/40">
                        <p className="font-serif italic">No secondary saved addresses yet.</p>
                        <p className="text-[10px] mt-1 uppercase tracking-widest">Adding addresses speeds up your premium checkout.</p>
                      </div>
                    ) : (
                      profile.savedAddresses.map((addr) => (
                        <div 
                          key={addr.id} 
                          className={`p-5 rounded-2xl border flex justify-between items-start transition-all ${
                            addr.isDefault 
                              ? 'border-brand-gold bg-brand-gold/5' 
                              : 'border-brand-ink/10 hover:border-brand-gold/30 bg-transparent'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs uppercase tracking-wider">{addr.name}</span>
                              {addr.isDefault && (
                                <span className="bg-brand-gold text-brand-ink text-[7px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-light text-brand-ink/80">{addr.addressLine}</p>
                            <p className="text-xs text-brand-ink/60 font-semibold uppercase tracking-wider">{addr.city}</p>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            {!addr.isDefault && (
                              <button
                                type="button"
                                onClick={() => handleSetDefaultAddress(addr.id)}
                                className="text-[9px] uppercase tracking-widest font-black text-brand-gold hover:underline"
                              >
                                Set default
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteAddress(addr.id)}
                              className="p-1 px-2 hover:bg-red-50 text-brand-ink/40 hover:text-red-500 rounded-lg transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : activeTab === 'orders' ? (
                <div className="space-y-6">
                  {loadingOrders ? (
                    <div className="py-20 flex justify-center">
                      <Loader2 size={32} className="animate-spin text-brand-gold" />
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="py-20 text-center opacity-40">
                      <Package size={48} className="mx-auto mb-4" />
                      <p className="font-serif italic text-lg">No orders yet</p>
                      <button 
                        onClick={onClose}
                        className="mt-4 text-[10px] uppercase tracking-widest underline underline-offset-4"
                      >
                        Start Exploring Collection
                      </button>
                    </div>
                  ) : (
                    orders.map((order) => {
                      const isShipped = order.status === 'shipped';
                      return (
                        <motion.div 
                          key={order.id} 
                          animate={isShipped ? { 
                            borderColor: ["rgba(197, 160, 89, 0.2)", "rgba(197, 160, 89, 0.9)", "rgba(197, 160, 89, 0.2)"],
                            boxShadow: [
                              "0 0 0px rgba(197, 160, 89, 0)", 
                              "0 0 12px rgba(197, 160, 89, 0.15)", 
                              "0 0 0px rgba(197, 160, 89, 0)"
                            ]
                          } : {}}
                          transition={isShipped ? { 
                            duration: 2.5, 
                            repeat: Infinity, 
                            ease: "easeInOut" 
                          } : {}}
                          className={`border rounded-2xl p-6 transition-all duration-300 ${
                            isShipped 
                              ? 'border-brand-gold bg-brand-gold/[0.02]' 
                              : 'border-brand-ink/10 hover:border-brand-gold'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <p className="text-[10px] uppercase tracking-widest font-bold opacity-40">Order ID: {order.id.slice(0, 8)}</p>
                              <p className="text-sm font-serif">{new Date(order.createdAt?.toDate()).toLocaleDateString('en-ZM', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-widest font-black ${
                              order.status === 'delivered' ? 'bg-green-500/10 text-green-500' : 
                              order.status === 'processing' ? 'bg-blue-500/10 text-blue-500' :
                              order.status === 'shipped' ? 'bg-amber-500/10 text-amber-500 ring-1 ring-amber-500/30' :
                              'bg-brand-gold/10 text-brand-gold'
                            }`}>
                              {order.status}
                            </span>
                          </div>
                          <div className="space-y-2 mb-4">
                            {order.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between text-xs">
                                <span className="opacity-60">{item.name} x {item.quantity} {item.selectedSize && `(${item.selectedSize})`}</span>
                                <span className="font-medium">ZMW {item.price * item.quantity}</span>
                              </div>
                            ))}
                          </div>
                          <div className="flex justify-between items-end border-t border-brand-ink/5 pt-4">
                            <div className="flex items-center gap-4">
                              <div>
                                <p className="text-[8px] uppercase tracking-widest opacity-40">Total Amount</p>
                                <p className="text-xl font-sans font-bold text-brand-gold">ZMW {order.totalAmount}</p>
                              </div>
                              {order.status !== 'delivered' && (
                                <button 
                                  onClick={() => setTrackingOrder(order)}
                                  className="bg-brand-ink text-brand-paper px-4 py-2 rounded-lg text-[8px] uppercase tracking-widest font-black flex items-center gap-2 hover:bg-brand-gold hover:text-brand-ink transition-all animate-none"
                                >
                                  <Truck size={12} className={isShipped ? 'animate-bounce' : ''} />
                                  Track Parcel
                                </button>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="text-[8px] uppercase tracking-widest opacity-40">Shipping to</p>
                              <p className="text-[10px] opacity-60 line-clamp-1">{order.address}</p>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-xl font-serif text-brand-ink">My Wishlist</h3>
                      <p className="text-xs text-brand-ink/60">Manage and explore your saved products.</p>
                    </div>
                  </div>

                  {([...PRODUCTS, ...dbProducts].filter(item => profile?.wishlist?.includes(item.id)).length === 0) ? (
                    <div className="py-20 text-center opacity-45 flex flex-col items-center justify-center border border-dashed border-brand-ink/10 rounded-2xl">
                      <Heart size={44} className="text-brand-ink/20 mb-4 animate-pulse" />
                      <p className="font-serif italic text-lg">Your wishlist is empty</p>
                      <p className="text-[10px] uppercase tracking-widest mt-1">Tap the heart on any masterpiece to save it here</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {[...PRODUCTS, ...dbProducts]
                        .filter(item => profile?.wishlist?.includes(item.id))
                        .map((item) => (
                          <div 
                            key={item.id} 
                            className="flex gap-4 p-4 border border-brand-ink/10 rounded-2xl hover:border-brand-gold/50 bg-white/50 backdrop-blur-sm transition-all group items-center"
                          >
                            <div className="w-20 h-24 rounded-xl overflow-hidden bg-brand-ink/5 shrink-0">
                              <img 
                                src={getOptimizedImageUrl(item.image)} 
                                alt={item.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-[8px] uppercase tracking-widest font-bold text-brand-gold">
                                {item.category}
                              </span>
                              <h4 className="font-serif text-sm text-brand-ink truncate">{item.name}</h4>
                              {item.brand && (
                                <p className="text-[9px] text-brand-ink/40 uppercase tracking-wider font-mono truncate">{item.brand}</p>
                              )}
                              <span className="font-sans text-xs font-semibold text-brand-ink/80 block mt-1">
                                {formatZMW(item.price)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  addToCart(item, item.sizes?.[0] || 'N/A');
                                }}
                                className="px-4 py-2 bg-brand-ink text-brand-paper hover:bg-brand-gold hover:text-brand-ink rounded-lg text-[9px] uppercase tracking-widest font-black transition-all flex items-center gap-1 shrink-0"
                              >
                                <ShoppingBag size={12} />
                                Add To Cart
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleWishlist(item.id)}
                                className="p-2 hover:bg-red-50 text-red-500 rounded-lg transition-colors border border-transparent hover:border-red-500/10 shrink-0"
                                title="Remove from wishlist"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            
            <div className="p-6 bg-brand-ink/5 text-center">
              <p className="text-[10px] text-brand-ink/40">
                Securely managed by Isaac Banda & Dream Light Zambia
              </p>
            </div>
          </motion.div>

          {/* Real-time Order Update Notifications */}
          <div className="fixed top-6 right-6 z-[200] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
            <AnimatePresence>
              {notifications.map((notif) => (
                <motion.div
                  key={notif.id}
                  initial={{ opacity: 0, y: -20, scale: 0.9, x: 50 }}
                  animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9, x: 50 }}
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  className="pointer-events-auto bg-brand-ink text-brand-paper border border-brand-gold/30 shadow-2xl rounded-[20px] p-4 flex gap-4 items-start relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-brand-gold/5 to-transparent pointer-events-none" />
                  
                  <div className="bg-brand-gold text-brand-ink p-2 rounded-xl shrink-0 flex items-center justify-center">
                    <Truck size={16} className={notif.status === 'shipped' ? 'animate-bounce' : ''} />
                  </div>
                  
                  <div className="flex-1 pr-6 z-10">
                    <p className="text-[8px] font-mono text-brand-gold uppercase tracking-[0.2em] font-black">
                      Order Status Update
                    </p>
                    <h4 className="font-serif text-xs font-bold capitalize mt-0.5">
                      Your Order is {notif.status}!
                    </h4>
                    <p className="text-[10px] opacity-80 mt-1 line-clamp-1 font-sans">
                      {notif.itemsSummary || 'Items'}
                    </p>
                    <p className="text-[8px] font-mono opacity-40 mt-1 uppercase leading-none">
                      ID: {notif.orderId.slice(0, 8)}
                    </p>
                  </div>
                  
                  <button
                    onClick={() => setNotifications(prev => prev.filter(n => n.id !== notif.id))}
                    className="absolute right-3 top-3 p-1 text-brand-paper/40 hover:text-brand-paper hover:bg-white/10 rounded-full transition-colors z-10"
                  >
                    <X size={12} />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {trackingOrder && (
            <ParcelTracker 
              orderId={trackingOrder.id}
              destinationAddress={trackingOrder.address}
              destinationCity={trackingOrder.city}
              onClose={() => setTrackingOrder(null)}
            />
          )}
        </>
      )}
    </AnimatePresence>
  );
}
