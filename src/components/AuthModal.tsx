import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Phone, Lock, User, ChevronRight, LogIn, Mail, Eye, EyeOff, Facebook } from 'lucide-react';
import { useAuth } from '../AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: 'login' | 'register';
  prefillEmail?: string;
  defaultMethod?: 'email' | 'phone';
}

export default function AuthModal({ 
  isOpen, 
  onClose, 
  defaultMode = 'login',
  prefillEmail,
  defaultMethod = 'email'
}: AuthModalProps) {
  const { signIn, signInWithFacebook, signUpWithPhone, signUpWithEmail, signInWithPhone, signInWithEmail } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [loginMethod, setLoginMethod] = useState<'email' | 'phone'>(defaultMethod);
  const [regMethod, setRegMethod] = useState<'email' | 'phone'>('email');
  const [role, setRole] = useState<'customer' | 'vendor'>('customer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [formData, setFormData] = useState({
    phone: '',
    email: prefillEmail || '',
    password: prefillEmail ? 'natawa#1005' : '',
    fullName: '',
    address: '',
    city: ''
  });

  React.useEffect(() => {
    if (isOpen) {
      setMode(defaultMode);
      setLoginMethod(defaultMethod);
      if (prefillEmail) {
        setFormData(prev => ({
          ...prev,
          email: prefillEmail,
          password: 'natawa#1005'
        }));
      }
    }
  }, [isOpen, defaultMode, prefillEmail, defaultMethod]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      if (mode === 'register') {
        if (!formData.fullName || !formData.email || !formData.phone || !formData.password || !formData.address || !formData.city) {
          throw new Error('All fields are required. Please fill in your name, email, phone, city, address, and password.');
        }
        if (regMethod === 'email') {
          await signUpWithEmail(formData.email, formData.phone, formData.password, formData.fullName, role, formData.address, formData.city);
        } else {
          await signUpWithPhone(formData.phone, formData.email, formData.password, formData.fullName, role, formData.address, formData.city);
        }
      } else {
        if (loginMethod === 'email') {
          if (!formData.email || !formData.password) {
            throw new Error('Email and password are required');
          }
          await signInWithEmail(formData.email, formData.password);
        } else {
          if (!formData.phone || !formData.password) {
            throw new Error('Phone and password are required');
          }
          await signInWithPhone(formData.phone, formData.password);
        }
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await signIn();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Google sign in failed');
    }
  };

  const handleFacebookSignIn = async () => {
    try {
      await signInWithFacebook();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Facebook sign in failed');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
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
        className="relative w-full max-w-md bg-brand-paper rounded-[2.5rem] overflow-hidden shadow-2xl"
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 hover:bg-brand-ink/5 rounded-full transition-colors z-10"
        >
          <X size={20} />
        </button>

        <div className="p-10">
          <header className="mb-10 text-center">
            <h2 className="text-3xl font-serif mb-2">
              {mode === 'login' ? 'Welcome Back' : 'Join Dream Light'}
            </h2>
            <p className="text-xs uppercase tracking-[0.2em] font-bold text-brand-ink/80">
              {mode === 'login' ? 'Sign in to your account' : 'Create your platform account'}
            </p>
          </header>

          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-600 text-xs rounded-xl border border-red-100 italic">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'login' && (
              <div className="flex gap-2 p-1 bg-brand-ink/5 rounded-2xl mb-2">
                <button
                  type="button"
                  onClick={() => setLoginMethod('email')}
                  className={`flex-1 py-2 rounded-xl text-[8px] uppercase tracking-widest font-black transition-all ${
                    loginMethod === 'email' ? 'bg-brand-gold text-brand-ink shadow-sm' : 'text-brand-ink/70 hover:bg-brand-ink/10'
                  }`}
                >
                  Email login (CEO/Staff)
                </button>
                <button
                  type="button"
                  onClick={() => setLoginMethod('phone')}
                  className={`flex-1 py-2 rounded-xl text-[8px] uppercase tracking-widest font-black transition-all ${
                    loginMethod === 'phone' ? 'bg-brand-gold text-brand-ink shadow-sm' : 'text-brand-ink/70 hover:bg-brand-ink/10'
                  }`}
                >
                  Phone login
                </button>
              </div>
            )}

            {mode === 'register' && (
              <div className="space-y-4 mb-4">
                <div className="flex gap-2 p-1 bg-brand-ink/5 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setRole('customer')}
                    className={`flex-1 py-3 rounded-xl text-[10px] uppercase tracking-widest font-black transition-all ${
                      role === 'customer' ? 'bg-brand-gold text-brand-ink shadow-sm' : 'text-brand-ink/60'
                    }`}
                  >
                    Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('vendor')}
                    className={`flex-1 py-3 rounded-xl text-[10px] uppercase tracking-widest font-black transition-all ${
                      role === 'vendor' ? 'bg-brand-gold text-brand-ink shadow-sm' : 'text-brand-ink/60'
                    }`}
                  >
                    Vendor
                  </button>
                </div>

                <div className="flex gap-2 p-1 bg-brand-ink/5 rounded-2xl mb-2">
                  <button
                    type="button"
                    onClick={() => setRegMethod('email')}
                    className={`flex-1 py-2 rounded-xl text-[8px] uppercase tracking-widest font-black transition-all ${
                      regMethod === 'email' ? 'bg-brand-gold text-brand-ink shadow-sm' : 'text-brand-ink/60 hover:bg-brand-ink/10'
                    }`}
                  >
                    Email Register
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegMethod('phone')}
                    className={`flex-1 py-2 rounded-xl text-[8px] uppercase tracking-widest font-black transition-all ${
                      regMethod === 'phone' ? 'bg-brand-gold text-brand-ink shadow-sm' : 'text-brand-ink/60 hover:bg-brand-ink/10'
                    }`}
                  >
                    Phone Register
                  </button>
                </div>

                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-gold" size={18} />
                  <input 
                    type="text" 
                    placeholder="Full Name"
                    className="w-full bg-brand-ink/5 border-none rounded-2xl py-4 pl-12 pr-4 focus:ring-1 focus:ring-brand-gold transition-all text-xs"
                    value={formData.fullName}
                    onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-gold" size={18} />
                    <input 
                      type="email" 
                      placeholder="Email Address"
                      className="w-full bg-brand-ink/5 border-none rounded-2xl py-4 pl-12 pr-4 focus:ring-1 focus:ring-brand-gold transition-all text-xs"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                    />
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-gold" size={18} />
                    <input 
                      type="tel" 
                      placeholder="Phone Number"
                      className="w-full bg-brand-ink/5 border-none rounded-2xl py-4 pl-12 pr-4 focus:ring-1 focus:ring-brand-gold transition-all text-xs"
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="relative">
                    <input 
                      type="text" 
                      placeholder="City"
                      className="w-full bg-brand-ink/5 border-none rounded-2xl py-4 px-4 focus:ring-1 focus:ring-brand-gold transition-all text-xs"
                      value={formData.city}
                      onChange={(e) => setFormData({...formData, city: e.target.value})}
                    />
                  </div>
                  <div className="relative">
                    <input 
                      type="text" 
                      placeholder="Delivery Address"
                      className="w-full bg-brand-ink/5 border-none rounded-2xl py-4 px-4 focus:ring-1 focus:ring-brand-gold transition-all text-xs"
                      value={formData.address}
                      onChange={(e) => setFormData({...formData, address: e.target.value})}
                    />
                  </div>
                </div>
              </div>
            )}

            {mode === 'login' && (
              loginMethod === 'phone' ? (
                <div className="relative mb-4">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-gold" size={18} />
                  <input 
                    type="tel" 
                    placeholder="Phone Number"
                    className="w-full bg-brand-ink/5 border-none rounded-2xl py-4 pl-12 pr-4 focus:ring-1 focus:ring-brand-gold transition-all text-xs"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
              ) : (
                <div className="relative mb-4">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-gold" size={18} />
                  <input 
                    type="email" 
                    placeholder="CEO/Staff Email"
                    className="w-full bg-brand-ink/5 border-none rounded-2xl py-4 pl-12 pr-4 focus:ring-1 focus:ring-brand-gold transition-all text-xs"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                  />
                </div>
              )
            )}

            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-gold" size={18} />
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="Password"
                className="w-full bg-brand-ink/5 border-none rounded-2xl py-4 pl-12 pr-12 focus:ring-1 focus:ring-brand-gold transition-all text-xs"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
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

            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-brand-ink text-brand-paper py-4 rounded-2xl text-[10px] uppercase tracking-widest font-black flex items-center justify-center gap-2 hover:bg-brand-gold hover:text-brand-ink transition-all disabled:opacity-50 mt-4"
            >
              {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              {!loading && <ChevronRight size={16} />}
            </button>
          </form>

          <div className="my-8 flex items-center gap-4 text-[10px] uppercase tracking-widest font-bold opacity-40">
            <div className="h-px flex-1 bg-brand-ink/20" />
            <span>or</span>
            <div className="h-px flex-1 bg-brand-ink/20" />
          </div>

          <div className="flex flex-col gap-3">
            <button 
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full border border-brand-ink/10 py-4 rounded-2xl text-[10px] uppercase tracking-widest font-black flex items-center justify-center gap-2 hover:bg-brand-ink/5 transition-all"
            >
              Sign In with Google
            </button>

            <button 
              type="button"
              onClick={handleFacebookSignIn}
              className="w-full bg-[#1877F2]/90 hover:bg-[#1877F2] text-white py-4 rounded-2xl text-[10px] uppercase tracking-widest font-black flex items-center justify-center gap-3 transition-all shadow-lg"
            >
              <Facebook size={14} className="fill-current" />
              Sign In with Facebook
            </button>
          </div>

          <footer className="mt-10 text-center">
            <button 
              type="button"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="text-[10px] uppercase tracking-widest font-bold text-brand-gold hover:underline"
            >
              {mode === 'login' ? "Don't have an account? Register" : "Already have an account? Sign In"}
            </button>
          </footer>
        </div>
      </motion.div>
    </div>
  );
}
