import React, { useEffect, useRef, useState } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { motion } from 'motion/react';
import { Package, Truck, MapPin, ChevronRight, X } from 'lucide-react';
import { usePaymentSettings } from '../usePaymentSettings';

const API_KEY = process.env.GOOGLE_MAPS_PLATFORM_KEY || (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY || (import.meta as any).env?.GOOGLE_MAPS_PLATFORM_KEY || '';
const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY' && API_KEY !== '';

// Default center for Zambia (Lusaka)
const LUSAKA_CENTER = { lat: -15.3875, lng: 28.3228 };

interface RouteDisplayProps {
  origin: google.maps.LatLngLiteral;
  destination: google.maps.LatLngLiteral;
}

function RouteDisplay({ origin, destination }: RouteDisplayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!routesLib || !map) return;

    polylinesRef.current.forEach(p => p.setMap(null));

    routesLib.Route.computeRoutes({
      origin,
      destination,
      travelMode: 'DRIVING',
      fields: ['path', 'viewport'],
    }).then(({ routes }) => {
      if (routes?.[0]) {
        const newPolylines = routes[0].createPolylines();
        newPolylines.forEach(p => {
          p.setOptions({
            strokeColor: '#D4AF37', // brand-gold
            strokeWeight: 4,
            strokeOpacity: 0.8
          });
          p.setMap(map);
        });
        polylinesRef.current = newPolylines;
        if (routes[0].viewport) map.fitBounds(routes[0].viewport, 50);
      }
    }).catch(err => console.error('Route computation failed:', err));

    return () => polylinesRef.current.forEach(p => p.setMap(null));
  }, [routesLib, map, origin, destination]);

  return null;
}

interface ParcelTrackerProps {
  orderId: string;
  onClose: () => void;
  destinationAddress?: string;
  destinationCity?: string;
}

