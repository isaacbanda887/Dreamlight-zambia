import { motion } from 'motion/react';
import { ArrowRight, DollarSign, Zap, Globe, ShoppingBag, Truck, CreditCard } from 'lucide-react';

interface HowItWorksProps {
  onOpenReg: () => void;
}

export default function HowItWorks({ onOpenReg }: HowItWorksProps) {
  const vendorSteps = [
    {
      icon: <Zap className="text-brand-gold" />,
      title: "1. List Your Brand",
      description: "Upload your premium products to our high-traffic curated catalog."
    },
    {
      icon: <DollarSign className="text-brand-gold" />,
      title: "2. Pay Listing Fees",
      description: "Secure your spot for K500/month (Standard Boutique) or K1,500/month (Elite Category). Professional placement guaranteed."
    },
    {
      icon: <Globe className="text-brand-gold" />,
      title: "3. Reach Zambia",
      description: "Connect with elite customers across all 10 provinces instantly."
    }
  ];

  const customerSteps = [
    {
      icon: <ShoppingBag className="text-brand-gold" />,
      title: "1. Browse Curated",
      description: "Discover verified authentic products from Zambia's top businesses."
    },
    {
      icon: <CreditCard className="text-brand-gold" />,
      title: "2. Secure ZMK Pay",
      description: "Pay conveniently via Airtel, MTN, or local bank cards."
    },
    {
      icon: <Truck className="text-brand-gold" />,
      title: "3. Direct Delivery",
      description: "Receive your order at your doorstep anywhere in Zambia."
    }
  ];

  return (
    <section id="partnerships" className="py-32 px-6 bg-brand-ink text-brand-paper relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-brand-gold/5 blur-[120px] rounded-full translate-x-1/2 -translate-y-1/2" />
      
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="text-center mb-24">
          <h2 className="text-5xl md:text-6xl font-serif mb-8 leading-[1.1]">The <span className="italic text-brand-gold">Dream Light</span> Ecosystem</h2>
          <p className="text-brand-paper/70 max-w-2xl mx-auto font-light text-lg">
            A professional bridge between Zambia's visionary businesses and customers seeking the convenience of home shopping.
          </p>
        </div>

        <div className="space-y-32">
          {/* For Vendors */}
          <div>
            <div className="flex items-center gap-4 mb-12">
              <div className="px-4 py-1 border border-brand-gold/50 rounded-full text-[8px] uppercase tracking-[0.3em] font-black text-brand-gold">For Businesses</div>
              <h3 className="text-2xl font-serif">Advertise & Prosper</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {vendorSteps.map((step, index) => (
                <motion.div 
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-8 bg-white/[0.04] border border-white/10 rounded-sm hover:border-brand-gold/60 transition-all group"
                >
                  <div className="mb-6 opacity-80 group-hover:opacity-100 transition-opacity">
                    {step.icon}
                  </div>
                  <h4 className="text-lg font-serif mb-3 italic">{step.title}</h4>
                  <p className="text-sm text-brand-paper/70 leading-relaxed font-light">
                    {step.description}
                  </p>
                </motion.div>
              ))}
            </div>
            
            <div className="mt-12">
              <button 
                onClick={onOpenReg}
                className="bg-brand-gold text-brand-ink px-12 py-5 text-[10px] uppercase tracking-[0.4em] font-black flex items-center gap-3 hover:bg-white transition-colors"
              >
                APPLY FOR PLACEMENT <ArrowRight size={16} />
              </button>
            </div>
          </div>

          {/* For Customers */}
          <div>
            <div className="flex items-center gap-4 mb-12 justify-end text-right">
              <h3 className="text-2xl font-serif">Buy From Home</h3>
              <div className="px-4 py-1 border border-brand-gold/50 rounded-full text-[8px] uppercase tracking-[0.3em] font-black text-brand-gold">For Customers</div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {customerSteps.map((step, index) => (
                <motion.div 
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="p-8 bg-white/[0.04] border border-white/10 rounded-sm hover:border-brand-gold/60 transition-all group"
                >
                  <div className="mb-6 opacity-80 group-hover:opacity-100 transition-opacity">
                    {step.icon}
                  </div>
                  <h4 className="text-lg font-serif mb-3 italic">{step.title}</h4>
                  <p className="text-sm text-brand-paper/70 leading-relaxed font-light">
                    {step.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-32 p-12 bg-brand-gold/10 border border-brand-gold/20 rounded-sm text-center">
          <p className="text-[10px] uppercase tracking-[0.6em] text-brand-gold font-black mb-4">Integrity in Every Transaction</p>
          <p className="text-xl font-serif italic text-brand-paper italic font-normal">"Empowering the Zambian economy, one home delivery at a time."</p>
        </div>
      </div>
    </section>
  );
}
