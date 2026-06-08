import { MapPin, Phone, Mail, Instagram, Twitter, Facebook, BarChart3 } from 'lucide-react';
import Logo from './Logo';
import InstagramFeed from './InstagramFeed';

interface FooterProps {
  onOpenReg?: () => void;
  onOpenVendorPortal: () => void;
}

export default function Footer({ onOpenReg, onOpenVendorPortal }: FooterProps) {
  return (
    <footer id="contact" className="bg-brand-paper pt-24 pb-12 px-6 border-t border-brand-ink/10">
      <div className="max-w-7xl mx-auto">
        <InstagramFeed />
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 my-20">
          <div className="col-span-1 md:col-span-2">
            <Logo className="mb-6" />
            <p className="text-sm text-brand-ink/60 font-light max-w-md leading-relaxed mb-8">
              Zambia's premier lifestyle and fashion destination. Bringing organized elegance to your wardrobe through sustainable craftsmanship and local pride.
            </p>
            <div className="flex gap-4">
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="p-3 bg-brand-ink/5 rounded-full hover:bg-brand-gold hover:text-white transition-all"><Instagram size={18} /></a>
              <a href="#" className="p-3 bg-brand-ink/5 rounded-full hover:bg-brand-gold hover:text-white transition-all"><Twitter size={18} /></a>
              <a href="#" className="p-3 bg-brand-ink/5 rounded-full hover:bg-brand-gold hover:text-white transition-all"><Facebook size={18} /></a>
            </div>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-widest font-bold mb-6">Partnership</h4>
            <ul className="space-y-4 text-sm font-light text-brand-ink/70">
              <li>
                <button onClick={onOpenVendorPortal} className="hover:text-brand-gold transition-colors text-left flex items-center gap-2">
                  <BarChart3 size={14} /> Vendor Portal
                </button>
              </li>
              <li>
                <button onClick={onOpenReg} className="hover:text-brand-gold transition-colors text-left text-[10px] uppercase font-bold tracking-widest opacity-60">
                  Apply for Advertising
                </button>
              </li>
              <li><span className="opacity-50 italic">Professional curation by DL Team</span></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-widest font-bold mb-6">Contact Us</h4>
            <ul className="space-y-4 text-sm font-light text-brand-ink/70">
              <li className="flex gap-3">
                <MapPin size={16} className="text-brand-gold shrink-0" />
                <span>Lusaka Central, Zambia</span>
              </li>
              <li className="flex gap-3">
                <Phone size={16} className="text-brand-gold shrink-0" />
                <span>0770185858</span>
              </li>
              <li className="flex gap-3">
                <Mail size={16} className="text-brand-gold shrink-0" />
                <span>office@estarshopping.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-brand-ink/5 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] uppercase tracking-[0.2em] text-brand-ink/40 font-bold">
          <p>&copy; {new Date().getFullYear()} Dream Light for clothes in Zambia. All Rights Reserved.</p>
          <div className="flex items-center gap-6">
            <button 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} 
              className="hover:text-brand-gold transition-colors"
            >
              CEO Access: Isaac D. Banda
            </button>
            <span>|</span>
            <p>Architected by Elite Devs</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