export default function ParcelTracker({ orderId, onClose, destinationAddress, destinationCity }: ParcelTrackerProps) {
  const { settings } = usePaymentSettings();
  const activeApiKey = settings?.googleMapsPlatformKey || API_KEY || '';
  const displaysMap = Boolean(activeApiKey) && activeApiKey !== 'YOUR_API_KEY' && activeApiKey !== '';

  // Demo coordinates - in a real app, these would come from geocoding or parcel status updates
  // Warehouse in Lusaka Industrial Area
  const warehouse = { lat: -15.4200, lng: 28.2800 };
  
  // Destination - default to Lusaka central if not found (simulated geocoding)
  const [destination, setDestination] = useState<google.maps.LatLngLiteral>({ lat: -15.3875, lng: 28.3228 });
  const [currentLocation, setCurrentLocation] = useState<google.maps.LatLngLiteral>({ lat: -15.4000, lng: 28.3000 });

  useEffect(() => {
    // Simulate movement for demo
    const interval = setInterval(() => {
      setCurrentLocation(prev => ({
        lat: prev.lat + (destination.lat - prev.lat) * 0.01,
        lng: prev.lng + (destination.lng - prev.lng) * 0.01,
      }));
    }, 2000);
    return () => clearInterval(interval);
  }, [destination]);

  if (!displaysMap) {
    return (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-brand-paper border border-brand-ink/10 rounded-[32px] shadow-2xl max-w-md w-full p-8 text-center"
        >
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="bg-brand-ink/5 rounded-full w-20 h-20 flex items-center justify-center text-brand-gold animate-pulse border border-brand-gold/20">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"/>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
              </svg>
            </div>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-serif text-brand-ink mb-3 font-semibold">Google Maps Key Required</h2>
          
          {/* Description */}
          <p className="text-brand-ink/70 text-sm leading-relaxed mb-6 font-light">
            To provide precise nationwide tracking across Zambia, we use Google Maps Platform. Please add your API key to continue.
          </p>

          {/* Instructions Box */}
          <div className="bg-brand-ink/5 rounded-2xl p-5 text-left mb-6 border border-brand-ink/10">
            <p className="text-xs font-bold text-brand-gold mb-3 tracking-widest uppercase">SETUP INSTRUCTIONS</p>
            <ol className="text-xs text-brand-ink/80 space-y-2.5 list-decimal list-inside font-light">
              <li>Open <strong>Settings</strong> (⚙️ top-right)</li>
              <li>Select <strong>Secrets</strong></li>
              <li>Type <code className="bg-brand-ink/10 px-1.5 py-0.5 rounded text-brand-gold font-mono text-[10px]">GOOGLE_MAPS_PLATFORM_KEY</code> as secret name</li>
              <li>Type or paste your API key and press <strong>Enter</strong></li>
            </ol>
          </div>

          {/* Button */}
          <button 
            onClick={onClose}
            className="w-full bg-brand-ink text-brand-paper font-black text-xs tracking-widest uppercase py-4 rounded-xl hover:bg-brand-gold hover:text-brand-ink active:scale-95 transition-all shadow-md"
          >
            CLOSE TRACKER
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-brand-ink/40 backdrop-blur-md flex items-center justify-center p-0 md:p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-brand-paper w-full h-full md:h-[85vh] md:max-w-5xl md:rounded-[40px] shadow-2xl relative overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-6 md:p-10 border-b border-brand-ink/5 flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-brand-gold animate-pulse" />
              <p className="text-[10px] uppercase tracking-[0.2em] font-black text-brand-gold">Live Tracking</p>
            </div>
            <h2 className="text-2xl font-serif">Order #{orderId.substring(0, 8)}</h2>
          </div>
          <button 
            onClick={onClose}
            className="w-12 h-12 rounded-full bg-brand-ink/5 flex items-center justify-center hover:bg-brand-ink/10 transition-all"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 flex flex-col md:flex-row">
          {/* Sidebar */}
          <div className="w-full md:w-80 p-8 border-r border-brand-ink/5 bg-brand-paper overflow-y-auto">
            <div className="space-y-8">
              <div className="flex gap-4">
                <div className="flex flex-col items-center gap-1">
                  <div className="w-10 h-10 rounded-full bg-brand-ink flex items-center justify-center text-brand-paper">
                    <Package size={18} />
                  </div>
                  <div className="w-0.5 h-12 bg-brand-ink/10" />
                  <div className="w-10 h-10 rounded-full bg-brand-gold flex items-center justify-center text-brand-ink">
                    <Truck size={18} />
                  </div>
                  <div className="w-0.5 h-12 bg-brand-ink/10" />
                  <div className="w-10 h-10 rounded-full bg-brand-ink/5 flex items-center justify-center text-brand-ink/20 border border-dashed border-brand-ink/10">
                    <MapPin size={18} />
                  </div>
                </div>
                <div className="flex-1 space-y-9 pt-1">
                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest font-black mb-1">Dispatched</h4>
                    <p className="text-sm font-light text-brand-ink/60">From Dream Light Hub, Lusaka</p>
                  </div>
                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest font-black mb-1 text-brand-gold">In Transit</h4>
                    <p className="text-sm font-light text-brand-ink/60">Heading to your location</p>
                  </div>
                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest font-black mb-1 opacity-20">Final Mile</h4>
                    <p className="text-sm font-light text-brand-ink/30 italic">Estimated: Tomorrow</p>
                  </div>
                </div>
              </div>

              <div className="pt-8 border-t border-brand-ink/5">
                <h4 className="text-[10px] uppercase tracking-widest font-black mb-4">Destination</h4>
                <div className="bg-brand-ink/5 p-4 rounded-2xl">
                  <p className="text-sm font-medium mb-1">{destinationCity || 'Lusaka'}</p>
                  <p className="text-xs font-light text-brand-ink/60">{destinationAddress || 'Register to set address'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Map Area */}
          <div className="flex-1 relative bg-brand-ink/5 h-[400px] md:h-auto">
            <APIProvider apiKey={activeApiKey} version="weekly">
              <Map
                defaultCenter={LUSAKA_CENTER}
                defaultZoom={11}
                mapId="PARCEL_TRACKER_MAP"
                disableDefaultUI={true}
                zoomControl={true}
                styles={[
                   {
                    "featureType": "all",
                    "elementType": "labels.text.fill",
                    "stylers": [{"color": "#4a4a4a"}]
                  },
                  {
                    "featureType": "water",
                    "elementType": "geometry",
                    "stylers": [{"color": "#e9e9e9"}]
                  },
                  {
                    "featureType": "landscape",
                    "elementType": "geometry",
                    "stylers": [{"color": "#f5f5f5"}]
                  }
                ]}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
              >
                {/* Warehouse Marker */}
                <AdvancedMarker position={warehouse}>
                  <div className="w-10 h-10 bg-brand-ink rounded-full border-4 border-white shadow-xl flex items-center justify-center text-brand-paper hover:scale-110 transition-transform">
                    <Package size={16} />
                  </div>
                </AdvancedMarker>

                {/* Delivery Truck (Moving Marker) */}
                <AdvancedMarker position={currentLocation}>
                  <div className="w-12 h-12 bg-brand-gold rounded-full border-4 border-white shadow-2xl flex items-center justify-center text-brand-ink animate-bounce">
                    <Truck size={20} />
                  </div>
                </AdvancedMarker>

                {/* Destination Marker */}
                <AdvancedMarker position={destination}>
                  <Pin background="#D4AF37" glyphColor="#000" borderColor="#000" />
                </AdvancedMarker>

                <RouteDisplay origin={warehouse} destination={destination} />
              </Map>
            </APIProvider>
            
            {/* Map Overlay Controls */}
            <div className="absolute bottom-6 right-6 flex flex-col gap-2">
              <div className="bg-white/90 backdrop-blur-md px-6 py-4 rounded-3xl shadow-xl flex items-center gap-4">
                <div className="w-3 h-3 rounded-full bg-green-500" />
                <p className="text-[10px] uppercase tracking-widest font-black">Elite Logistics Network Active</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
