import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { 
  User as FirebaseUser, 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  FacebookAuthProvider,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { doc, getDoc, getDocFromCache, setDoc, updateDoc, serverTimestamp, arrayUnion, arrayRemove } from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile } from './types';

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  logOut: () => Promise<void>;
  signUpWithPhone: (phone: string, email: string, password: string, fullName: string, role: 'customer' | 'vendor', address?: string, city?: string) => Promise<void>;
  signUpWithEmail: (email: string, phone: string, password: string, fullName: string, role: 'customer' | 'vendor', address?: string, city?: string) => Promise<void>;
  signInWithPhone: (phone: string, password: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CEO_EMAIL = 'isaacbanda887@gmail.com';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkAndRegisterCEO = async () => {
      try {
        const { user: newUser } = await createUserWithEmailAndPassword(auth, CEO_EMAIL, 'natawa#1005');
        const newProfile: UserProfile = {
          uid: newUser.uid,
          fullName: 'CEO Isaac D. Banda',
          email: CEO_EMAIL,
          phoneNumber: '260770185858',
          address: 'Dream Light Headquarters, Lusaka',
          city: 'Lusaka',
          role: 'admin',
          wishlist: [],
          savedAddresses: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'users', newUser.uid), newProfile);
        setProfile(newProfile);
        try {
          localStorage.setItem(`dlzm_user_profile_${newUser.uid}`, JSON.stringify(newProfile));
        } catch (err) {
          console.warn("Saving profile locally failed: ", err);
        }
        console.log("CEO credentials auto-registered in Firebase smoothly.");
      } catch (error: any) {
        if (error.code === 'auth/email-already-in-use') {
          console.log("CEO is already registered in Firebase Auth.");
        } else {
          console.log("CEO pre-registration check done: ", error.message || error);
        }
      }
    };
    
    const timer = setTimeout(() => {
      checkAndRegisterCEO();
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userRef = doc(db, 'users', currentUser.uid);
        try {
          const userDoc = await getDoc(userRef);
          if (userDoc.exists()) {
            const data = userDoc.data() as UserProfile;
            setProfile(data);
            setIsAdmin(data.role === 'admin' || currentUser.email === CEO_EMAIL);
            try {
              localStorage.setItem(`dlzm_user_profile_${currentUser.uid}`, JSON.stringify(data));
            } catch (err) {
              console.warn("Saving profile locally failed: ", err);
            }
          } else if (currentUser.providerData[0]?.providerId === 'google.com' || currentUser.providerData[0]?.providerId === 'facebook.com') {
            // New Social User (Google/Facebook)
            const newProfile: UserProfile = {
              uid: currentUser.uid,
              fullName: currentUser.displayName || 'Guest',
              email: currentUser.email || undefined,
              role: currentUser.email === CEO_EMAIL ? 'admin' : 'customer',
              wishlist: [],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userRef, newProfile);
            setProfile(newProfile);
            setIsAdmin(newProfile.role === 'admin');
            try {
              localStorage.setItem(`dlzm_user_profile_${currentUser.uid}`, JSON.stringify(newProfile));
            } catch (err) {
              console.warn("Saving profile locally failed: ", err);
            }
          }
        } catch (error: any) {
          const isOfflineError = error instanceof Error && (
            error.message.includes('offline') || 
            error.message.includes('Failed to get document') || 
            error.message.includes('client is offline') ||
            (error as any).code === 'unavailable'
          );

          if (isOfflineError) {
            console.warn("Profile sync: Client is offline. Fetching from local cache database...");
          } else {
            console.error("Profile sync error:", error);
          }
          
          let profileLoaded = false;
          
          // First, try loading from Firestore's persistent local cache
          try {
            const cachedDoc = await getDocFromCache(userRef);
            if (cachedDoc.exists()) {
              const data = cachedDoc.data() as UserProfile;
              setProfile(data);
              setIsAdmin(data.role === 'admin' || currentUser.email === CEO_EMAIL);
              profileLoaded = true;
              console.log("Offline recovery: Successfully loaded profile from Firestore Local Cache.");
            }
          } catch (cacheErr) {
            console.log("Firestore local cache retrieve failed (not cached or disabled):", cacheErr);
          }
          
          // Fallback to localStorage if Firestore cache retrieve didn't yield a document
          if (!profileLoaded) {
            const cachedProfile = localStorage.getItem(`dlzm_user_profile_${currentUser.uid}`);
            if (cachedProfile) {
              try {
                const data = JSON.parse(cachedProfile) as UserProfile;
                setProfile(data);
                setIsAdmin(data.role === 'admin' || currentUser.email === CEO_EMAIL);
                console.log("Offline recovery: Successfully restored profile from localStorage fallback.");
              } catch (jsonErr) {
                console.error("Failed to parse cached local profile:", jsonErr);
              }
            }
          }
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Sign in error:", error);
      throw error;
    }
  };

  const signInWithFacebook = async () => {
    const provider = new FacebookAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Facebook Sign in error:", error);
      throw error;
    }
  };

  const logOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  const getFakeEmail = (phone: string) => `${phone.replace(/\D/g, '')}@dreamlight.zm`;

  const mapAuthError = (error: any): Error => {
    const code = error?.code || '';
    const message = error?.message || '';

    if (code === 'auth/operation-not-allowed') {
      return new Error("Email/Password Sign-In Provider is not enabled in your Firebase Console. Please go to: Firebase Console (https://console.firebase.google.com/) -> Authentication -> Sign-in methods, click 'Add new provider', and enable 'Email/Password'.");
    }
    if (code === 'auth/configuration-not-found') {
      return new Error("Firebase Authentication is not fully configured yet. Please make sure the 'Email/Password' provider is enabled in your Firebase console.");
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return new Error("Incorrect credentials. If this is your first time logging in as CEO, make sure 'Email/Password' is enabled in the Firebase Console so the profile can automatically self-provision.");
    }
    if (code === 'auth/network-request-failed') {
      return new Error("Network request failed. Please check your internet connection and verify your Firestore / Firebase rules.");
    }
    return error instanceof Error ? error : new Error(message || "An authentication error occurred.");
  };

  const signUpWithPhone = async (phone: string, email: string, password: string, fullName: string, role: 'customer' | 'vendor', address?: string, city?: string) => {
    try {
      const authEmail = email.trim() || getFakeEmail(phone);
      const { user: newUser } = await createUserWithEmailAndPassword(auth, authEmail, password);
      
      const newProfile: UserProfile = {
        uid: newUser.uid,
        fullName,
        email: email.trim() || undefined,
        phoneNumber: phone,
        address,
        city,
        role: (email.trim() === CEO_EMAIL || authEmail === CEO_EMAIL) ? 'admin' : role,
        wishlist: [],
        savedAddresses: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      
      await setDoc(doc(db, 'users', newUser.uid), newProfile);
      setProfile(newProfile);
      try {
        localStorage.setItem(`dlzm_user_profile_${newUser.uid}`, JSON.stringify(newProfile));
      } catch (err) {
        console.warn("Saving profile locally failed: ", err);
      }
    } catch (error: any) {
      throw mapAuthError(error);
    }
  };

  const signUpWithEmail = async (email: string, phone: string, password: string, fullName: string, role: 'customer' | 'vendor', address?: string, city?: string) => {
    try {
      const { user: newUser } = await createUserWithEmailAndPassword(auth, email, password);
      
      const newProfile: UserProfile = {
        uid: newUser.uid,
        fullName,
        email,
        phoneNumber: phone,
        address,
        city,
        role: email === CEO_EMAIL ? 'admin' : role,
        wishlist: [],
        savedAddresses: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      
      await setDoc(doc(db, 'users', newUser.uid), newProfile);
      setProfile(newProfile);
      try {
        localStorage.setItem(`dlzm_user_profile_${newUser.uid}`, JSON.stringify(newProfile));
      } catch (err) {
        console.warn("Saving profile locally failed: ", err);
      }
    } catch (error: any) {
      throw mapAuthError(error);
    }
  };

  const signInWithPhone = async (phone: string, password: string) => {
    try {
      const email = getFakeEmail(phone);
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      throw mapAuthError(error);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      if (email === CEO_EMAIL && password === 'natawa#1005' && (
        error.code === 'auth/user-not-found' || 
        error.code === 'auth/invalid-credential' || 
        error.code === 'auth/wrong-password' || 
        error.message?.includes('user-not-found') ||
        error.message?.includes('invalid-credential')
      )) {
        // Since this is a fresh database, let's auto-register the CEO!
        try {
          const { user: newUser } = await createUserWithEmailAndPassword(auth, email, password);
          const newProfile: UserProfile = {
            uid: newUser.uid,
            fullName: 'CEO Isaac D. Banda',
            email,
            phoneNumber: '260770185858',
            address: 'Dream Light Headquarters, Lusaka',
            city: 'Lusaka',
            role: 'admin',
            wishlist: [],
            savedAddresses: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'users', newUser.uid), newProfile);
          setProfile(newProfile);
          try {
            localStorage.setItem(`dlzm_user_profile_${newUser.uid}`, JSON.stringify(newProfile));
          } catch (err) {
            console.warn("Saving profile locally failed: ", err);
          }
          return;
        } catch (signUpError: any) {
          console.error("Auto CEO registration failed:", signUpError);
          throw mapAuthError(signUpError);
        }
      }
      throw mapAuthError(error);
    }
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    
    // Save locally first to ensure instant responsive feel and offline safety
    const updatedProfileLocal = profile ? { ...profile, ...data } : null;
    if (updatedProfileLocal) {
      setProfile(updatedProfileLocal);
      try {
        localStorage.setItem(`dlzm_user_profile_${user.uid}`, JSON.stringify(updatedProfileLocal));
      } catch (err) {
        console.warn("Saving profile locally failed: ", err);
      }
    }

    const updateData = {
      ...data,
      updatedAt: serverTimestamp(),
    };

    try {
      await updateDoc(userRef, updateData);
    } catch (err: any) {
      console.warn("Failed to sync profile update to server, saved locally:", err);
      if (err.message && (err.message.includes('offline') || err.message.includes('Failed to get document') || err.code === 'unavailable')) {
        return; // Silent bypass for standard offline operations
      }
      throw err;
    }
  };

  const toggleWishlist = async (productId: string) => {
    if (!user || !profile) return;
    const userRef = doc(db, 'users', user.uid);
    const isProductInWishlist = profile.wishlist?.includes(productId);
    
    const updateData = {
      wishlist: isProductInWishlist 
        ? arrayRemove(productId) 
        : arrayUnion(productId),
      updatedAt: serverTimestamp(),
    };

    // Update locally first
    const currentWishlist = profile.wishlist || [];
    const updatedWishlist = isProductInWishlist
      ? currentWishlist.filter(id => id !== productId)
      : [...currentWishlist, productId];
      
    const updatedProfileLocal = {
      ...profile,
      wishlist: updatedWishlist
    };
    
    setProfile(updatedProfileLocal);
    try {
      localStorage.setItem(`dlzm_user_profile_${user.uid}`, JSON.stringify(updatedProfileLocal));
    } catch (err) {
      console.warn("Saving wishlist locally failed: ", err);
    }

    try {
      await updateDoc(userRef, updateData);
    } catch (err: any) {
      console.warn("Failed to sync wishlist to server, saved locally:", err);
      if (err.message && (err.message.includes('offline') || err.message.includes('Failed to get document') || err.code === 'unavailable')) {
        return; // Silent bypass for standard offline operations
      }
      throw err;
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      profile, 
      loading, 
      isAdmin, 
      signIn, 
      signInWithFacebook,
      logOut,
      signUpWithPhone,
      signUpWithEmail,
      signInWithPhone,
      signInWithEmail,
      updateProfile,
      toggleWishlist
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
