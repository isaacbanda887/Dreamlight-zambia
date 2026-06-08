import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Smartphone, CheckCircle2, Wallet, RefreshCcw, Loader2, AlertCircle, ShieldCheck } from 'lucide-react';
import { ZambiaMoMoSDK, MoMoProvider, MoMoTransactionResult } from '../lib/zambiaMoMoSdk';
import { usePaymentSettings } from '../usePaymentSettings';

interface PaymentProcessorProps {
  amount: number;
  itemsCount: number;
  initialPhone?: string;
  onSuccess: (result: MoMoTransactionResult) => void;
  onCancel?: () => void;
}

export default function PaymentProcessor({
  amount,
  itemsCount,
  initialPhone = '',
  onSuccess,
  onCancel
}: PaymentProcessorProps) {
  const { settings } = usePaymentSettings();
  const [provider, setProvider] = useState<MoMoProvider>('MTN Mobile Money');
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);
  const [status, setStatus] = useState<'idle' | 'validating' | 'contacting_carrier' | 'ussd_prompt' | 'completed' | 'failed'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [transaction, setTransaction] = useState<MoMoTransactionResult | null>(null);
  const [countdown, setCountdown] = useState(15);
  const [progressStep, setProgressStep] = useState(0);

  useEffect(() => {
    let timer: any;
    if (status === 'ussd_prompt' && countdown > 0) {
      timer = setTimeout(() => {
        setCountdown((prev) => prev - 1);
        // Slowly advance cosmetic steps to mock USSD input
        if (countdown === 11) setProgressStep(1); // Network received payload
        if (countdown === 7) setProgressStep(2);  // Awaiting PIN keypress
        if (countdown === 3) setProgressStep(3);  // Authorized, finalizing ledger
      }, 1000);
    } else if (status === 'ussd_prompt' && countdown === 0) {
      setStatus('failed');
      setErrorMessage("USSD session timed out or subscriber did not complete PIN verification.");
    }
    return () => clearTimeout(timer);
  }, [status, countdown]);

  const handleInitiatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    
    // 1. Client-Side Validate through SDK first
    const validator = ZambiaMoMoSDK.validatePhoneNumber(phoneNumber);
    if (!validator.isValid) {
      setErrorMessage(validator.error || 'Invalid phone format.');
      return;
    }

    setStatus('validating');
    setProgressStep(0);

    // Give a smooth transitional feedback delay before pushing
    setTimeout(async () => {
      setStatus('contacting_carrier');
      
      // Call the client-side general Zambian Mobile Money SDK
      const response = await ZambiaMoMoSDK.pay({
        provider,
        phoneNumber,
        amount,
        itemsCount
      });

      if (response.success && response.paymentStatus === 'completed') {
        setStatus('ussd_prompt');
        setCountdown(15);
        
        // Wait for the mock 5-second USSD visual prompt to display steps nicely, then resolve completed
        setTimeout(() => {
          setStatus('completed');
          setTransaction(response);
          onSuccess(response);
        }, 5000);
      } else {
        setStatus('failed');
        setErrorMessage(response.error || "A connection timeout blocked the payment processor.");
      }
    }, 1200);
  };

  const activeMerchantInfo = {
    accountHolder: settings?.accountName || 'Isaac D. Banda',
    merchantTarget: provider === 'Airtel Money' 
      ? (settings?.airtelNumber || '+260 770 185858') 
      : (settings?.mtnMomoCode || '0963098853')
  };

  return (
    <div className="space-y-6" id="momo-payment-processor">
      {/* 1. IDLE OR INITIAL FORM VIEW */}
      {(status === 'idle' || status === 'validating') && (
        <form onSubmit={handleInitiatePayment} className="space-y-5" id="payment-initiation-form">
          <div className="space-y-2">
            <span className="text-[10px] uppercase tracking-widest font-bold text-brand-gold">National Payment Integration</span>
            <h3 className="text-sm font-serif font-semibold text-brand-ink">Select Zambian Mobile Network</h3>
            
            <div className="grid grid-cols-3 gap-2" id="provider-selector">
              {[
                { name: 'MTN Mobile Money' as MoMoProvider, displayName: 'MTN', color: 'border-yellow-400 text-yellow-900 bg-yellow-400/15' },
                { name: 'Airtel Money' as MoMoProvider, displayName: 'Airtel', color: 'border-red-500 text-red-900 bg-red-500/15' },
                { name: 'Zamtel Kwacha' as MoMoProvider, displayName: 'Zamtel', color: 'border-green-600 text-green-950 bg-green-600/15' }
              ].map((prov) => (
                <button
                  key={prov.name}
                  id={`btn-prov-${prov.displayName.toLowerCase()}`}
                  type="button"
                  onClick={() => setProvider(prov.name)}
                  className={`p-3 rounded-2xl border text-[10px] font-black uppercase tracking-wider text-center transition-all ${
                    provider === prov.name 
                      ? `${prov.color} shadow-lg scale-[1.03]` 
                      : 'border-brand-ink/10 bg-white text-brand-ink/50 opacity-70 hover:opacity-100 hover:border-brand-ink/20'
                  }`}
                >
                  {prov.displayName}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2" id="phone-input-field-group">
            <label className="block text-[10px] uppercase tracking-widest font-black text-brand-ink/65">
              Subscriber Handset Number
            </label>
            <div className="relative">
              <input 
                id="input-momo-subscriber-phone"
                type="tel"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g., 0968123456"
                className="w-full bg-brand-ink/5 border border-brand-ink/10 focus:border-brand-gold focus:outline-none rounded-2xl p-4 text-sm font-mono tracking-widest text-brand-ink transition-colors"
                disabled={status === 'validating'}
              />
            </div>
            <p className="text-[8px] text-brand-ink/40 uppercase tracking-widest leading-relaxed">
              Zambian prefixes include Airtel (097/077), MTN (096/076), or Zamtel (095/075).
            </p>
          </div>

          {/* Secure Recipient Banner */}
          <div className="p-4 bg-brand-gold/10 border border-brand-gold/20 rounded-2xl space-y-1.5" id="secure-recipient-banner">
            <p className="text-[9px] uppercase tracking-wider font-extrabold text-brand-ink/80 flex items-center gap-1.5">
              <ShieldCheck size={11} className="text-brand-gold animate-pulse" />
              Secure Electronic Recipient Verification
            </p>
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-brand-ink/60">Registered Account Name:</span>
              <span className="font-bold text-brand-ink">{activeMerchantInfo.accountHolder}</span>
            </div>
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="text-brand-ink/60">Active Till/Dial Number:</span>
              <span className="font-bold text-brand-gold">{activeMerchantInfo.merchantTarget}</span>
            </div>
          </div>

          {errorMessage && (
            <div className="p-4 bg-red-50 rounded-2xl border border-red-100 flex gap-2.5 text-red-800 text-[10px] leading-relaxed" id="pp-error-container">
              <AlertCircle size={15} className="shrink-0 text-red-600 self-start mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            id="btn-pp-submit"
            type="submit"
            disabled={status === 'validating'}
            className="w-full bg-brand-gold text-brand-ink py-4.5 text-xs uppercase tracking-widest font-black hover:bg-brand-ink hover:text-brand-paper transition-all duration-500 rounded-xl flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            {status === 'validating' ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Validating Ledger Route...
              </>
            ) : (
              <>
                <Smartphone size={16} />
                Initiate Secure {provider.split(' ')[0]} PIN Push
              </>
            )}
          </button>
        </form>
      )}

      {/* 2. CONTACTING CARRIER & SENDING USSD INITIATION */}
      {status === 'contacting_carrier' && (
        <div className="py-20 text-center space-y-5" id="carrier-contacting-state">
          <div className="relative inline-block">
            <div className="w-16 h-16 border-2 border-brand-gold border-t-transparent rounded-full animate-spin font-sans" />
            <Smartphone className="absolute inset-0 m-auto text-brand-ink" size={20} />
          </div>
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.2em] font-black text-brand-gold">Secure Bank Bridge</p>
            <h3 className="text-sm font-serif font-bold text-brand-ink">Contacting National Carrier Gateway...</h3>
            <p className="text-[10px] text-brand-ink/50 max-w-xs mx-auto">
              Securing handshake with {provider} nodes for subscriber +{phoneNumber}. Please wait.
            </p>
          </div>
        </div>
      )}

      {/* 3. PIN PUSH PROMPT ACTIVE STATE */}
      {status === 'ussd_prompt' && (
        <div className="space-y-6 py-6" id="momo-ussd-active-state">
          <div className="text-center space-y-3">
            <div className="relative inline-block">
              <div className="w-16 h-16 border-4 border-brand-gold border-t-brand-ink rounded-full animate-spin" />
              <Smartphone className="absolute inset-0 m-auto text-brand-gold" size={22} id="phone-pulse" />
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.2em] font-black text-brand-gold">Awaiting PIN Authentication</p>
              <h3 className="text-lg font-serif font-bold text-brand-ink">Handset PIN Prompt Active</h3>
            </div>
          </div>

          {/* Interactive Steps display */}
          <div className="bg-brand-ink/[0.02] border border-brand-ink/5 rounded-2xl p-4 space-y-3.5" id="carrier-active-logs-grid">
            <span className="text-[9px] uppercase tracking-wider font-extrabold text-brand-gold">Carrier Transaction Log</span>
            
            <div className="space-y-3">
              {[
                { label: 'Carrier Handshake Verified', desc: 'Secure connection established on port 3000 callback receiver.', min: 0 },
                { label: 'Authorized push callback payload', desc: `Handset PIN-push modal dispatched to Airtel/MTN/Zamtel core.`, min: 1 },
                { label: 'Awaiting Subscriber PIN Verification', desc: `Client is entering secure wallet passcode on +${phoneNumber}.`, min: 2 },
                { label: 'Completed Bank settlement ledger entry', desc: `Confirming funds transfer into ${activeMerchantInfo.accountHolder} merchant wallet.`, min: 3 }
              ].map((val, idx) => (
                <div key={idx} className={`flex gap-3 text-left transition-opacity duration-500 ${progressStep >= idx ? 'opacity-100' : 'opacity-30'}`}>
                  <div className="shrink-0 flex flex-col items-center">
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[8px] font-black ${
                      progressStep >= idx 
                        ? 'bg-emerald-500 border-emerald-500 text-white' 
                        : 'border-brand-ink/20 text-brand-ink/40 bg-white'
                    }`}>
                      {progressStep > idx ? '✓' : idx + 1}
                    </div>
                    {idx < 3 && <div className={`w-[1px] h-6 ${progressStep > idx ? 'bg-emerald-500' : 'bg-brand-ink/10'}`} />}
                  </div>
                  <div className="space-y-0.5">
                    <p className={`text-[10px] font-bold ${progressStep >= idx ? 'text-brand-ink' : 'text-brand-ink/50'}`}>
                      {val.label}
                    </p>
                    <p className="text-[9px] text-brand-ink/50 max-w-[280px] leading-relaxed">
                      {val.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 bg-yellow-400/10 border border-yellow-400/20 rounded-2xl text-left text-[11px] leading-relaxed" id="pp-prompt-instructions">
            <p className="font-bold text-yellow-900 uppercase tracking-wider text-[9px] mb-1">💡 Mobile Money Guide:</p>
            <p className="text-brand-ink/75 font-mono">
              Please enter your Mobile Money PIN on your handset screen to approve the payment: <strong className="text-brand-ink font-sans">ZMW {amount}</strong>. session expires in <strong className="text-brand-gold font-sans">{countdown} seconds</strong>.
            </p>
          </div>
        </div>
      )}

      {/* 4. PAYMENT TRANSACTION FAILED STATE */}
      {status === 'failed' && (
        <div className="py-8 text-center space-y-5" id="pp-failed-state">
          <div className="w-16 h-16 bg-red-500/10 text-red-600 rounded-full flex items-center justify-center mx-auto animate-pulse" id="fail-icon">
            <AlertCircle size={32} />
          </div>
          <div className="space-y-1.5">
            <p className="text-[9px] uppercase tracking-[0.2em] font-black text-red-500">Transaction Terminated</p>
            <h3 className="text-lg font-serif font-bold text-brand-ink text-center">Settlement Blocked</h3>
            <p className="text-[10px] text-red-800 bg-red-50 p-4 rounded-2xl border border-red-100 max-w-xs mx-auto leading-relaxed">
              {errorMessage}
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              id="btn-pp-retry"
              type="button"
              onClick={() => {
                setStatus('idle');
                setErrorMessage('');
              }}
              className="flex-1 bg-brand-gold text-brand-ink py-4.5 rounded-xl text-xs uppercase tracking-widest font-black hover:bg-brand-ink hover:text-brand-paper transition-all flex items-center justify-center gap-1.5 shadow-sm"
            >
              <RefreshCcw size={14} />
              Try Again
            </button>
            {onCancel && (
              <button
                id="btn-pp-cancel"
                type="button"
                onClick={onCancel}
                className="flex-1 bg-brand-ink/5 text-brand-ink py-4.5 rounded-xl text-xs uppercase tracking-widest font-bold hover:bg-brand-ink/10 transition-all text-center"
              >
                Cancel Session
              </button>
            )}
          </div>
        </div>
      )}

      {/* 5. SUCCESS LEDGER VIEW */}
      {status === 'completed' && transaction && (
        <div className="space-y-5" id="pp-completed-state">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 bg-emerald-500/10 text-emerald-600 rounded-full flex items-center justify-center mx-auto" id="success-icon">
              <CheckCircle2 size={36} />
            </div>
            <p className="text-[9px] uppercase tracking-[0.2em] font-black text-emerald-600">Merchant settlement cleared</p>
            <h3 className="text-xl font-serif font-bold text-brand-ink">Payment Verified Securely</h3>
          </div>

          <div className="border border-brand-ink/10 rounded-2xl p-5 bg-white space-y-4 text-left shadow-sm">
            <h4 className="text-[9px] uppercase tracking-widest font-black text-brand-ink/50 border-b border-brand-ink/5 pb-2">Electronic Receipt Details</h4>
            
            <div className="space-y-2.5 text-xs font-mono">
              <div className="flex justify-between">
                <span className="opacity-40 uppercase tracking-widest text-[9px]">Receipt Ref:</span>
                <span className="font-bold text-right text-brand-ink select-all">{transaction.transactionId}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-40 uppercase tracking-widest text-[9px]">Operator:</span>
                <span className="font-bold text-right text-brand-gold">{transaction.provider}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-40 uppercase tracking-widest text-[9px]">Subscriber:</span>
                <span className="font-bold text-right text-brand-ink">{transaction.subscriberNumber}</span>
              </div>
              <div className="flex justify-between border-t border-brand-ink/5 pt-2 text-sm font-sans">
                <span className="font-bold uppercase tracking-widest text-[10px] text-brand-ink/60">Settled Amount:</span>
                <span className="font-bold text-emerald-600 text-right">ZMW {transaction.amount}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
