import { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface PaymentSettings {
  bankName: string;
  bankAccount: string;
  accountName: string;
  mtnMomoCode: string;
  airtelNumber: string;
  // Advanced Integration Fields (Zambian telecom & Google Maps API key updates)
  googleMapsPlatformKey?: string;
  twilioAccountSid?: string;
  twilioAuthToken?: string;
  twilioFromNumber?: string;
  twilioToNumber?: string;
  orderAlertWebhookUrl?: string;
}

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  bankName: "FNB Zambia",
  bankAccount: "5926922100189",
  accountName: "Isaac D. Banda",
  mtnMomoCode: "0963098853",
  airtelNumber: "+260 770 185858",
  googleMapsPlatformKey: "",
  twilioAccountSid: "",
  twilioAuthToken: "",
  twilioFromNumber: "",
  twilioToNumber: "",
  orderAlertWebhookUrl: ""
};

export function usePaymentSettings() {
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const docRef = doc(db, 'systemConfig', 'payment_settings');
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setSettings({
          bankName: data.bankName || DEFAULT_PAYMENT_SETTINGS.bankName,
          bankAccount: data.bankAccount || DEFAULT_PAYMENT_SETTINGS.bankAccount,
          accountName: data.accountName || DEFAULT_PAYMENT_SETTINGS.accountName,
          mtnMomoCode: data.mtnMomoCode || DEFAULT_PAYMENT_SETTINGS.mtnMomoCode,
          airtelNumber: data.airtelNumber || DEFAULT_PAYMENT_SETTINGS.airtelNumber,
          googleMapsPlatformKey: data.googleMapsPlatformKey || "",
          twilioAccountSid: data.twilioAccountSid || "",
          twilioAuthToken: data.twilioAuthToken || "",
          twilioFromNumber: data.twilioFromNumber || "",
          twilioToNumber: data.twilioToNumber || "",
          orderAlertWebhookUrl: data.orderAlertWebhookUrl || ""
        });
      } else {
        // Document doesn't exist, use default
        setSettings(DEFAULT_PAYMENT_SETTINGS);
      }
      setLoading(false);
    }, (error) => {
      // In non-admin cases, snapshot might throw if rules are tight, but they are open Read-only globally
      handleFirestoreError(error, OperationType.GET, 'systemConfig/payment_settings');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const updateSettings = async (newSettings: Partial<PaymentSettings>) => {
    const docRef = doc(db, 'systemConfig', 'payment_settings');
    const updated = {
      ...settings,
      ...newSettings,
      updatedAt: new Date().toISOString()
    };
    try {
      await setDoc(docRef, updated);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'systemConfig/payment_settings');
    }
  };

  return { settings, loading, updateSettings };
}
