import { motion, AnimatePresence } from 'motion/react';
import { X, Trash2, ShoppingBag, Loader2, CheckCircle2, ChevronLeft, CreditCard, Wallet, Smartphone, ShieldCheck, AlertCircle } from 'lucide-react';
import { useCart } from '../CartContext';
import { useAuth } from '../AuthContext';
import { useState, useEffect } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { usePaymentSettings } from '../usePaymentSettings';
import PaymentProcessor from './PaymentProcessor';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

type CheckoutStep = 'review' | 'payment_selection' | 'momo_form' | 'momo_processing' | 'momo_success';

export default function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const { cart, removeFromCart, totalPrice, clearCart } = useCart();
  const { user, profile } = useAuth();
  const { settings } = usePaymentSettings();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');

  // Local Payment Gateway State
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>('review');
  const [momoProvider, setMomoProvider] = useState<'MTN Mobile Money' | 'Airtel Money' | 'Zamtel Kwacha'>('MTN Mobile Money');
  const [momoPhone, setMomoPhone] = useState('');
  const [momoRef, setMomoRef] = useState('');
  const [momoErrorMessage, setMomoErrorMessage] = useState('');
  const [countdown, setCountdown] = useState(15);

  const activeAddresses = profile?.savedAddresses || [];
  const defaultAddr = activeAddresses.find(a => a.isDefault) || activeAddresses[0];

  useEffect(() => {
    if (defaultAddr && !selectedAddressId) {
      setSelectedAddressId(defaultAddr.id);
    }
  }, [defaultAddr, selectedAddressId]);

  useEffect(() => {
    if (profile?.phoneNumber && !momoPhone) {
      setMomoPhone(profile.phoneNumber);
    }
  }, [profile, momoPhone]);

  // Handle live countdown when USSD simulation runs
  useEffect(() => {
    let timer: any;
    if (checkoutStep === 'momo_processing' && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [checkoutStep, countdown]);

  const handleStepTransition = (step: CheckoutStep) => {
    if (step === 'payment_selection') {
      if (!user) {
        alert("Please log in or register to place an order.");
        return;
      }
      if (!profile?.address || !profile?.phoneNumber) {
        alert("Please complete your profile with address and phone number before checkout.");
        return;
      }
    }
    setCheckoutStep(step);
    setMomoErrorMessage('');
  };

  // 1. Direct Cash on Delivery Option
  const handleCashCheckout = async () => {
    setIsCheckingOut(true);
    try {
      const activeSavedAddress = activeAddresses.find(a => a.id === selectedAddressId);
      const shippingAddress = activeSavedAddress ? activeSavedAddress.addressLine : profile?.address;
      const shippingCity = activeSavedAddress ? activeSavedAddress.city : (profile?.city || 'Lusaka');

      const orderData = {
        userId: user?.uid,
        items: cart,
        totalAmount: totalPrice,
        status: 'pending',
        paymentMethod: 'cash_on_delivery',
        address: shippingAddress,
        city: shippingCity,
        phoneNumber: profile?.phoneNumber || momoPhone,
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, 'orders'), orderData);
      clearCart();
      setOrderComplete(true);
      setTimeout(() => {
        setOrderComplete(false);
        setCheckoutStep('review');
        onClose();
      }, 3000);
    } catch (error) {
      console.error("Cash Checkout error:", error);
      alert("Failed to place order. Please try again.");
    } finally {
      setIsCheckingOut(false);
    }
  };

  // 2. Automated Zambian Mobile Money USSD Gateway Simulation
  const handleMomoCheckout = async () => {
    setMomoErrorMessage('');

    const cleanPhone = momoPhone.replace(/[\s\-\+]/g, "");
    const isZambianNum = /^(260|0)(97|96|95|77|76|75)\d{7}$/.test(cleanPhone);
    if (!isZambianNum) {
      setMomoErrorMessage("Invalid Zambian Operator code. Must begin with 097, 096, 095, 077, 076, or 075.");
      return;
    }

    setCheckoutStep('momo_processing');
    setCountdown(15);

    try {
      const response = await fetch('/api/pay-mobile-money', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: momoPhone,
          provider: momoProvider,
          amount: totalPrice,
          itemsCount: cart.length
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "A connection timeout or restriction blocked the payment push channel.");
      }

      const activeSavedAddress = activeAddresses.find(a => a.id === selectedAddressId);
      const shippingAddress = activeSavedAddress ? activeSavedAddress.addressLine : profile?.address;
      const shippingCity = activeSavedAddress ? activeSavedAddress.city : (profile?.city || 'Lusaka');

      // Sync successfully paid orders with Firestore
      const orderData = {
        userId: user?.uid,
        items: cart,
        totalAmount: totalPrice,
        status: 'paid', // Instant complete!
        paymentMethod: 'mobile_money',
        momoOperator: momoProvider,
        momoPhone: momoPhone,
        momoReference: data.transactionId,
        address: shippingAddress,
        city: shippingCity,
        phoneNumber: profile?.phoneNumber || momoPhone,
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, 'orders'), orderData);
      setMomoRef(data.transactionId);
      clearCart();
      setCheckoutStep('momo_success');
    } catch (error: any) {
      console.error("Mobile Money Payment failure:", error);
      setMomoErrorMessage(error.message || "An unexpected network disruption happened. Please try again.");
      setCheckoutStep('momo_form');
    }
  };

  const handleReset = () => {
    setCheckoutStep('review');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
          />
          
          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-brand-paper shadow-2xl z-[101] flex flex-col text-left"
            id="cart-drawer"
          >
            {/* Header */}
            <div className="p-6 border-b border-brand-ink/10 flex justify-between items-center bg-brand-paper">
              <div className="flex items-center gap-2">
                {checkoutStep !== 'review' && checkoutStep !== 'momo_success' && (
                  <button 
                    onClick={() => {
                      if (checkoutStep === 'payment_selection') setCheckoutStep('review');
                      if (checkoutStep === 'momo_form') setCheckoutStep('payment_selection');
                    }}
                    className="p-1 hover:bg-brand-ink/5 rounded-full transition-colors mr-1"
                  >
                    <ChevronLeft size={20} />
                  </button>
                )}
                <h2 className="text-2xl font-serif">
                  {checkoutStep === 'review' && 'Your Bag'}
                  {checkoutStep === 'payment_selection' && 'Choose Payment'}
                  {checkoutStep === 'momo_form' && 'Mobile Money'}
                  {checkoutStep === 'momo_processing' && 'USSD Secure PIN'}
                  {checkoutStep === 'momo_success' && 'Secure Checkout'}
                </h2>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-brand-ink/5 rounded-full transition-colors">
                <X size={24} />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Order Complete - COD fallback */}
              {orderComplete && (
                <div className="h-full flex flex-col items-center justify-center text-center text-green-600 space-y-4">
                  <CheckCircle2 size={64} className="text-brand-gold animate-bounce" />
                  <h3 className="text-2xl font-serif">Order Confirmed!</h3>
                  <p className="text-xs text-brand-ink/60 max-w-xs leading-relaxed">
                    Thank you. Isaac Banda and the team are preparing your elite delivery. Please prepare correct change or swipe card upon receipt.
                  </p>
                </div>
              )}

              {/* Step 0: Standard Cart Review */}
              {checkoutStep === 'review' && !orderComplete && (
                cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                    <ShoppingBag size={64} className="mb-4" />
                    <p className="font-serif italic">Your bag is empty</p>
                    <button 
                      onClick={onClose}
                      className="mt-4 text-[10px] uppercase tracking-widest underline underline-offset-4"
                    >
                      Start Shopping
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {cart.map((item) => (
                      <div key={`${item.id}-${item.selectedSize}`} className="flex gap-4 group">
                        <div className="w-20 h-28 bg-gray-100 shrink-0 rounded-2xl overflow-hidden border border-brand-ink/5">
                          <img 
                            src={item.image} 
                            alt={item.name} 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="flex-1 flex flex-col justify-between py-1">
                          <div>
                            <h3 className="text-xs uppercase tracking-wide font-black text-brand-ink line-clamp-1">{item.name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <p className="text-[10px] uppercase tracking-widest text-brand-ink/40">Qty: {item.quantity}</p>
                              {item.selectedSize && (
                                <span className="text-[9px] font-black text-brand-gold bg-brand-gold/5 px-2 py-0.5 rounded border border-brand-gold/15">
                                  Size: {item.selectedSize}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex justify-between items-end">
                            <p className="text-xs font-sans font-black text-brand-gold">ZMW {item.price * item.quantity}</p>
                            <button 
                              onClick={() => removeFromCart(item.id, item.selectedSize)}
                              className="p-1 text-brand-ink/40 hover:text-red-500 transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {/* Step 1: Payment Method Chooser */}
              {checkoutStep === 'payment_selection' && (
                <div className="space-y-6 py-4">
                  <header className="space-y-1">
                    <span className="text-[10px] uppercase tracking-widest font-black text-brand-gold">Instant Settlement Gateway</span>
                    <h3 className="text-lg font-serif">Select Settlement Route</h3>
                    <p className="text-[10px] text-brand-ink/50 leading-relaxed">
                      All connections are secured over 256-bit grade verification.
                    </p>
                  </header>

                  <div className="space-y-4">
                    {/* COD / Cash Option */}
                    <button 
                      onClick={() => handleCashCheckout()}
                      className="w-full text-left p-6 rounded-3xl border-2 border-brand-ink/10 hover:border-brand-gold bg-white hover:bg-brand-gold/5 transition-all flex items-start gap-4"
                    >
                      <div className="p-3 rounded-full bg-brand-ink/5 text-brand-gold shrink-0">
                        <Wallet size={20} />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-xs font-black uppercase tracking-wider text-brand-ink">Cash on Delivery / Account Invoice</h4>
                        <p className="text-[10px] text-brand-ink/60 leading-normal">
                          Pay directly with cash, bank transfer, or swipe terminals upon physical verification of goods.
                        </p>
                      </div>
                    </button>

                    {/* Integrated Mobile Money Option */}
                    <button 
                      onClick={() => handleStepTransition('momo_form')}
                      className="w-full text-left p-6 rounded-3xl border-2 border-brand-gold bg-brand-gold/5 hover:bg-brand-gold/10 transition-all flex items-start gap-4 border-dashed relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 bg-brand-gold text-brand-paper text-[8px] uppercase tracking-widest font-black px-3 py-1 rounded-bl-xl">
                        Fast Gate
                      </div>
                      <div className="p-3 rounded-full bg-brand-gold text-brand-ink shrink-0">
                        <Smartphone size={20} />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-xs font-black uppercase tracking-wider text-brand-ink">Mobile Money (Airtel, MTN, Zamtel)</h4>
                        <p className="text-[10px] text-brand-ink/60 leading-normal">
                          Automatic USSD PIN-Push triggered down directly to your Zambian handset. Superb and instant.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2 & 3: Mobile Money Parameters Form & Interactive PIN push processing handled by PaymentProcessor */}
              {checkoutStep === 'momo_form' && (
                <div className="py-2" id="cart-drawer-momo-container">
                  <PaymentProcessor
                    amount={totalPrice}
                    itemsCount={cart.length}
                    initialPhone={profile?.phoneNumber || momoPhone}
                    onSuccess={async (res) => {
                      const activeSavedAddress = activeAddresses.find(a => a.id === selectedAddressId);
                      const shippingAddress = activeSavedAddress ? activeSavedAddress.addressLine : profile?.address;
                      const shippingCity = activeSavedAddress ? activeSavedAddress.city : (profile?.city || 'Lusaka');

                      const orderData = {
                        userId: user?.uid,
                        items: cart,
                        totalAmount: totalPrice,
                        status: 'paid', // Instant complete!
                        paymentMethod: 'mobile_money',
                        momoOperator: res.provider,
                        momoPhone: res.subscriberNumber,
                        momoReference: res.transactionId,
                        address: shippingAddress,
                        city: shippingCity,
                        phoneNumber: profile?.phoneNumber || res.subscriberNumber,
                        createdAt: serverTimestamp(),
                      };

                      try {
                        await addDoc(collection(db, 'orders'), orderData);
                        setMomoRef(res.transactionId);
                        setMomoPhone(res.subscriberNumber);
                        setMomoProvider(res.provider as any);
                        clearCart();
                        setCheckoutStep('momo_success');
                      } catch (err) {
                        console.error("Failed to persist momo transaction order:", err);
                      }
                    }}
                    onCancel={() => setCheckoutStep('payment_selection')}
                  />
                </div>
              )}

              {/* Step 4: Live Payment Successful with Receipt */}
              {checkoutStep === 'momo_success' && (
                <div className="space-y-6 py-4">
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 bg-emerald-500/10 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2">
                      <ShieldCheck size={36} />
                    </div>
                    <span className="text-[10px] uppercase tracking-[0.2em] font-black text-brand-gold">Payment Verified Securely</span>
                    <h3 className="text-2xl font-serif">Luxury Order Secured!</h3>
                  </div>

                  <div className="border border-brand-ink/10 rounded-3xl p-6 bg-white space-y-4 shadow-sm text-left">
                    <h4 className="text-[10px] uppercase tracking-widest font-black text-brand-ink/50 border-b border-brand-ink/5 pb-2">Electronic Settlement Voucher</h4>
                    
                    <div className="space-y-2 text-xs font-mono">
                      <div className="flex justify-between">
                        <span className="opacity-40 uppercase tracking-widest text-[9px]">Receipt Ref:</span>
                        <span className="font-bold text-right text-brand-ink select-all">{momoRef}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-40 uppercase tracking-widest text-[9px]">Operator:</span>
                        <span className="font-bold text-right text-brand-gold">{momoProvider}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-40 uppercase tracking-widest text-[9px]">Subscriber:</span>
                        <span className="font-bold text-right text-brand-ink">{momoPhone}</span>
                      </div>
                      <div className="flex justify-between border-t border-brand-ink/5 pt-2 text-sm font-sans">
                        <span className="font-bold uppercase tracking-widest text-[10px] text-brand-ink/60">Settled Amount:</span>
                        <span className="font-bold text-emerald-600 text-right">ZMW {totalPrice}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-emerald-50 text-emerald-800 text-[10px] rounded-xl leading-relaxed text-center font-bold">
                      A confirmation message has been dispatched. Our executive concierge team will reach out with transport schedules.
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Footer Control Panel */}
            {cart.length > 0 && !orderComplete && checkoutStep !== 'momo_form' && checkoutStep !== 'momo_processing' && checkoutStep !== 'momo_success' && (
              <div className="p-6 border-t border-brand-ink/10 bg-white">
                {checkoutStep === 'review' && activeAddresses.length > 0 && (
                  <div className="mb-4 text-left border border-brand-ink/10 rounded-xl p-3 bg-brand-ink/5">
                    <p className="text-[9px] uppercase tracking-widest font-black text-brand-gold mb-1.5 flex justify-between items-center">
                      <span>Deliver to Saved Address</span>
                    </p>
                    <select
                      value={selectedAddressId}
                      onChange={(e) => setSelectedAddressId(e.target.value)}
                      className="w-full bg-white border border-brand-ink/10 rounded-lg p-2 text-xs focus:ring-1 focus:ring-brand-gold focus:outline-none"
                    >
                      {activeAddresses.map(addr => (
                        <option key={addr.id} value={addr.id}>
                          {addr.name} ({addr.city}) - {addr.addressLine}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex justify-between items-end mb-6">
                  <p className="text-xs uppercase tracking-widest font-bold text-brand-ink/60">Subtotal</p>
                  <p className="text-2xl font-serif text-brand-ink">ZMW {totalPrice}</p>
                </div>

                {checkoutStep === 'review' && (
                  <button 
                    onClick={() => handleStepTransition('payment_selection')}
                    className="w-full bg-brand-ink text-brand-paper py-5 text-xs uppercase tracking-widest font-bold hover:bg-brand-gold hover:text-brand-ink transition-all duration-500 rounded-lg flex items-center justify-center gap-2"
                    id="checkout-button"
                  >
                    Confirm Order & Choose Payment
                  </button>
                )}

                {checkoutStep === 'payment_selection' && (
                  <p className="text-[10px] text-center text-brand-ink/40 tracking-wider">
                    Please select your preferred cash on delivery or mobile billing route above to complete authorization.
                  </p>
                )}

                {checkoutStep === 'momo_form' && (
                  <button 
                    onClick={() => handleMomoCheckout()}
                    className="w-full bg-brand-gold text-brand-ink py-5 text-xs uppercase tracking-widest font-black hover:bg-brand-ink hover:text-brand-paper transition-all duration-500 rounded-lg flex items-center justify-center gap-2"
                    id="momo-checkout-button"
                  >
                    Initiate live {momoProvider.split(' ')[0]} PIN Push
                  </button>
                )}

                <p className="mt-4 text-[10px] text-center text-brand-ink/40 italic">
                  Free premium delivery across Lusaka for orders over ZMW 2,500
                </p>
              </div>
            )}

            {checkoutStep === 'momo_success' && (
              <div className="p-6 border-t border-brand-ink/10 bg-white">
                <button
                  onClick={handleReset}
                  className="w-full bg-brand-ink text-brand-paper py-5 text-xs uppercase tracking-widest font-black hover:bg-brand-gold hover:text-brand-ink transition-all duration-500 rounded-lg flex items-center justify-center shadow-lg"
                >
                  Return to Storefront
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
