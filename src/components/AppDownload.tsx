import { motion, AnimatePresence } from 'motion/react';
import { Smartphone, Download, ShieldCheck, Zap, QrCode, CheckCircle2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { usePWAInstall } from '../usePWAInstall';
import { useState, useEffect } from 'react';

export default function AppDownload() {
  const { isInstallable, isInstalled, installApp } = usePWAInstall();
  const [showFixedButton, setShowFixedButton] = useState(false);
  const [copied, setCopied] = useState(false);
  const currentUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyLink = () => {
    const textToCopy = currentUrl;
    
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textToCopy).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }).catch(() => {
        // Fallback if Promise fails
        copyFallback(textToCopy);
      });
    } else {
      copyFallback(textToCopy);
    }
  };

  const copyFallback = (text: string) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.error('Fallback copy failed', err);
    }
    document.body.removeChild(textArea);
  };

  const handleInstallClick = () => {
    if (isInstallable) {
      installApp();
    } else {
      // Scroll to instructions if direct install isn't supported
      const instructions = document.getElementById('manual-guide');
      if (instructions) {
        instructions.scrollIntoView({ behavior: 'smooth' });
      } else {
        // Fallback to the whole section
        document.getElementById('download')?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      // Show fixed button after scrolling past hero
      setShowFixedButton(window.scrollY > 800 && !isInstalled);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isInstalled]);

  return (
    <section id="download" className="py-24 px-6 bg-brand-paper overflow-hidden">
      <div className="max-w-7xl mx-auto">
        {/* Fixed Install FAB for Mobile */}
        <AnimatePresence>
          {showFixedButton && (
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[60] w-[90%] md:hidden"
            >
              <button 
                onClick={() => {
                  handleInstallClick();
                  if (!isInstallable) {
                    document.getElementById('download')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className={`w-full py-5 rounded-2xl shadow-2xl flex items-center justify-center gap-3 font-black text-xs uppercase tracking-widest transition-all ${
                  copied ? 'bg-green-500 text-white shadow-green-500/40' : 'bg-brand-gold text-brand-ink shadow-brand-gold/40'
                }`}
              >
                {copied ? <CheckCircle2 size={20} /> : <Download size={20} />}
                {copied ? 'Link Copied!' : 'Install Dream Light App'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="bg-brand-ink rounded-[3rem] p-12 md:p-24 relative flex flex-col lg:flex-row items-center gap-16">
          {/* Background Decorative Element */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-gold/10 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2" />
          
          <div className="flex-1 text-brand-paper z-10">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <div className="flex items-center gap-3 mb-6">
                <span className="w-12 h-[1px] bg-brand-gold" />
                <p className="text-xs uppercase tracking-[0.3em] font-black text-brand-gold">Mobile Commerce Elite</p>
              </div>
              
              <h2 className="text-4xl md:text-6xl font-serif mb-8 leading-tight">
                Take <span className="italic text-brand-gold">Dream Light</span><br />Everywhere You Go.
              </h2>
              <p className="text-brand-paper/60 text-lg font-light mb-12 max-w-xl leading-relaxed">
                Experience the next generation of Zambian commerce. Our Progressive Web App provides a seamless, app-like experience without the bloat of traditional app stores. 
                <span className="block mt-4 text-brand-gold font-medium">Built, Managed, and Perfected by Isaac D. Banda.</span>
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-12">
                <div className="flex gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                  <div className="shrink-0 w-10 h-10 rounded-full bg-brand-gold flex items-center justify-center text-brand-ink">
                    <Zap size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold mb-1">Instant Loading</h4>
                    <p className="text-[10px] opacity-40 uppercase font-black">Optimized for Zambia</p>
                  </div>
                </div>
                <div className="flex gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                  <div className="shrink-0 w-10 h-10 rounded-full bg-brand-gold flex items-center justify-center text-brand-ink">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold mb-1">Secure & Light</h4>
                    <p className="text-[10px] opacity-40 uppercase font-black">Zero Bloatware</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                {isInstalled ? (
                  <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-brand-gold/20 border border-brand-gold/30 text-brand-gold px-10 py-5 rounded-full text-xs uppercase tracking-widest font-black flex items-center gap-3"
                  >
                    <CheckCircle2 size={24} /> App Active on Device
                  </motion.div>
                ) : (
                  <div className="flex flex-col gap-8 w-full">
                        <button 
                          onClick={handleCopyLink}
                          className="px-10 py-6 rounded-[2rem] text-xs uppercase tracking-[0.2em] font-black flex items-center gap-4 hover:scale-105 transition-all shadow-xl shadow-brand-gold/20 group bg-white/10 text-brand-paper border border-white/10"
                        >
                          <QrCode size={24} /> 
                          <div className="text-left">
                            <p className="text-[8px] opacity-60">Manual Link</p>
                            <p>Copy To Clipboard</p>
                          </div>
                        </button>

                         <button 
                            onClick={handleInstallClick}
                            className="flex-1 px-10 py-6 rounded-[2rem] text-sm uppercase tracking-[0.2em] font-black flex items-center justify-center gap-4 hover:scale-105 transition-all shadow-2xl shadow-brand-gold/40 group bg-brand-gold text-brand-ink animate-pulse-subtle"
                          >
                            <Download size={32} className="group-hover:animate-bounce" /> 
                            <div className="text-left">
                              <p className="text-[10px] opacity-60">Direct Access</p>
                              <p className="text-lg">Download App</p>
                            </div>
                          </button>

                    <div className="flex flex-col lg:flex-row gap-6">
                      <div id="manual-guide" className="bg-white/5 border border-white/10 p-8 rounded-[2.5rem] flex flex-col md:flex-row items-center gap-8 flex-1 backdrop-blur-sm relative group">
                        <div className="absolute top-4 right-4 group-hover:opacity-100 opacity-40 transition-opacity">
                          <button 
                            onClick={handleCopyLink}
                            className={`p-2 rounded-lg text-xs flex items-center gap-2 ${copied ? 'text-green-500' : 'text-brand-gold'}`}
                          >
                            {copied ? <CheckCircle2 size={16} /> : <QrCode size={16} />}
                            {copied ? 'Copied' : 'Copy Link'}
                          </button>
                        </div>
                        <div className="flex items-center gap-4 border-b md:border-b-0 md:border-r border-white/10 pb-6 md:pb-0 md:pr-8 w-full md:w-auto">
                          <div className="w-16 h-16 rounded-2xl bg-brand-gold flex items-center justify-center text-brand-ink">
                            <Smartphone size={36} />
                          </div>
                          <div className="text-left">
                            <p className="text-[10px] uppercase font-black text-brand-gold">Direct Install</p>
                            <p className="text-sm font-bold">Manual Guide</p>
                          </div>
                        </div>
                        
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-8 text-left">
                          <div>
                            <p className="text-[10px] uppercase font-black text-brand-gold mb-3 flex items-center gap-2">
                              For iPhone (iOS)
                            </p>
                            <ol className="text-[11px] text-brand-paper/50 space-y-2 list-decimal ml-4 font-light">
                              <li>Open in <span className="text-brand-paper">Safari</span></li>
                              <li>Tap the <span className="text-brand-paper">Share</span> icon</li>
                              <li>Select <span className="text-brand-paper">"Add to Home Screen"</span></li>
                            </ol>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase font-black text-brand-gold mb-3 flex items-center gap-2">
                              For Android
                            </p>
                            <ol className="text-[11px] text-brand-paper/50 space-y-2 list-decimal ml-4 font-light">
                              <li>Open in <span className="text-brand-paper">Chrome</span></li>
                              <li>Tap the <span className="text-brand-paper">Menu</span> (3 dots)</li>
                              <li>Select <span className="text-brand-paper">"Install App"</span></li>
                            </ol>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-[2.5rem] flex flex-col items-center justify-center gap-3 border border-white/10 min-w-[160px] shrink-0 shadow-2xl">
                        <div className="p-2 border-2 border-brand-ink/5 rounded-xl">
                          <QRCodeSVG value={currentUrl} size={110} bgColor="#FFFFFF" fgColor="#0D0D0D" />
                        </div>
                        <p className="text-[9px] uppercase tracking-widest font-black text-brand-ink flex items-center gap-2">
                          <QrCode size={12} className="text-brand-gold" /> Scan to install
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.4em] opacity-40 italic justify-center md:justify-start font-black">
                      <span className="w-8 h-[1px] bg-brand-gold" />
                      <span>E-STAR INNOVATION LABS</span>
                      <span className="w-8 h-[1px] bg-brand-gold" />
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex-1 relative"
          >
            <div className="relative w-72 md:w-80 mx-auto aspect-[9/19] bg-brand-paper rounded-[3rem] border-[8px] border-white/5 shadow-2xl overflow-hidden">
               {/* Mock App Content */}
               <div className="p-6">
                 <div className="flex justify-between items-center mb-12">
                   <div className="w-8 h-8 rounded-lg bg-brand-gold" />
                   <div className="w-4 h-4 rounded-full bg-brand-ink/10" />
                 </div>
                 <div className="space-y-4">
                   <div className="h-4 bg-brand-ink/5 w-3/4 rounded" />
                   <div className="h-32 bg-brand-ink/5 w-full rounded-2xl" />
                   <div className="grid grid-cols-2 gap-4">
                     <div className="h-20 bg-brand-gold/10 rounded-xl" />
                     <div className="h-20 bg-brand-ink/5 rounded-xl" />
                   </div>
                   <div className="h-10 bg-brand-ink rounded-full" />
                 </div>
               </div>
            </div>
            {/* Play Store Tag Mockup */}
            <div className="absolute -bottom-8 -right-8 bg-brand-gold text-brand-ink p-6 rounded-3xl shadow-2xl rotate-6 max-w-[180px]">
              <p className="text-[10px] uppercase font-black mb-2 flex items-center gap-1">
                <ShieldCheck size={12} /> Play Store Ready
              </p>
              <p className="text-xs font-serif leading-tight">Optimized for Android 14+ via Direct Install.</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
