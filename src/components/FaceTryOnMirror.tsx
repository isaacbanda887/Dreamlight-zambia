import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, X, RefreshCw, Sparkles, Sliders, ArrowRight, Download, Upload, HelpCircle, Monitor } from 'lucide-react';

interface FaceTryOnMirrorProps {
  productName?: string;
  onClose: () => void;
}

type AccessoryPreset = 'cap' | 'aviators' | 'crown' | 'fedora';

export default function FaceTryOnMirror({ productName, onClose }: FaceTryOnMirrorProps) {
  const [activePreset, setActivePreset] = useState<AccessoryPreset>('cap');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  
  // Custom alignment state
  const [scale, setScale] = useState<number>(1.0);
  const [yOffset, setYOffset] = useState<number>(0);
  const [xOffset, setXOffset] = useState<number>(0);
  const [rotation, setRotation] = useState<number>(0);
  
  // Photo Fallback system
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Initialize preset based on product name
  useEffect(() => {
    if (productName) {
      const lowerName = productName.toLowerCase();
      if (lowerName.includes('cap') || lowerName.includes('hat')) {
        setActivePreset('cap');
      } else if (lowerName.includes('shades') || lowerName.includes('aviator') || lowerName.includes('glasses')) {
        setActivePreset('aviators');
      } else if (lowerName.includes('crown') || lowerName.includes('royal')) {
        setActivePreset('crown');
      } else {
        setActivePreset('cap');
      }
    }
  }, [productName]);

  // Handle camera activation
  const startCamera = async () => {
    setCameraError(null);
    setUploadedImage(null);
    try {
      // First stop any old tracks
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });
      
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setCameraActive(true);
    } catch (err: any) {
      console.warn("Camera support not accessible or permitted: ", err);
      setCameraError(
        "Camera permission denied or unavailable. Webcams require safe permissions and browser tab focus. Please use the high-resolution photo uploader fallback below or click 'Open in New Tab' above!"
      );
      setCameraActive(false);
    }
  };

  // Stop camera stream
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  useEffect(() => {
    // Attempt auto-start of camera on load
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Handle Photo upload fallback
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      stopCamera();
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setUploadedImage(event.target.result as string);
          setCameraError(null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      stopCamera();
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setUploadedImage(event.target.result as string);
          setCameraError(null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const resetAllFilters = () => {
    setScale(1.0);
    setYOffset(0);
    setXOffset(0);
    setRotation(0);
  };

  // Capture look and merge to Canvas for download
  const captureSnapshot = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let bgWidth = 640;
    let bgHeight = 480;

    canvas.width = bgWidth;
    canvas.height = bgHeight;

    // Direct mirror flip logic for authentic selfie capture
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);

    // Draw Background (either Video or Uploaded Image)
    if (cameraActive && videoRef.current) {
      ctx.drawImage(videoRef.current, 0, 0, bgWidth, bgHeight);
    } else if (uploadedImage) {
      const img = new Image();
      img.onload = () => {
        // Run alignment
        ctx.drawImage(img, 0, 0, bgWidth, bgHeight);
        drawAccessoryOverlayOnCanvas(ctx, bgWidth, bgHeight);
        triggerDownload();
      };
      img.src = uploadedImage;
      return; // Async draw inside onload
    } else {
      // Draw luxury background preset if nothing loaded
      ctx.fillStyle = "#0a0b0d";
      ctx.fillRect(0, 0, bgWidth, bgHeight);
    }

    // If live camera is available, overlay is drawn immediately synchronous
    drawAccessoryOverlayOnCanvas(ctx, bgWidth, bgHeight);
    triggerDownload();
  };

  const drawAccessoryOverlayOnCanvas = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    // Un-translate to avoid text or accessory turning reversed on captured snapshot
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const centerX = w / 2 + xOffset;
    const centerY = h / 2 - 80 + yOffset; 
    const baseWidth = 180 * scale;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate((rotation * Math.PI) / 180);

    if (activePreset === 'cap') {
      // Luxury DL Signature Cap Draw
      // Dome
      ctx.fillStyle = '#111111';
      ctx.beginPath();
      ctx.arc(0, -10, baseWidth / 2, Math.PI, 0);
      ctx.fill();

      // Visor
      ctx.fillStyle = '#0a0b0d';
      ctx.beginPath();
      ctx.ellipse(30, -10, baseWidth / 2 + 10, baseWidth / 6, 0.1, -Math.PI / 1.5, Math.PI / 6);
      ctx.fill();

      // Gold Trim Label
      ctx.font = `bold ${Math.max(10, 11 * scale)}px Montserrat, sans-serif`;
      ctx.fillStyle = '#c5a059';
      ctx.textAlign = 'center';
      ctx.fillText('D L Z M', 0, -baseWidth / 4);
    } 
    else if (activePreset === 'aviators') {
      // Aviator Shades Draw
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#c5a059'; // Golden Rim
      
      // Lens Left
      ctx.fillStyle = 'rgba(15, 12, 8, 0.85)';
      ctx.beginPath();
      ctx.ellipse(-baseWidth / 4, 0, baseWidth / 5, baseWidth / 6, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lens Right
      ctx.beginPath();
      ctx.ellipse(baseWidth / 4, 0, baseWidth / 5, baseWidth / 6, 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bridge and Gold shine
      ctx.beginPath();
      ctx.moveTo(-baseWidth / 8, -baseWidth / 12);
      ctx.lineTo(baseWidth / 8, -baseWidth / 12);
      ctx.stroke();
      
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-baseWidth / 3.2, -baseWidth / 14);
      ctx.lineTo(-baseWidth / 4.8, baseWidth / 15);
      ctx.stroke();
    } 
    else if (activePreset === 'crown') {
      // Luxury Crown
      ctx.fillStyle = '#c5a059';
      ctx.strokeStyle = '#856124';
      ctx.lineWidth = 1.5;

      const path = new Path2D();
      path.moveTo(-baseWidth / 2, 20);
      path.lineTo(-baseWidth / 2, -15);
      path.lineTo(-baseWidth / 3, 5);
      path.lineTo(-baseWidth / 6, -35); // Spike Left
      path.lineTo(0, 0); // Center valley
      path.lineTo(baseWidth / 6, -45); // Spike Center (Tallest)
      path.lineTo(0, 0); // Valley
      path.lineTo(-baseWidth / 6, -35); // Mirror
      // Simpler polygonal points
      ctx.beginPath();
      ctx.moveTo(-baseWidth / 2, 25);
      ctx.lineTo(-baseWidth / 2, -10);
      ctx.lineTo(-baseWidth / 3, 10);
      ctx.lineTo(-baseWidth / 6, -20);
      ctx.lineTo(0, 5);
      ctx.lineTo(baseWidth / 6, -20);
      ctx.lineTo(baseWidth / 3, 10);
      ctx.lineTo(baseWidth / 2, -10);
      ctx.lineTo(baseWidth / 2, 25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Emerald center gem
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(0, -5, 6, 0, Math.PI * 2);
      ctx.fill();
    } 
    else if (activePreset === 'fedora') {
      // Classic Fedora Hat
      ctx.fillStyle = '#2d2e30';
      // Brim ellipse
      ctx.beginPath();
      ctx.ellipse(0, 10, baseWidth / 1.5, baseWidth / 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crown dome shape
      ctx.fillStyle = '#1e1f21';
      ctx.beginPath();
      ctx.moveTo(-baseWidth / 2.5, 5);
      ctx.quadraticCurveTo(-baseWidth / 3, -40, -baseWidth / 4, -50);
      ctx.lineTo(baseWidth / 4, -50);
      ctx.quadraticCurveTo(baseWidth / 3, -40, baseWidth / 2.5, 5);
      ctx.fill();

      // Gold Belt Ribbon
      ctx.fillStyle = '#c5a059';
      ctx.fillRect(-baseWidth / 2.7, -3, baseWidth * 0.74, 8);
    }

    // Add Signature Logo Watermark Corner
    ctx.restore();
    ctx.fillStyle = 'rgba(197, 160, 89, 0.5)';
    ctx.font = 'bold 12px Cormorant Garamond, serif';
    ctx.fillText('DREAM LIGHT ZAMBIA', 30, h - 30);
  };

  const triggerDownload = () => {
    if (!canvasRef.current) return;
    try {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `dlzm-luxury-fitting-${Date.now()}.png`;
      link.href = dataUrl;
      link.referrerPolicy = "no-referrer";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Canvas export failed: ", err);
    }
  };

  // Render SVG overlays live on screen
  const renderAccessoryVisualizer = () => {
    const style = {
      transform: `translate(${xOffset}px, ${yOffset}px) scale(${scale}) rotate(${rotation}deg)`,
      transition: 'none' // Immediate tracking update
    };

    return (
      <div 
        style={style}
        className="absolute pointer-events-none select-none z-20 flex items-center justify-center w-full h-full left-0 top-0"
      >
        {activePreset === 'cap' && (
          // DL luxury gold stitched cap SVG
          <svg className="w-56 h-56 drop-shadow-2xl" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g transform="translate(0, -20)">
              {/* Back dome */}
              <path d="M40 100C40 60 70 30 100 30C130 30 160 60 160 100" fill="#111" stroke="#333" strokeWidth="1" />
              {/* Gold Stitched Logo text */}
              <text x="100" y="75" fontFamily="Montserrat" fontSize="11" fontWeight="900" fill="#c5a059" textAnchor="middle" letterSpacing="2">D L Z M</text>
              <text x="100" y="87" fontFamily="Montserrat" fontSize="7" fontWeight="500" fill="#c5a059" opacity="0.7" textAnchor="middle" letterSpacing="1">EST. 2026</text>
              {/* Peak cap */}
              <path d="M25 105C60 115 140 115 175 105C185 102 180 92 165 96C135 102 65 102 35 96C20 92 15 102 25 105Z" fill="#050505" />
              {/* Eyelet stitches */}
              <circle cx="70" cy="50" r="1.5" fill="#c5a059" opacity="0.6" />
              <circle cx="130" cy="50" r="1.5" fill="#c5a059" opacity="0.6" />
            </g>
          </svg>
        )}

        {activePreset === 'aviators' && (
          // Gold metallic sunglasses with reflective shine SVG
          <svg className="w-52 h-24 drop-shadow-2xl" viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Lenses */}
            <g transform="translate(0, 10)">
              {/* Gold Temple sides */}
              <path d="M10 40C20 38 35 38 45 40" stroke="#c5a059" strokeWidth="2.5" />
              <path d="M190 40C180 38 165 38 155 40" stroke="#c5a059" strokeWidth="2.5" />

              {/* Left Lens */}
              <path d="M40 40C40 25 75 25 85 40C85 58 65 72 45 60C38 54 40 45 40 40Z" fill="rgba(18, 15, 12, 0.9)" stroke="#c5a059" strokeWidth="3" />
              <path d="M42 42C44 28 50 32 55 40" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="2" strokeLinecap="round" />

              {/* Right Lens */}
              <path d="M160 40C160 25 125 25 115 40C115 58 135 72 155 60C162 54 160 45 160 40Z" fill="rgba(18, 15, 12, 0.9)" stroke="#c5a059" strokeWidth="3" />
              <path d="M125 40C130 32 138 28 140 42" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="2" strokeLinecap="round" />

              {/* Gold Bridge */}
              <path d="M85 38C90 35 110 35 115 38" stroke="#c5a059" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M86 44H114" stroke="#c5a059" strokeWidth="1.5" />
            </g>
          </svg>
        )}

        {activePreset === 'crown' && (
          // Royal Golden crown studded with green emerald stones SVG
          <svg className="w-56 h-48 drop-shadow-2xl" viewBox="0 0 200 150" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g transform="translate(0, 10)">
              {/* Royal Inner Velvet Cap */}
              <path d="M35 100C35 48 165 48 165 100Z" fill="#7f1d1d" opacity="0.9" />
              {/* Crown Body spikes */}
              <path d="M30 100L30 55L55 80L80 40L100 70L120 40L145 80L170 55L170 100H30Z" fill="#c5a059" stroke="#856124" strokeWidth="2.5" />
              {/* Gold headband bottom */}
              <rect x="30" y="100" width="140" height="12" rx="2" fill="#856124" />
              <rect x="30" y="101" width="140" height="8" rx="1.5" fill="#c5a059" />
              
              {/* Gem studs */}
              <circle cx="50" cy="105" r="3.5" fill="#10b981" /> {/* Emerald */}
              <circle cx="100" cy="105" r="3.5" fill="#3b82f6" /> {/* Sapphire */}
              <circle cx="150" cy="105" r="3.5" fill="#f43f5e" /> {/* Ruby */}

              <circle cx="30" cy="55" r="3" fill="#fff" />
              <circle cx="80" cy="40" r="3" fill="#fff" />
              <circle cx="120" cy="40" r="3" fill="#fff" />
              <circle cx="170" cy="55" r="3" fill="#fff" />
            </g>
          </svg>
        )}

        {activePreset === 'fedora' && (
          // High-society Copperbelt luxury fedora SVG
          <svg className="w-60 h-40 drop-shadow-2xl" viewBox="0 0 220 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g transform="translate(0, 10)">
              {/* Fedora crown */}
              <path d="M50 70C50 30 65 15 110 15C155 15 170 30 170 70" fill="#2d2e30" />
              {/* Indent style lines */}
              <path d="M85 15C95 25 125 25 135 15" stroke="#1c1d1e" strokeWidth="3" />
              {/* Golden band ribbon */}
              <rect x="50" y="60" width="120" height="12" fill="#c5a059" />
              <rect x="135" y="58" width="16" height="16" fill="#856124" rx="1" />
              {/* Wide Fedora Brim */}
              <path d="M15 72C40 65 180 65 205 72C212 74 205 82 180 80C140 78 80 78 40 80C15 82 8 74 15 72Z" fill="#1c1d1e" />
            </g>
          </svg>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center p-4">
      {/* Background overlay drape */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => { stopCamera(); onClose(); }}
        className="absolute inset-0 bg-brand-ink/90 backdrop-blur-md"
      />

      {/* Primary Fitting Room Card */}
      <motion.div 
        initial={{ scale: 0.95, y: 15, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: 15, opacity: 0 }}
        className="relative w-full max-w-4xl bg-[#121316] text-white border border-white/10 rounded-[40px] shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        
        {/* Mirror Stage - Left Column */}
        <div className="relative lg:col-span-7 bg-brand-ink/40 p-10 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-white/5 min-h-[380px] lg:min-h-[500px]">
          
          <header className="absolute top-6 left-10 right-10 flex items-center justify-between z-30 pointer-events-none">
            <span className="flex items-center gap-2 bg-brand-gold/25 backdrop-blur-md py-1 px-3 border border-brand-gold/40 rounded-full text-[8.5px] uppercase tracking-[0.25em] font-black text-brand-gold">
              <Sparkles size={10} className="animate-spin" />
              AR Virtual Mirror
            </span>
            <span className="text-[10px] uppercase font-bold tracking-widest opacity-40">Front Facing</span>
          </header>

          {/* Interactive Fitting Area Container */}
          <div 
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className="relative w-full max-w-md aspect-[4/3] rounded-[30px] overflow-hidden border-2 border-brand-gold/20 bg-brand-ink/80 flex items-center justify-center shadow-inner group"
          >
            {/* Live active camera view */}
            {cameraActive && (
              <video 
                ref={videoRef}
                autoPlay 
                playsInline 
                muted
                className="w-full h-full object-cover transform scale-x-[-1]"
              />
            )}

            {/* Static customer upload view */}
            {uploadedImage && (
              <img 
                src={uploadedImage} 
                className="w-full h-full object-cover" 
                alt="Static try-on target" 
              />
            )}

            {/* Display Active Selected Filter Overlay */}
            {(cameraActive || uploadedImage) && renderAccessoryVisualizer()}

            {/* Drag & Drop Overlay backdrop state */}
            {dragActive && (
              <div className="absolute inset-0 bg-brand-gold/60 backdrop-blur-sm z-30 flex flex-col items-center justify-center border-4 border-dashed border-brand-paper gap-2">
                <Upload size={40} className="text-white animate-bounce" />
                <span className="text-xs uppercase font-black tracking-widest text-white">Drop portrait here</span>
              </div>
            )}

            {/* Inactive Standby Screen / Guide Screen */}
            {!cameraActive && !uploadedImage && (
              <div className="p-8 text-center space-y-6 z-10 max-w-xs">
                <div className="w-16 h-16 rounded-full bg-brand-gold/10 border border-brand-gold/35 flex items-center justify-center mx-auto text-brand-gold animate-pulse">
                  <Camera size={26} />
                </div>
                <div>
                  <h4 className="font-serif text-lg tracking-wide">Enter the Fitting Room</h4>
                  <p className="text-[10px] text-white/50 leading-relaxed font-light mt-2">
                    Operate your system camera to test shades, luxury caps, and crowns online.
                  </p>
                </div>
                <div className="flex flex-col gap-2 pt-2">
                  <button
                    onClick={startCamera}
                    className="bg-brand-gold hover:bg-brand-gold/95 text-brand-ink py-3 rounded-xl text-[9px] uppercase tracking-widest font-black transition-all flex items-center justify-center gap-2"
                  >
                    Activate Front Web Camera
                  </button>
                  <label className="border border-white/10 hover:border-brand-gold hover:bg-white/5 text-white/80 py-3 rounded-xl text-[9px] uppercase tracking-widest font-black transition-all cursor-pointer flex items-center justify-center gap-2">
                    <Upload size={12} />
                    Upload Selfie Photo
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handlePhotoUpload} 
                      accept="image/*" 
                      className="hidden" 
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Action toolbar overlayed on footer of left block */}
          {(cameraActive || uploadedImage) && (
            <div className="flex items-center gap-3 mt-6 z-30">
              <button 
                onClick={startCamera}
                title="Restart Front Web Camera"
                className="p-3 bg-white/5 hover:bg-brand-gold hover:text-brand-ink border border-white/10 hover:border-brand-gold rounded-full transition-all text-white/80"
              >
                <RefreshCw size={14} />
              </button>
              <label 
                title="Upload Different Selfie Photo"
                className="p-3 bg-white/5 hover:bg-brand-gold hover:text-brand-ink border border-white/10 hover:border-brand-gold rounded-full transition-all text-white/80 cursor-pointer flex items-center justify-center"
              >
                <Upload size={14} />
                <input 
                  type="file" 
                  onChange={handlePhotoUpload} 
                  accept="image/*" 
                  className="hidden" 
                />
              </label>
              <button 
                onClick={captureSnapshot}
                className="bg-brand-paper hover:bg-brand-gold text-brand-ink px-5 py-3 rounded-full text-[9px] uppercase tracking-widest font-black transition-all flex items-center gap-2 shadow-lg"
              >
                <Download size={12} />
                Luxury Snapshot
              </button>
              <button 
                onClick={resetAllFilters}
                className="text-[9px] uppercase tracking-widest font-bold opacity-40 hover:opacity-100 transition-opacity ml-2"
              >
                Reset Position
              </button>
            </div>
          )}

          {/* Hidden Canvas used purely to render screenshots */}
          <canvas ref={canvasRef} className="hidden" />

          {cameraError && (
            <p className="mt-4 text-[9px] text-red-400 text-center max-w-sm italic font-light font-sans leading-normal">
              {cameraError}
            </p>
          )}
        </div>

        {/* Alignment & Style Control Center - Right Column */}
        <div className="lg:col-span-5 p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-8 items-start">
              <div>
                <h3 className="text-2xl font-serif text-brand-gold leading-tight">Elite AR Fittings</h3>
                <p className="text-[9px] uppercase tracking-widest text-white/50 mt-1 font-bold">Personal Virtual Mirror Room</p>
              </div>
              <button 
                onClick={() => { stopCamera(); onClose(); }}
                className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Presets Grid */}
            <div className="space-y-4 mb-8">
              <span className="text-[10px] uppercase font-black tracking-widest text-[#c5a059] block">1. Selection Preset</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => { setActivePreset('cap'); setCameraError(null); }}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    activePreset === 'cap' 
                      ? 'border-brand-gold bg-brand-gold/10 scale-[1.02]' 
                      : 'border-white/5 bg-white/5 hover:border-white/15'
                  }`}
                >
                  <span className="text-[10px] uppercase font-black tracking-widest block">Signature Cap</span>
                  <span className="text-[9px] text-white/50 block mt-1 font-light">DL Luxury embroidered dome cap</span>
                </button>

                <button
                  onClick={() => { setActivePreset('aviators'); setCameraError(null); }}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    activePreset === 'aviators' 
                      ? 'border-brand-gold bg-brand-gold/10 scale-[1.02]' 
                      : 'border-white/5 bg-white/5 hover:border-white/15'
                  }`}
                >
                  <span className="text-[10px] uppercase font-black tracking-widest block">Gold Aviators</span>
                  <span className="text-[9px] text-white/50 block mt-1 font-light">Polished golden rims & reflective shine</span>
                </button>

                <button
                  onClick={() => { setActivePreset('crown'); setCameraError(null); }}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    activePreset === 'crown' 
                      ? 'border-brand-gold bg-brand-gold/10 scale-[1.02]' 
                      : 'border-white/5 bg-white/5 hover:border-white/15'
                  }`}
                >
                  <span className="text-[10px] uppercase font-black tracking-widest block">Royal Crown</span>
                  <span className="text-[9px] text-white/50 block mt-1 font-light">Imperial gold set with emeralds</span>
                </button>

                <button
                  onClick={() => { setActivePreset('fedora'); setCameraError(null); }}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    activePreset === 'fedora' 
                      ? 'border-brand-gold bg-brand-gold/10 scale-[1.02]' 
                      : 'border-white/5 bg-white/5 hover:border-white/15'
                  }`}
                >
                  <span className="text-[10px] uppercase font-black tracking-widest block">Luxury Fedora</span>
                  <span className="text-[9px] text-white/50 block mt-1 font-light">Classy graphite felt with gold ribbon</span>
                </button>
              </div>
            </div>

            {/* Precision sliders alignment parameters */}
            <div className="space-y-6 pt-6 border-t border-white/5">
              <span className="text-[10px] uppercase font-black tracking-widest text-[#c5a059] flex items-center gap-2">
                <Sliders size={12} />
                2. Sizing Alignment Controls
              </span>

              {/* Slider for Scale */}
              <div className="space-y-2">
                <div className="flex justify-between text-[9px] uppercase tracking-widest text-white/60">
                  <span>Accessory Scale</span>
                  <span className="font-mono text-brand-gold">{Math.round(scale * 100)}%</span>
                </div>
                <input 
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.05"
                  value={scale}
                  onChange={(e) => setScale(parseFloat(e.target.value))}
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-brand-gold"
                />
              </div>

              {/* Slider for Vertical Alignment */}
              <div className="space-y-2">
                <div className="flex justify-between text-[9px] uppercase tracking-widest text-white/60">
                  <span>Vertical Position (Y-Offset)</span>
                  <span className="font-mono text-brand-gold">{yOffset} px</span>
                </div>
                <input 
                  type="range"
                  min="-150"
                  max="150"
                  step="2"
                  value={yOffset}
                  onChange={(e) => setYOffset(parseInt(e.target.value))}
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-brand-gold"
                />
              </div>

              {/* Slider for Horizontal Alignment */}
              <div className="space-y-2">
                <div className="flex justify-between text-[9px] uppercase tracking-widest text-white/60">
                  <span>Horizontal Position (X-Offset)</span>
                  <span className="font-mono text-brand-gold">{xOffset} px</span>
                </div>
                <input 
                  type="range"
                  min="-100"
                  max="100"
                  step="2"
                  value={xOffset}
                  onChange={(e) => setXOffset(parseInt(e.target.value))}
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-brand-gold"
                />
              </div>

              {/* Slider for Rotation */}
              <div className="space-y-2">
                <div className="flex justify-between text-[9px] uppercase tracking-widest text-white/60">
                  <span>Rotation Roll Tilt</span>
                  <span className="font-mono text-brand-gold">{rotation}°</span>
                </div>
                <input 
                  type="range"
                  min="-45"
                  max="45"
                  step="1"
                  value={rotation}
                  onChange={(e) => setRotation(parseInt(e.target.value))}
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-brand-gold"
                />
              </div>
            </div>
          </div>

          <footer className="pt-6 border-t border-white/5 mt-8">
            <div className="flex items-center gap-3 text-[10px] text-white/40 font-light leading-snug">
              <Monitor size={14} className="text-brand-gold shrink-0" />
              <span>
                Fitted to your live stream overlay. Capture look with <strong>Luxury Snapshot</strong> to preview sharing!
              </span>
            </div>
          </footer>
        </div>

      </motion.div>
    </div>
  );
}
