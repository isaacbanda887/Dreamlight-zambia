import { motion, useScroll, useTransform } from 'motion/react';
import { useState, useEffect } from 'react';
import { NAV_ITEMS } from '../constants';
import { ShoppingBag, Menu, X, User as UserIcon, LogOut, LayoutDashboard, Download, LogIn, UserPlus, MessageCircle, ShieldCheck, CheckCircle2, QrCode, HelpCircle } from 'lucide-react';
import { useCart } from '../CartContext';
import { useAuth } from '../AuthContext';
import { usePWAInstall } from '../usePWAInstall';
import AuthModal from './AuthModal';
import ChatDrawer from './ChatDrawer';
import Logo from './Logo';

interface HeaderProps {
  onOpenCart: () => void;
  onOpenAdmin: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
}

export default function Header({ onOpenCart, onOpenAdmin, onOpenProfile, onOpenSettings }: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalConfig, setAuthModalConfig] = useState<{ mode: 'login' | 'register', email?: string, method?: 'email' | 'phone' }>({ mode: 'login' });
  const [isChatOpen, setIsChatOpen] = useState(false);
  const { totalItems } = useCart();
  const { user, logOut, isAdmin, profile } = useAuth();
  const { isInstallable, isInstalled, installApp } = usePWAInstall();

  const handleHeaderDownload = () => {
    if (isInstallable) {
      installApp();
    } else {
      const instructions = document.getElementById('manual-guide');
      if (instructions) {
        instructions.scrollIntoView({ behavior: 'smooth' });
      } else {
        document.getElementById('download')?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const openCEOLogin = () => {
    setAuthModalConfig({ mode: 'login', email: 'isaacbanda887@gmail.com', method: 'email' });
    setIsAuthModalOpen(true);
  };

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav 
      id="main-nav"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 px-6 py-4 ${
        isScrolled ? 'bg-brand-paper/90 backdrop-blur-md border-b border-brand-ink/10 py-3 mt-0' : 'bg-transparent mt-8 md:mt-10'
      }`}
    >
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <div className="flex items-center gap-8">
          <button 
            id="mobile-menu-toggle"
            className="md:hidden text-brand-ink" 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          
          <div className="hidden md:flex gap-6">
            {NAV_ITEMS.map((item) => (
              <a 
                key={item.label} 
                href={item.href}
                className="text-xs uppercase tracking-widest font-medium hover:text-brand-gold transition-colors"
                id={`nav-item-${item.label.toLowerCase()}`}
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>

        <a 
          href="/" 
          className="absolute left-1/2 -translate-x-1/2"
          id="brand-logo-link"
        >
          <Logo />
        </a>

        <div className="flex items-center gap-2 md:gap-4">
          {!isInstalled && (
            <button 
              onClick={handleHeaderDownload}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-brand-gold text-brand-ink rounded-full hover:scale-105 transition-all"
              id="header-download-direct"
            >
              <Download size={14} />
              <span className="text-[10px] uppercase tracking-widest font-black">Download App</span>
            </button>
          )}

          {isInstalled && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-brand-gold">
              <ShieldCheck size={14} />
              <span className="text-[8px] uppercase tracking-widest font-black">Elite Member</span>
            </div>
          )}

          {user && isAdmin && (
            <button 
              onClick={onOpenAdmin}
              className="flex items-center gap-2 px-3 py-1.5 bg-brand-gold text-brand-ink rounded-full hover:scale-105 transition-transform"
              id="ceo-admin-button"
            >
              <LayoutDashboard size={18} />
              <span className="text-[10px] uppercase tracking-widest font-black hidden sm:inline">CEO Portal</span>
            </button>
          )}

          {!user && (
            <button 
              onClick={openCEOLogin}
              className="hidden lg:flex items-center gap-2 px-3 py-1.5 border border-brand-ink/20 rounded-full hover:border-brand-gold hover:text-brand-gold transition-all"
              id="header-ceo-login"
            >
              <ShieldCheck size={14} />
              <span className="text-[10px] uppercase tracking-widest font-black">CEO Login</span>
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-4">
              <button 
                onClick={onOpenProfile}
                className="hidden md:flex flex-col items-end group"
              >
                <span className="text-[9px] uppercase tracking-[0.2em] font-black text-brand-gold group-hover:text-brand-ink transition-colors">{profile?.role || 'Guest'}</span>
                <span className="text-xs font-serif italic border-b border-transparent group-hover:border-brand-gold transition-all">{profile?.fullName?.split(' ')[0] || user.displayName?.split(' ')[0]}</span>
              </button>
              <button 
                onClick={logOut}
                className="p-2 hover:text-brand-gold transition-colors"
                title="Sign Out"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setIsAuthModalOpen(true)}
              className="p-2 hover:text-brand-gold transition-colors flex items-center gap-2"
              id="auth-sign-in"
            >
              <LogIn size={20} />
              <span className="hidden md:inline text-[10px] uppercase tracking-widest font-bold">Join</span>
            </button>
          )}

          {user && (
            <button 
              onClick={() => setIsChatOpen(true)}
              className="p-2 hover:text-brand-gold transition-colors relative"
              id="chat-toggle-button"
            >
              <MessageCircle size={20} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-brand-gold rounded-full border border-brand-paper" />
            </button>
          )}

          <button 
            id="cart-button"
            className="p-2 relative hover:text-brand-gold transition-colors"
            onClick={onOpenCart}
          >
            <ShoppingBag size={20} />
            {totalItems > 0 && (
              <motion.span 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                key={totalItems}
                className="absolute -top-1 -right-1 bg-brand-gold text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-sans font-bold"
              >
                {totalItems}
              </motion.span>
            )}
          </button>

          <button 
            onClick={onOpenSettings}
            className="p-2 hover:text-brand-gold transition-colors"
            title="Help & Settings"
          >
            <HelpCircle size={20} />
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="md:hidden absolute top-full left-0 right-0 bg-brand-paper border-b border-brand-ink/10 px-6 py-8 flex flex-col gap-6 items-center shadow-xl"
          id="mobile-nav-panel"
        >
          {user ? (
            <div className="w-full text-center border-b border-brand-ink/10 pb-6 mb-2">
              <p className="text-[10px] uppercase tracking-widest font-bold opacity-40 mb-1">Signed in as {profile?.role || 'Guest'}</p>
              <p className="font-serif italic text-lg">{profile?.fullName || user.displayName}</p>
              <div className="flex gap-2 justify-center mt-4">
                <button 
                  onClick={() => { onOpenProfile(); setMobileMenuOpen(false); }}
                  className="text-[10px] uppercase tracking-widest font-black bg-brand-gold text-brand-ink px-6 py-2 rounded-full"
                >
                  Manage Profile
                </button>
                <button 
                  onClick={() => { logOut(); setMobileMenuOpen(false); }}
                  className="text-[10px] uppercase tracking-widest font-black text-brand-gold border border-brand-gold px-6 py-2 rounded-full"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <button 
              onClick={() => { setIsAuthModalOpen(true); setMobileMenuOpen(false); }}
              className="w-full text-center border-b border-brand-ink/10 pb-6 mb-2 flex flex-col items-center gap-2"
            >
               <UserPlus size={24} className="text-brand-gold" />
               <p className="text-[10px] uppercase tracking-widest font-black">Register or Sign In</p>
            </button>
          )}

          {!user && (
            <button 
              onClick={() => { openCEOLogin(); setMobileMenuOpen(false); }}
              className="w-full flex items-center justify-center gap-2 py-4 border border-brand-ink/10 rounded-2xl hover:bg-brand-ink/5 transition-all"
              id="mobile-ceo-login"
            >
              <ShieldCheck size={18} className="text-brand-gold" />
              <span className="text-[10px] uppercase tracking-widest font-black">CEO Staff Login</span>
            </button>
          )}
          
          {!isInstalled ? (
            <button 
              onClick={() => {
                handleHeaderDownload();
                setMobileMenuOpen(false);
              }}
              className="w-full bg-brand-gold text-brand-ink py-4 rounded-2xl flex items-center justify-center gap-3 font-black text-xs uppercase tracking-widest animate-pulse-subtle"
            >
              <Download size={20} />
              Download Mobile App
            </button>
          ) : (
            <div className="w-full bg-brand-ink/5 text-brand-gold py-4 rounded-2xl flex items-center justify-center gap-3 font-black text-xs uppercase tracking-widest">
              <ShieldCheck size={20} />
              App Already Installed
            </div>
          )}

          {NAV_ITEMS.map((item) => (
            <a 
              key={item.label} 
              href={item.href}
              className="text-lg font-serif italic border-b border-brand-ink/5 w-full text-center pb-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}
        </motion.div>
      )}
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        defaultMode={authModalConfig.mode}
        prefillEmail={authModalConfig.email}
        defaultMethod={authModalConfig.method}
      />
      <ChatDrawer isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
    </nav>
  );
}
