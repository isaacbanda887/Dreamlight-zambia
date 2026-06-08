import React, { useState } from 'react';
import { APIProvider, Map, AdvancedMarker, InfoWindow, useAdvancedMarkerRef } from '@vis.gl/react-google-maps';
import { motion } from 'motion/react';
import { MapPin, Phone, Mail, Clock, Copy, CheckCircle2, ExternalLink } from 'lucide-react';
import { usePaymentSettings } from '../usePaymentSettings';

const API_KEY = process.env.GOOGLE_MAPS_PLATFORM_KEY || (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY || (import.meta as any).env?.GOOGLE_MAPS_PLATFORM_KEY || '';
const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY' && API_KEY !== '';

// HQ Location (Lusaka, Zambia)
const LUSAKA_HQ = { lat: -15.3875, lng: 28.3228 };

function MarkerWithInfoWindow() {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoWindowShown, setInfoWindowShown] = useState(false);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={LUSAKA_HQ}
        onClick={() => setInfoWindowShown(true)}
      >
        <div className="w-12 h-12 bg-brand-gold rounded-full border-4 border-white shadow-2xl flex items-center justify-center text-brand-ink animate-bounce">
          <MapPin size={24} />
        </div>
      </AdvancedMarker>

      {infoWindowShown && (
        <InfoWindow
          anchor={marker}
          onCloseClick={() => setInfoWindowShown(false)}
        >
          <div className="p-2 max-w-xs">
            <h3 className="text-sm font-black uppercase tracking-widest mb-2 text-brand-gold">My Shop Location</h3>
            <p className="text-[10px] text-brand-ink font-light leading-relaxed mb-3">
              Zambia's premier elite hub for professional vendor distribution.
            </p>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[9px]">
                <Clock size={10} className="text-brand-gold" />
                <span>Mon-Sat: 08:00 - 18:00</span>
              </div>
              <div className="flex items-center gap-2 text-[9px]">
                <Phone size={10} className="text-brand-gold" />
                <span>0770185858</span>
              </div>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export default function StoreLocationMap() {
  const { settings } = usePaymentSettings();
  const activeApiKey = settings?.googleMapsPlatformKey || API_KEY || '';
  const displaysMap = Boolean(activeApiKey) && activeApiKey !== 'YOUR_API_KEY' && activeApiKey !== '';

  const [copied, setCopied] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleCopyLink = () => {
    const shareLink = typeof window !== 'undefined' ? window.location.origin : 'https://dreamlight-zambia.web.app';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareLink).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }).catch(() => {
        copyFallback(shareLink);
      });
    } else {
      copyFallback(shareLink);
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
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Fallback copy failed', err);
    }
    document.body.removeChild(textArea);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email) return;

    setIsSubmitting(true);
    // Simulate premium dispatch API call
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitSuccess(true);
    }, 1500);
  };

  const handleResetForm = () => {
    setFormData({ name: '', email: '', message: '' });
    setSubmitSuccess(false);
  };

  return (
    <section id="contact-hub" className="py-24 px-6 bg-brand-paper border-t border-brand-ink/5">
      <div className="max-w-7xl mx-auto">
        
        {/* Map Header & Stat Badges */}
        <div className="flex flex-col lg:flex-row gap-12 items-center mb-16">
          <div className="flex-1">
            <span className="text-[10px] uppercase tracking-[0.4em] font-black text-brand-gold mb-4 block">Physical Hub</span>
            <h2 className="text-5xl md:text-6xl font-serif mb-8 leading-[1.1]">Elite Local <span className="italic">Presence</span></h2>
            <p className="text-brand-ink/70 font-light text-lg max-w-xl leading-relaxed">
              Based in the heart of Lusaka, we coordinate the most prestigious vendor network in Zambia. Our physical office serves as the quality control hub for all elite deliveries.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 w-full lg:w-auto shrink-0">
            {[
              { label: 'Nationwide Delivery', value: '100%' },
              { label: 'Authorized Vendors', value: '50+' },
              { label: 'Avg Delivery Time', value: '24h' },
              { label: 'Support active', value: '24/7' }
            ].map((stat, i) => (
              <div key={i} className="p-6 bg-brand-ink/5 rounded-3xl border border-brand-ink/5">
                <p className="text-2xl font-serif text-brand-gold">{stat.value}</p>
                <p className="text-[10px] uppercase tracking-widest font-black text-brand-ink/40 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Map Container */}
        <div className="h-[500px] md:h-[600px] rounded-[40px] overflow-hidden shadow-2xl border border-brand-ink/10 relative mb-24">
          {displaysMap ? (
            <APIProvider apiKey={activeApiKey} version="weekly">
              <Map
                defaultCenter={LUSAKA_HQ}
                defaultZoom={14}
                mapId="DREAM_LIGHT_HQ_MAP"
                disableDefaultUI={false}
                gestureHandling={'greedy'}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
              >
                <MarkerWithInfoWindow />
              </Map>
            </APIProvider>
          ) : (
            /* Immersive Interactive Google Map Embed fallback - Always fully operational! */
            <iframe
              src="https://maps.google.com/maps?q=-15.3875,28.3228&z=14&output=embed"
              className="w-full h-full border-0 select-none"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Dream Light Location Map"
            />
          )}
          
          {/* Floating Details and Share Card */}
          <div className="absolute top-6 left-6 right-6 flex flex-col md:flex-row justify-between gap-4 pointer-events-none">
            <div className="bg-brand-paper/95 backdrop-blur-md p-6 rounded-3xl shadow-xl border border-brand-ink/5 max-w-xs pointer-events-auto flex flex-col gap-4">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-brand-gold/10 rounded-2xl animate-pulse">
                  <MapPin size={20} className="text-brand-gold" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest mb-1">Central Office</h4>
                  <p className="text-[10px] text-brand-ink/60 font-light">Lusaka, Zambia</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="p-3 bg-brand-gold/10 rounded-2xl">
                  <Phone size={20} className="text-brand-gold" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest mb-1">Direct Line</h4>
                  <p className="text-[10px] text-brand-ink/60 font-light">0770185858</p>
                </div>
              </div>

              <div className="h-[1px] bg-brand-ink/10 my-1" />

              <div className="flex flex-col gap-2">
                <a 
                  href="https://www.google.com/maps?q=-15.3875,28.3228"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full text-center py-3 bg-brand-ink text-brand-paper hover:bg-brand-gold hover:text-brand-ink text-[10px] uppercase tracking-widest font-black rounded-xl transition-all shadow-md flex items-center justify-center gap-2 pointer-events-auto"
                >
                  <ExternalLink size={14} /> Open in Google Maps
                </a>

                <button
                  onClick={handleCopyLink}
                  className={`w-full text-center py-2.5 text-[10px] uppercase tracking-widest font-black rounded-xl transition-all border flex items-center justify-center gap-2 pointer-events-auto ${
                    copied 
                      ? 'bg-green-500 text-white border-green-500' 
                      : 'bg-brand-gold/10 hover:bg-brand-gold/20 text-brand-gold border-brand-gold/20'
                  }`}
                >
                  {copied ? <CheckCircle2 size={12} /> : <Copy size={12} />}
                  {copied ? 'Link Copied!' : 'Copy Web App Link'}
                </button>
              </div>
            </div>

            {/* If developers want to set up their custom dynamic style key, show neat indicator */}
            {!displaysMap && (
              <div className="bg-brand-ink/95 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-white/5 max-w-xs md:self-start pointer-events-auto text-left text-[10px] text-white/80 font-light">
                <span className="font-bold text-brand-gold uppercase block tracking-wider mb-1">Developer Notice</span>
                To use the dynamic Google Maps React API SDK, set <code className="bg-white/10 px-1 rounded text-brand-gold font-mono text-[9px]">GOOGLE_MAPS_PLATFORM_KEY</code> in Settings Secrets.
              </div>
            )}
          </div>
        </div>

        {/* Contact Us Section - Exquisite, High Contrast Luxury design */}
        <section id="contact-form-section" className="relative grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
          <div className="lg:col-span-5 space-y-8">
            <div>
              <span className="text-[10px] uppercase tracking-[0.4em] font-black text-brand-gold mb-3 block">Communications</span>
              <h3 className="text-4xl font-serif text-brand-ink leading-tight">Enquire with the <span className="italic">Curation Team</span></h3>
            </div>
            
            <p className="text-brand-ink/60 font-light leading-relaxed text-sm">
              We curate and deliver the absolute best in fashion, outerwear, and vendor marketplaces across Zambia. Reach out for order customisation, courier partnerships, or lifestyle sponsorships.
            </p>

            <div className="p-8 bg-brand-ink/5 rounded-3xl border border-brand-ink/5 space-y-6">
              <div className="flex gap-4 items-center">
                <div className="w-10 h-10 bg-brand-gold/10 rounded-full flex items-center justify-center text-brand-gold shrink-0">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-widest font-black text-brand-ink/40">Drop an Email</p>
                  <p className="text-sm font-medium">office@estarshopping.com</p>
                </div>
              </div>

              <div className="flex gap-4 items-center">
                <div className="w-10 h-10 bg-brand-gold/10 rounded-full flex items-center justify-center text-brand-gold shrink-0">
                  <Clock size={18} />
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-widest font-black text-brand-ink/40">Operational Hours</p>
                  <p className="text-sm font-medium">Monday — Saturday: 08:00 - 18:00</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-brand-ink p-10 md:p-12 rounded-[40px] shadow-2xl relative overflow-hidden group">
            <div className="absolute inset-0 bg-brand-gold/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
            
            {submitSuccess ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12 flex flex-col items-center justify-center"
              >
                <div className="w-20 h-20 bg-brand-gold/20 rounded-full flex items-center justify-center text-brand-gold mb-6 border border-brand-gold/30">
                  <CheckCircle2 size={40} className="animate-bounce" />
                </div>
                <h4 className="text-2xl font-serif text-white mb-4">Message Received Successfully!</h4>
                <p className="text-white/60 text-sm font-light max-w-md mx-auto mb-8 leading-relaxed">
                  Thank you, <span className="font-bold text-brand-gold">{formData.name}</span>. Your inquiry has been dispatched to Isaac D. Banda and our lead curation coordinators. We will contact you at <span className="font-bold text-brand-gold">{formData.email}</span> shortly.
                </p>
                <button 
                  onClick={handleResetForm}
                  className="px-8 py-3 bg-brand-gold text-brand-ink text-[10px] uppercase tracking-widest font-black rounded-full hover:scale-105 transition-all"
                >
                  Send another message
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-8 relative z-10">
                <div className="border-b border-white/10 pb-4">
                  <p className="text-[10px] uppercase tracking-[0.3em] font-black text-brand-gold mb-1">Direct message</p>
                  <h4 className="text-xl font-serif text-white italic">Send secure inquiry</h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Name field */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[9px] uppercase tracking-widest text-white/50 font-bold font-sans">Your Name</label>
                    <input 
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Isaac Banda"
                      className="w-full bg-white/5 border border-white/10 px-6 py-4 rounded-2xl text-white text-sm focus:border-brand-gold focus:outline-none transition-all placeholder:text-white/20 font-light"
                    />
                  </div>

                  {/* Email field */}
                  <div className="flex flex-col gap-2">
                    <label className="text-[9px] uppercase tracking-widest text-white/50 font-bold font-sans">Email Address</label>
                    <input 
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="e.g. isaac@gmail.com"
                      className="w-full bg-white/5 border border-white/10 px-6 py-4 rounded-2xl text-white text-sm focus:border-brand-gold focus:outline-none transition-all placeholder:text-white/20 font-light"
                    />
                  </div>
                </div>

                {/* Message field */}
                <div className="flex flex-col gap-2">
                  <label className="text-[9px] uppercase tracking-widest text-white/50 font-bold font-sans">Your Message</label>
                  <textarea 
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Describe how we can customize your fashion delivery experience, or pitch advertising partnerships..."
                    className="w-full bg-white/5 border border-white/10 px-6 py-4 rounded-2xl text-white text-sm focus:border-brand-gold focus:outline-none transition-all placeholder:text-white/20 font-light resize-none leading-relaxed"
                  />
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-brand-gold text-brand-ink py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-brand-gold/10 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-brand-ink border-t-transparent rounded-full animate-spin" />
                      <span>Sending inquiry...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Secure Message</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </section>

      </div>
    </section>
  );
}
