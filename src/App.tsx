/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Header from './components/Header';
import Hero from './components/Hero';
import ProductGrid from './components/ProductGrid';
import StorySection from './components/StorySection';
import AppDownload from './components/AppDownload';
import Footer from './components/Footer';
import PromotionalBanner from './components/PromotionalBanner';
import SponsoredAds from './components/SponsoredAds';
import CustomCursor from './components/CustomCursor';
import CuratedCollections from './components/CuratedCollections';
import AppSplashScreen from './components/AppSplashScreen';
import { ThemeProvider } from './ThemeContext';
import { CartProvider } from './CartContext';
import { AuthProvider, useAuth } from './AuthContext';
import { useState, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';

// Lazy load heavy components to optimize display and load speeds (Code Splitting)
const StoreLocationMap = lazy(() => import('./components/StoreLocationMap'));
const CartDrawer = lazy(() => import('./components/CartDrawer'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const RegistrationModal = lazy(() => import('./components/RegistrationModal'));
const ProfileModal = lazy(() => import('./components/ProfileModal'));
const SettingsModal = lazy(() => import('./components/SettingsModal'));
const ParcelTracker = lazy(() => import('./components/ParcelTracker'));
const VendorLoginModal = lazy(() => import('./components/VendorLoginModal'));
const PartnerAdsDashboard = lazy(() => import('./components/PartnerAdsDashboard'));

const WidgetSkeleton = () => (
  <div className="w-full h-96 bg-brand-light/20 animate-pulse rounded-[40px] flex items-center justify-center border border-white/5">
    <div className="text-center space-y-4">
      <div className="w-12 h-12 rounded-full border-2 border-brand-gold/50 border-t-brand-gold animate-spin mx-auto" />
      <span className="text-xs uppercase font-light tracking-widest text-brand-muted">Loading premium interface...</span>
    </div>
  </div>
);

function AppContent() {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isRegModalOpen, setIsRegModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isVendorLoginOpen, setIsVendorLoginOpen] = useState(false);
  const [isVendorDashboardOpen, setIsVendorDashboardOpen] = useState(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const { isAdmin } = useAuth();

  return (
    <div className="min-h-screen bg-brand-paper selection:bg-brand-gold selection:text-brand-ink overflow-x-hidden">
      <CustomCursor />

      <AnimatePresence>
        {isLoading && (
          <AppSplashScreen onComplete={() => setIsLoading(false)} />
        )}
      </AnimatePresence>
      <Header 
        onOpenCart={() => setIsCartOpen(true)} 
        onOpenAdmin={() => setIsAdminPanelOpen(true)}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
      <main>
        <Hero />
        <PromotionalBanner onOpenAds={() => setIsVendorLoginOpen(true)} />
        <CuratedCollections onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setTimeout(() => {
            document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
          }, 100);
        }} />
        <SponsoredAds onInquire={() => setIsRegModalOpen(true)} />
        <ProductGrid 
          activeCategory={activeCategory} 
          setActiveCategory={setActiveCategory} 
          onOpenCart={() => setIsCartOpen(true)} 
        />
        <StorySection onOpenReg={() => setIsRegModalOpen(true)} />
        <AppDownload />
        <Suspense fallback={<WidgetSkeleton />}>
          <StoreLocationMap />
        </Suspense>
      </main>
      <Footer 
        onOpenReg={() => setIsRegModalOpen(true)} 
        onOpenVendorPortal={() => setIsVendorLoginOpen(true)}
      />
      
      <Suspense fallback={null}>
        <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
        
        <AnimatePresence>
          {isAdmin && isAdminPanelOpen && (
            <AdminDashboard onClose={() => setIsAdminPanelOpen(false)} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isRegModalOpen && (
            <RegistrationModal isOpen={isRegModalOpen} onClose={() => setIsRegModalOpen(false)} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isProfileModalOpen && (
            <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isSettingsOpen && (
            <SettingsModal 
              isOpen={isSettingsOpen} 
              onClose={() => setIsSettingsOpen(false)} 
              onOpenTracker={() => setIsTrackerOpen(true)}
              onOpenVendorPortal={() => setIsVendorLoginOpen(true)}
              onOpenInvestorHub={() => setIsVendorDashboardOpen(true)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isTrackerOpen && (
            <ParcelTracker 
              orderId="DL-ZM-9982-1" 
              onClose={() => setIsTrackerOpen(false)} 
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isVendorLoginOpen && (
            <VendorLoginModal 
              isOpen={isVendorLoginOpen} 
              onClose={() => setIsVendorLoginOpen(false)} 
              onVendorLogin={() => setIsVendorDashboardOpen(true)}
              onSwitchToApply={() => setIsRegModalOpen(true)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isVendorDashboardOpen && (
            <PartnerAdsDashboard 
              isOpen={isVendorDashboardOpen} 
              onClose={() => setIsVendorDashboardOpen(false)} 
            />
          )}
        </AnimatePresence>
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <AppContent />
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
