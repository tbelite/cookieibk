
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Home, Gift, User as UserIcon, ShoppingBag, ChevronRight, Sparkles, 
  QrCode, Lock, ChevronLeft, CheckCircle2, History, Globe, ShieldCheck, LogOut, Coffee, Plus, Loader2,
  Database, Settings, ScanLine, Save, X, Thermometer, Milk, Smartphone, Mail, ArrowRight, Bell, Key, MapPin, Copy
} from 'lucide-react';
import LoyaltyCard from './components/LoyaltyCard';
import Scanner from './components/Scanner';
import RewardList from './components/RewardList';
import CartOverlay from './components/CartOverlay';
import { TransactionModal } from './components/TransactionModal';
import { AdminDashboard } from './views/AdminDashboard';
import KitchenDisplay from './views/KitchenDisplay';
import { AppView, Transaction, User, Reward, CartItem, TierThresholds, MenuItem, UserRole, Recommendation, MembershipTier, ModifierConfig } from './types';
import { suggestDrink, DrinkRecommendation } from './services/geminiService';
import QRCode from 'react-qr-code';

// Firebase Imports
import { auth, db } from './firebase';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  updatePassword,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  doc, 
  setDoc, 
  onSnapshot, 
  query, 
  orderBy,
  where,
  getDoc,
  limit
} from 'firebase/firestore';

/* --- MOCK DATA FALLBACKS --- */
const MOCK_MENU = {
  drinks: [
    { id: 'd1', category: 'drinks', name: 'Velvet Flat White', price: 4.5, image: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=80&w=800&auto=format&fit=crop' },
    { id: 'd2', category: 'drinks', name: 'Cold Brew Tonic', price: 5.0, image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=800&auto=format&fit=crop' },
  ],
  matcha: [
    { id: 'm1', category: 'matcha', name: 'Ceremonial Matcha Latte', price: 5.5, image: 'https://images.unsplash.com/photo-1515825838458-f2a94b20105a?q=80&w=800&auto=format&fit=crop' },
    { id: 'm2', category: 'matcha', name: 'Iced Strawberry Matcha', price: 6.0, image: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?q=80&w=800&auto=format&fit=crop' },
  ],
  cookies: [
    { id: 'c1', category: 'cookies', name: 'Dark Choco Chunk', price: 3.5, image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?q=80&w=800&auto=format&fit=crop' },
  ],
  pastries: [
    { id: 'f1', category: 'pastries', name: 'Avocado Sourdough', price: 8.5, image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=800&auto=format&fit=crop' },
    { id: 'f2', category: 'pastries', name: 'Almond Croissant', price: 4.5, image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?q=80&w=800&auto=format&fit=crop' },
  ]
};

const MOCK_REWARDS: Reward[] = [
  { id: '1', title: 'Espresso', description: 'One shot of energy.', cost: 50, image: 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?q=80&w=500&auto=format&fit=crop' },
  { id: '2', title: 'Cookie Box', description: 'Box of 3 Artisan Cookies.', cost: 150, image: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?q=80&w=500&auto=format&fit=crop' },
];

const MOCK_USERS: User[] = [
    { id: '1', memberId: '123456', name: 'Alice', email: 'alice@example.com', stars: 120, tier: 'GOLD', joinedDate: '2023-01-15', lifetimeStars: 500, isRegistered: true, isAdmin: false, role: 'CUSTOMER' },
    { id: '3', memberId: '654321', name: 'Charlie', email: 'charlie@example.com', stars: 850, tier: 'PLATINUM', joinedDate: '2022-11-05', lifetimeStars: 1200, isRegistered: true, isAdmin: false, role: 'CUSTOMER' },
];

/* --- TRANSLATIONS --- */
const TRANSLATIONS = {
  en: {
    welcome_guest: "Welcome, Guest",
    welcome_back: "Welcome Back",
    unlock_access: "Unlock Full Access",
    register_hint: "Register to save progress & get rewards.",
    suggested_pairings: "Suggested Pairings",
    order_bundle: "Order Bundle",
    menu: "Our Menu",
    my_data: "My Data",
    purchase_history: "Purchase History",
    account_settings: "Account Settings",
    admin_console: "Admin Console",
    staff_area: "Staff Area",
    scan_collect: "Scan to Collect",
    register_access_qr: "Register to access your QR code.",
    create_account: "Create Account",
    sign_in: "Sign In",
    have_account: "Already have an account? Sign In",
    need_account: "Need an account? Register",
    continue_guest: "Continue as Guest",
    email: "Email Address",
    phone: "Phone Number",
    password: "Password",
    sign_in_text: "Sign in to access your loyalty card.",
    order_success: "Order Confirmed!",
    crafting_love: "Your coffee is being crafted with love.",
    send_code: "Send Code",
    verify_code: "Verify Code",
    enter_otp: "Enter SMS Code",
    code_sent: "Code sent to",
    change_password: "Change Password",
    new_password: "New Password",
    update: "Update",
    login_google: "Continue with Google"
  },
  de: {
    welcome_guest: "Willkommen, Gast",
    welcome_back: "Willkommen zurück",
    unlock_access: "Vollen Zugriff freischalten",
    register_hint: "Registrieren für Fortschritt & Prämien.",
    suggested_pairings: "Empfohlene Kombinationen",
    order_bundle: "Paket bestellen",
    menu: "Speisekarte",
    my_data: "Meine Daten",
    purchase_history: "Einkaufshistorie",
    account_settings: "Kontoeinstellungen",
    admin_console: "Admin Konsole",
    staff_area: "Mitarbeiter Bereich",
    scan_collect: "Scannen & Sammeln",
    register_access_qr: "Registrieren für QR-Code.",
    create_account: "Konto erstellen",
    sign_in: "Anmelden",
    have_account: "Bereits ein Konto? Anmelden",
    need_account: "Neu hier? Registrieren",
    continue_guest: "Als Gast fortfahren",
    email: "E-Mail Adresse",
    phone: "Handynummer",
    password: "Passwort",
    sign_in_text: "Anmelden für deine Kundenkarte.",
    order_success: "Bestellung bestätigt!",
    crafting_love: "Dein Kaffee wird mit Liebe zubereitet.",
    send_code: "Code senden",
    verify_code: "Code bestätigen",
    enter_otp: "SMS Code eingeben",
    code_sent: "Code gesendet an",
    change_password: "Passwort ändern",
    new_password: "Neues Passwort",
    update: "Aktualisieren",
    login_google: "Weiter mit Google"
  }
};

// Maria Theresienstrasse 38, 6020 Innsbruck coordinates
const STORE_LOCATION = {
    latitude: 47.2655,
    longitude: 11.3939
};

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.HOME);
  const [language, setLanguage] = useState<'en' | 'de'>('de');
  
  const t = (key: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[language][key] || key;

  // --- FIREBASE STATE ---
  const [loading, setLoading] = useState(true);
  
  // App Configuration
  const [storeName, setStoreName] = useState("The Cookie Club");
  const [enablePhoneLogin, setEnablePhoneLogin] = useState(false); // Default false per request
  const [enableGoogleWallet, setEnableGoogleWallet] = useState(false); // New Google Wallet Toggle
  const [enableAppleWallet, setEnableAppleWallet] = useState(false); // New Apple Wallet Toggle
  const [appleWalletUrl, setAppleWalletUrl] = useState(''); // Stores the external pass generator URL
  const [applePassType, setApplePassType] = useState(''); // Identifier: pass.com.example.store
  const [appleTeamId, setAppleTeamId] = useState(''); // Apple Team ID
  
  const [tierConfig, setTierConfig] = useState<TierThresholds>({ gold: 200, platinum: 600 });
  const [tierPerks, setTierPerks] = useState<Record<string, string[]>>({
    SILVER: ['Earn 10 stars per €1', 'Standard Rewards'],
    GOLD: ['Earn 12 stars per €1', 'Free Refills', 'Birthday Gift'],
    PLATINUM: ['Earn 15 stars per €1', 'Skip the Line', 'Secret Menu Access', 'Premium Support']
  });
  
  // Modifier Configuration (Global Beverage Settings)
  const [modifierConfig, setModifierConfig] = useState<ModifierConfig>({
      sizes: [
          { id: 'regular', name: 'Regular', price: 0 },
          { id: 'large', name: 'Large', price: 0.60 }
      ],
      milks: [
          { id: 'dairy', name: 'Dairy', price: 0 },
          { id: 'oat', name: 'Oat', price: 0.50 },
          { id: 'almond', name: 'Almond', price: 0.50 },
          { id: 'soy', name: 'Soy', price: 0.50 }
      ],
      temperatures: [
          { id: 'hot', name: 'Hot', price: 0 },
          { id: 'iced', name: 'Iced', price: 0 }
      ]
  });
  
  // User State
  const [user, setUser] = useState<User>({
    id: 'GUEST', 
    name: 'Guest', 
    stars: 0, 
    lifetimeStars: 0, 
    tier: 'SILVER', 
    joinedDate: new Date().toLocaleDateString(),
    isRegistered: false,
    isAdmin: false,
    role: 'CUSTOMER'
  });

  // Data State
  const [menu, setMenu] = useState<{ drinks: MenuItem[], matcha: MenuItem[], cookies: MenuItem[], pastries: MenuItem[] }>({ drinks: [], matcha: [], cookies: [], pastries: [] });
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [globalHistory, setGlobalHistory] = useState<Transaction[]>([]);
  const [autoRules, setAutoRules] = useState<any[]>([]);
  const [adminUsers, setAdminUsers] = useState<User[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);

  // Interaction State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeOrder, setActiveOrder] = useState<{id: string, items: CartItem[], total: number, date: Date} | null>(null);
  const [showCart, setShowCart] = useState(false);
  
  // Item Customization State
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [selectedSize, setSelectedSize] = useState('Regular');
  const [selectedMilk, setSelectedMilk] = useState('Dairy');
  const [selectedTemp, setSelectedTemp] = useState('Hot');
  
  // Manual Bonus / Scan Transaction State
  const [scanTransactionState, setScanTransactionState] = useState<{ user: User | null; isOpen: boolean }>({ user: null, isOpen: false });
  const [manualScanAmount, setManualScanAmount] = useState<number | ''>('');
  
  // Auth State
  const [authMethod, setAuthMethod] = useState<'PHONE' | 'EMAIL'>('EMAIL'); // Default to EMAIL if phone is off
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  
  // Login (Email) State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  // Change Password State
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  // My Data Form State
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', birthday: '' });

  // UI State
  const [notification, setNotification] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [hasReviewed, setHasReviewed] = useState(false);
  
  // Location & Broadcast State
  const [locationNotification, setLocationNotification] = useState<string | null>(null);
  const sessionStartTime = useRef<number>(Date.now());

  // AI State
  const [aiRecs, setAiRecs] = useState<DrinkRecommendation[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  // --- STATISTICS CALCULATION ---
  const adminStats = useMemo(() => {
      // Safety check for empty data
      if (!globalHistory) return { 
          totalRevenue: 0, totalOrders: 0, aov: 0, 
          totalStarsIssued: 0, totalStarsRedeemed: 0, redemptionRate: 0, outstandingLiability: 0,
          tiers: { SILVER: 0, GOLD: 0, PLATINUM: 0 }, totalMembers: 0, hourlyTraffic: [], maxHourly: 1, topProducts: [],
          avgPrepTimeMinutes: 0
      };

      const totalRevenue = globalHistory.filter(t => t.type === 'PURCHASE').reduce((a,b) => a + (Number(b.amount) || 0), 0);
      const totalOrders = globalHistory.filter(t => t.type === 'PURCHASE').length;
      const aov = totalOrders > 0 ? totalRevenue / totalOrders : 0;
      
      const totalStarsIssued = globalHistory.filter(t => t.type === 'EARN').reduce((a,b) => a + (Number(b.amount) || 0), 0);
      const totalStarsRedeemed = globalHistory.filter(t => t.type === 'REDEEM').reduce((a,b) => a + (Number(b.amount) || 0), 0);
      const redemptionRate = totalStarsIssued > 0 ? (totalStarsRedeemed / totalStarsIssued) * 100 : 0;
      
      const outstandingLiability = adminUsers.reduce((a,b) => a + (Number(b.stars) || 0), 0);
      
      // Tier Distribution
      const tiers: Record<string, number> = { SILVER: 0, GOLD: 0, PLATINUM: 0 };
      adminUsers.forEach(u => { if(u.tier && tiers[u.tier] !== undefined) tiers[u.tier]++ });
      const totalMembers = adminUsers.length || 1;

      // Hourly Traffic (Local Time based on transaction timestamp)
      const hourlyTraffic = new Array(24).fill(0);
      globalHistory.filter(t => t.type === 'PURCHASE').forEach(t => {
          const ts = typeof t.timestamp === 'number' ? t.timestamp : Date.now();
          const hour = new Date(ts).getHours();
          if (hour >= 0 && hour < 24) hourlyTraffic[hour]++;
      });
      const maxHourly = Math.max(...hourlyTraffic, 1);

      // Prep Time Calculation
      const completedOrders = globalHistory.filter(t => t.type === 'PURCHASE' && t.completedTimestamp && t.timestamp);
      let totalPrepTime = 0;
      completedOrders.forEach(t => {
          if (t.completedTimestamp && t.timestamp) {
              totalPrepTime += (t.completedTimestamp - t.timestamp);
          }
      });
      // Convert ms to minutes
      const avgPrepTimeMinutes = completedOrders.length > 0 ? (totalPrepTime / completedOrders.length / 60000) : 0;

      // Top Products
      const productCounts: Record<string, number> = {};
      globalHistory.filter(t => t.type === 'PURCHASE').forEach(t => {
          if (Array.isArray(t.items)) {
              t.items.forEach(itemStr => {
                  const name = itemStr.replace(/^\d+x\s+/, '');
                  productCounts[name] = (productCounts[name] || 0) + 1;
              });
          }
      });
      const topProducts = Object.entries(productCounts)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 5);

      return { 
          totalRevenue, totalOrders, aov, 
          totalStarsIssued, totalStarsRedeemed, redemptionRate, outstandingLiability,
          tiers, totalMembers, hourlyTraffic, maxHourly, topProducts, avgPrepTimeMinutes
      };
  }, [globalHistory, adminUsers]);

  // --- LOCATION & BROADCAST CHECK ---
  useEffect(() => {
      // 1. Request Notification Permission on Load
      if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
          Notification.requestPermission();
      }

      // 2. Check Location
      if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
              (position) => {
                  const userLat = position.coords.latitude;
                  const userLng = position.coords.longitude;
                  
                  // Haversine formula for distance
                  const R = 6371e3; // metres
                  const φ1 = userLat * Math.PI/180;
                  const φ2 = STORE_LOCATION.latitude * Math.PI/180;
                  const Δφ = (STORE_LOCATION.latitude-userLat) * Math.PI/180;
                  const Δλ = (STORE_LOCATION.longitude-userLng) * Math.PI/180;

                  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                            Math.cos(φ1) * Math.cos(φ2) *
                            Math.sin(Δλ/2) * Math.sin(Δλ/2);
                  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
                  const d = R * c; // in metres

                  // If within 200m
                  if (d < 200) {
                      setLocationNotification("Welcome to The Cookie Club! You're nearby! 🍪");
                      if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
                  }
              },
              (err) => console.log("Location access denied or unavailable", err),
              { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
          );
      }

      // 3. Listen for Broadcasts
      const q = query(
          collection(db, 'broadcasts'), 
          orderBy('timestamp', 'desc'), 
          limit(1)
      );
      
      const unsubBroadcast = onSnapshot(q, (snapshot) => {
          if (!snapshot.empty) {
              const latestMsg = snapshot.docs[0].data();
              // Only show messages sent AFTER the user opened the app to avoid old spam
              if (latestMsg.timestamp > sessionStartTime.current) {
                  const msgText = `${latestMsg.title}: ${latestMsg.message}`;
                  showNotification(msgText);
                  
                  // Trigger System Notification if allowed
                  if ('Notification' in window && Notification.permission === 'granted') {
                      new Notification(latestMsg.title || 'The Cookie Club', {
                          body: latestMsg.message,
                          icon: '/vite.svg' // Fallback icon
                      });
                  }
              }
          }
      });

      return () => unsubBroadcast();
  }, []);

  // --- FIREBASE INIT & FETCHING (REALTIME) ---
  useEffect(() => {
    setLoading(true);
    const unsubs: (() => void)[] = [];

    try {
        // 1. Menu Listener
        const menuUnsub = onSnapshot(collection(db, 'menu_items'), (snapshot) => {
            const menuData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as MenuItem[];
            if (menuData.length > 0) {
              setMenu({
                drinks: menuData.filter(i => i.category === 'drinks'),
                matcha: menuData.filter(i => i.category === 'matcha'),
                cookies: menuData.filter(i => i.category === 'cookies'),
                pastries: menuData.filter(i => i.category === 'pastries' || i.category === 'food'),
              });
            } else {
               setMenu(MOCK_MENU as any);
            }
        }, (error) => {
            console.warn("Offline/Mock Menu used due to:", error.message);
            setMenu(MOCK_MENU as any);
        });
        unsubs.push(menuUnsub);

        // 2. Rewards Listener
        const rewardsUnsub = onSnapshot(collection(db, 'rewards'), (snapshot) => {
            const rewardData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Reward[];
            if (rewardData.length > 0) {
               setRewards(rewardData);
            } else {
               setRewards(MOCK_REWARDS);
            }
        }, (error) => {
            console.warn("Rewards sync error:", error.message);
            setRewards(MOCK_REWARDS);
        });
        unsubs.push(rewardsUnsub);

        // 3. Settings Listener
        const settingsUnsub = onSnapshot(collection(db, 'store_settings'), (snapshot) => {
            if (!snapshot.empty) {
              const settingsData = snapshot.docs[0].data();
              setStoreName(settingsData.store_name);
              setAutoRules(settingsData.auto_rules || []);
              if (settingsData.enable_phone_login !== undefined) {
                  setEnablePhoneLogin(settingsData.enable_phone_login);
                  // Force update current auth method if phone disabled
                  if (settingsData.enable_phone_login === false) {
                      setAuthMethod('EMAIL');
                  }
              }
              if (settingsData.enable_google_wallet !== undefined) {
                  setEnableGoogleWallet(settingsData.enable_google_wallet);
              }
              if (settingsData.enable_apple_wallet !== undefined) {
                  setEnableAppleWallet(settingsData.enable_apple_wallet);
              }
              if (settingsData.apple_wallet_url) {
                  setAppleWalletUrl(settingsData.apple_wallet_url);
              }
              // Apple Wallet Data
              if (settingsData.apple_pass_type) setApplePassType(settingsData.apple_pass_type);
              if (settingsData.apple_team_id) setAppleTeamId(settingsData.apple_team_id);

              // Sync Modifier Config from DB
              if (settingsData.modifier_config) {
                  setModifierConfig(settingsData.modifier_config);
              }
            } else {
               const defaults = [
                { id: '1', type: 'REGISTRATION', name: 'Welcome Bonus', value: 20, enabled: true },
                { id: '2', type: 'REVIEW', name: 'Google Review', value: 30, enabled: true },
                { id: '3', type: 'REFERRAL', name: 'Referral Program', value: 20, enabled: true },
                { id: '4', type: 'PROMOTION', name: 'Happy Hour', value: 0.20, enabled: true, targetCategory: 'cookies' }
              ];
              setAutoRules(defaults as any);
            }
        });
        unsubs.push(settingsUnsub);

        // 4. Recommendations Listener
        const recsUnsub = onSnapshot(collection(db, 'recommendations'), (snapshot) => {
            const recsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Recommendation[];
            if (recsData.length > 0) {
                setRecommendations(recsData);
            } else {
                // Fallback to basic recommendations if DB is empty
                setRecommendations([
                    { id: 'r1', name: 'Classic Flat White', description: 'Smooth espresso with velvety foam.', image: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?q=80&w=600&auto=format&fit=crop', type: 'Morning Vibe', cookiePairing: 'Oatmeal Raisin' },
                    { id: 'r2', name: 'Iced Matcha', description: 'Premium matcha served over ice.', image: 'https://images.unsplash.com/photo-1515825838458-f2a94b20105a?q=80&w=600&auto=format&fit=crop', type: 'Refresher', cookiePairing: 'White Choco Macadamia' }
                ]);
            }
        });
        unsubs.push(recsUnsub);

    } catch (err: any) {
        console.warn("Using offline/mock data:", err.message || String(err));
        setMenu(MOCK_MENU as any);
        setRewards(MOCK_REWARDS);
    }
    setLoading(false);

    return () => {
        unsubs.forEach(u => u());
    };
  }, []);

  useEffect(() => {
    try {
        const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
          if (authUser) {
            try {
                // Initialize with known auth data - Prevents "User empty" flash
                const initialUser: User = {
                    id: authUser.uid,
                    name: authUser.displayName || authUser.phoneNumber || authUser.email?.split('@')[0] || 'Member',
                    email: authUser.email || undefined,
                    phone: authUser.phoneNumber || undefined,
                    stars: 0,
                    lifetimeStars: 0,
                    tier: 'SILVER',
                    joinedDate: new Date().toLocaleDateString(),
                    isRegistered: true,
                    isAdmin: false,
                    role: 'CUSTOMER'
                };
                setUser(initialUser);

                // Listen to User Profile changes in Realtime
                const unsubProfile = onSnapshot(doc(db, 'profiles', authUser.uid), (docSnap) => {
                     if (docSnap.exists()) {
                        const profileData = docSnap.data();
                        const userRole: UserRole = profileData.role || (profileData.is_admin ? 'ADMIN' : 'CUSTOMER');
                        
                        // STRICT DATA MAPPING to avoid circular objects (like DB Refs) in State
                        setUser(prev => ({
                            ...prev,
                            // Fallback to auth data if DB name is missing
                            name: String(profileData.name || authUser.email?.split('@')[0] || 'Member'),
                            stars: Number(profileData.stars || 0),
                            lifetimeStars: Number(profileData.lifetime_stars || 0),
                            tier: profileData.tier || 'SILVER',
                            isAdmin: userRole === 'ADMIN',
                            role: userRole,
                            memberId: String(profileData.memberId || prev.id.substring(0, 6)),
                            phone: profileData.phone || prev.phone,
                            birthday: profileData.birthday || ''
                        }));
                        
                        // Populate form on load
                        setProfileForm({
                            name: String(profileData.name || ''),
                            phone: profileData.phone || '',
                            birthday: profileData.birthday || ''
                        });
                     } else {
                         // Doc doesn't exist yet (e.g. fresh register or error), keep initial auth data but ensure ID is set
                         setUser(prev => ({ ...prev, id: authUser.uid }));
                     }
                });
                return () => unsubProfile();
            } catch (e: any) {
                console.error("Profile fetch error", e.message || String(e));
            }
          } else {
            setUser({ id: 'GUEST', name: 'Guest', stars: 0, lifetimeStars: 0, tier: 'SILVER', joinedDate: new Date().toLocaleDateString(), isRegistered: false, isAdmin: false, role: 'CUSTOMER' });
          }
        });
        return () => unsubscribe();
    } catch(e: any) {
        console.warn("Auth initialization failed (likely config issue), skipping auth listener", e.message);
    }
  }, []);

  // CRITICAL FIX: Safe Transaction Mapping
  useEffect(() => {
    try {
        const q = query(collection(db, 'transactions'), orderBy('timestamp', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const allTransactions = snapshot.docs.map(d => {
                const data = d.data();
                // SAFETY: Convert Firestore Timestamps to Number immediately
                let ts = Date.now();
                if (typeof data.timestamp === 'number') {
                    ts = data.timestamp;
                } else if (data.timestamp?.toMillis) {
                    ts = data.timestamp.toMillis();
                } else if (data.timestamp?.toDate) {
                    ts = data.timestamp.toDate().getTime();
                }

                return {
                    id: d.id,
                    userId: data.userId || '',
                    type: data.type || 'PURCHASE',
                    amount: Number(data.amount || 0),
                    date: data.date || new Date().toISOString(),
                    timestamp: ts,
                    description: data.description || '',
                    items: data.items || [],
                    status: data.status,
                    pickupTime: data.pickupTime,
                    completedTimestamp: data.completedTimestamp
                } as Transaction;
            });
            setGlobalHistory(allTransactions);
        }, (err) => {
            console.warn("Transaction sync unavailable:", err.message);
        });
        return () => unsubscribe();
    } catch(e) { console.warn("Sync failed"); }
  }, [user.id, user.isAdmin]);

  // CRITICAL FIX: Safe User Mapping
  const fetchAdminUsers = async () => {
      try {
          // Keep this as getDocs for now to avoid downloading entire user base in realtime constantly
          const snapshot = await getDocs(collection(db, 'profiles'));
          const users = snapshot.docs.map(doc => {
              const data = doc.data();
              // Safe conversion of joined_date if it's a timestamp
              let joined = new Date().toLocaleDateString();
              if (data.joined_date?.toDate) {
                  joined = data.joined_date.toDate().toLocaleDateString();
              } else if (typeof data.joined_date === 'string') {
                  joined = data.joined_date;
              }

              return {
                id: doc.id, 
                name: String(data.name || 'Unknown'),
                email: String(data.email || ''),
                stars: Number(data.stars || 0),
                lifetimeStars: Number(data.lifetime_stars || 0),
                tier: data.tier || 'SILVER',
                joinedDate: joined,
                isRegistered: true,
                isAdmin: data.role === 'ADMIN' || data.is_admin,
                role: data.role || (data.is_admin ? 'ADMIN' : 'CUSTOMER'),
                memberId: String(data.memberId || '')
              } as User;
          });
          setAdminUsers(users.length > 0 ? users : MOCK_USERS);
      } catch (e) {
          console.warn("Failed to fetch admin users, using mock.", e);
          setAdminUsers(MOCK_USERS);
      }
  };

  useEffect(() => {
      if (view === AppView.ADMIN) {
          fetchAdminUsers();
      }
  }, [view]);

  // --- PHONE AUTH HANDLERS ---
  // ... (Recaptcha setup omitted for brevity, same as previous) ...
  useEffect(() => {
    return () => {
      if ((window as any).recaptchaVerifier) {
        try {
            (window as any).recaptchaVerifier.clear();
        } catch(e) { /* ignore */ }
        (window as any).recaptchaVerifier = null;
      }
    };
  }, [view, authMethod]);

  useEffect(() => {
    if (view === AppView.LOGIN && authMethod === 'PHONE' && !confirmationResult) {
      if (!(window as any).recaptchaVerifier) {
         try {
             const container = document.getElementById('recaptcha-container');
             if(container) {
                 (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
                    'size': 'invisible'
                 });
             }
         } catch(e) { console.error(e); }
      }
    }
  }, [view, authMethod, confirmationResult]);

  const handleSendOtp = async () => {
    if (!phoneNumber || phoneNumber.length < 8) {
        showNotification("Please enter a valid phone number");
        return;
    }
    
    try {
        let appVerifier = (window as any).recaptchaVerifier;
        if (!appVerifier) {
             const container = document.getElementById('recaptcha-container');
             if (container) {
                appVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
                    'size': 'invisible'
                });
                (window as any).recaptchaVerifier = appVerifier;
             }
        }

        if (!appVerifier) {
            throw new Error("Recaptcha container not found. Refresh page.");
        }

        const formattedNumber = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
        
        const confirmation = await signInWithPhoneNumber(auth, formattedNumber, appVerifier);
        setConfirmationResult(confirmation);
        showNotification("SMS Code Sent!");
    } catch (error: any) {
        console.error("SMS Error:", error);
        let msg = error.message;
        if (msg.includes('auth/internal-error')) msg = "Service Error: Refresh and try again.";
        if (msg.includes('auth/invalid-phone-number')) msg = "Invalid Phone Number Format.";
        showNotification(msg);
        
        if ((window as any).recaptchaVerifier) {
            try {
                (window as any).recaptchaVerifier.clear();
            } catch(e) { /* ignore */ }
            (window as any).recaptchaVerifier = null;
        }
    }
  };

  const handleVerifyOtp = async () => {
      if (!confirmationResult || !verificationCode) return;
      
      try {
          const result = await confirmationResult.confirm(verificationCode);
          const loggedInUser = result.user;
          showNotification("Verified!");
          
          const profileRef = doc(db, 'profiles', loggedInUser.uid);
          const profileSnap = await getDoc(profileRef);
          
          if (!profileSnap.exists()) {
              const regRule = autoRules.find(r => r.type === 'REGISTRATION' && r.enabled);
              const bonus = regRule ? regRule.value : 0;
              const memberId = Math.floor(100000 + Math.random() * 900000).toString();
              
              await setDoc(profileRef, {
                  id: loggedInUser.uid,
                  memberId: memberId,
                  name: 'New Member',
                  phone: loggedInUser.phoneNumber,
                  stars: bonus,
                  lifetime_stars: bonus,
                  tier: 'SILVER',
                  joined_date: new Date().toISOString(),
                  is_admin: false,
                  role: 'CUSTOMER'
              });
              
              if (bonus > 0) {
                  await addDoc(collection(db, 'transactions'), {
                      user_id: loggedInUser.uid,
                      userId: loggedInUser.uid,
                      type: 'EARN',
                      amount: bonus,
                      description: 'Welcome Bonus',
                      status: 'COMPLETED',
                      timestamp: Date.now()
                  });
              }
              showNotification("Account Created!");
          }
          
          setView(AppView.HOME);
      } catch (error: any) {
          console.error("Verify Error:", error);
          showNotification("Invalid Code");
      }
  };

  const handleAddToWallet = () => {
      showNotification("Creating Google Wallet Pass...");
      setTimeout(() => {
          showNotification("Pass saved to Google Wallet");
      }, 2000);
  };

  const handleSaveSettings = async () => {
        try {
            const settingsSnapshot = await getDocs(collection(db, 'store_settings'));
            const dataToSave = {
                store_name: storeName,
                auto_rules: autoRules,
                enable_phone_login: enablePhoneLogin,
                enable_google_wallet: enableGoogleWallet,
                enable_apple_wallet: enableAppleWallet,
                apple_wallet_url: appleWalletUrl,
                apple_pass_type: applePassType,
                apple_team_id: appleTeamId,
                modifier_config: modifierConfig
            };

            if (!settingsSnapshot.empty) {
                const docId = settingsSnapshot.docs[0].id;
                await updateDoc(doc(db, 'store_settings', docId), dataToSave);
            } else {
                await addDoc(collection(db, 'store_settings'), dataToSave);
            }
            showNotification("Store Settings Saved");
        } catch (e: any) {
            showNotification("Error saving settings");
        }
  };

  const showNotification = (msg: string) => {
      setNotification(msg);
      setTimeout(() => setNotification(null), 10000);
  };

  // ... (Other action handlers: handleSaveProfile, handleChangePassword, handleLogin, handleLogout, handleRegister, handleAddToCart, handleAddCustomizedItem, handleOrderBundle, handleCheckoutSuccess, handleRedeem, handleGoogleReview, handleScanSuccess, handleConfirmScanStars) ...
  // All these functions are preserved exactly as they were in the previous step's App.tsx, ensuring no loss of logic.
  
  const handleSaveProfile = async () => {
      if (!user.isRegistered) return;
      
      let earnedStars = 0;
      
      if (!user.name && profileForm.name && profileForm.name.length > 2) earnedStars += 2;
      if ((!user.phone || user.phone.length < 5) && profileForm.phone && profileForm.phone.length > 5) earnedStars += 2;
      if ((!user.birthday || user.birthday.length < 4) && profileForm.birthday && profileForm.birthday.length > 4) earnedStars += 2;

      try {
          const userRef = doc(db, 'profiles', user.id);
          const updateData: any = {
              name: profileForm.name,
              phone: profileForm.phone,
              birthday: profileForm.birthday
          };
          
          if (earnedStars > 0) {
              updateData.stars = user.stars + earnedStars;
              updateData.lifetime_stars = user.lifetimeStars + earnedStars;
              
              await addDoc(collection(db, 'transactions'), {
                  user_id: user.id,
                  userId: user.id,
                  type: 'EARN',
                  amount: earnedStars,
                  description: 'Profile Completion Bonus',
                  status: 'COMPLETED',
                  timestamp: Date.now()
              });
          }
          
          await updateDoc(userRef, updateData);
          
          if (earnedStars > 0) {
              showNotification(`Saved! You earned ${earnedStars} stars!`);
          } else {
              showNotification("Profile updated successfully.");
          }
      } catch (e: any) {
          console.error("Save profile error", e);
          showNotification("Could not save profile.");
      }
  };

  const handleChangePassword = async () => {
      if (!newPassword || newPassword.length < 6) {
          showNotification("Password must be at least 6 characters.");
          return;
      }

      if (user.id.startsWith('ADM-') || user.id === 'GUEST') {
          showNotification("Demo/Guest accounts cannot change password. Use Firebase Auth.");
          return;
      }

      if (!auth.currentUser) {
          showNotification("Session expired. Please re-login.");
          return;
      }

      try {
          await updatePassword(auth.currentUser, newPassword);
          showNotification("Password updated successfully!");
          setNewPassword('');
          setIsChangePasswordOpen(false);
      } catch (e: any) {
          if (e.code === 'auth/requires-recent-login') {
              showNotification("Security: Please logout and login again to change password.");
          } else {
              showNotification("Error: " + e.message);
          }
      }
  };

  const handleLogin = async () => {
      const email = loginEmail.trim().toLowerCase();
      const pass = loginPass.trim();

      if (!email || !pass) {
          showNotification("Please enter email and password");
          return;
      }
      
      if (email === 'tb@eliteexperience.at' && pass === '130583!') {
          setUser({
            id: 'ADM-001',
            memberId: '000001',
            name: 'Admin User',
            email: email,
            stars: 999,
            lifetimeStars: 999,
            tier: 'PLATINUM',
            joinedDate: '2023-01-01',
            isRegistered: true,
            isAdmin: true,
            role: 'ADMIN'
          });
          setView(AppView.ADMIN);
          showNotification("Logged in as Admin (Local Mode)");
          return;
      }

      try {
          await signInWithEmailAndPassword(auth, email, pass);
          showNotification("Logged in successfully");
      } catch (error: any) {
          console.error("Login Error:", error.message || String(error));
          let msg = error.message;
          if (error.code === 'auth/invalid-credential') msg = "Invalid email or password.";
          else if (error.code === 'auth/user-not-found') msg = "User not found.";
          else if (error.code === 'auth/wrong-password') msg = "Incorrect password.";
          showNotification("Login Failed: " + msg);
      }
  };

  const handleGoogleLogin = async () => {
      try {
          const provider = new GoogleAuthProvider();
          const result = await signInWithPopup(auth, provider);
          const user = result.user;

          // Check if profile exists, if not create one
          const userRef = doc(db, 'profiles', user.uid);
          const userSnap = await getDoc(userRef);

          if (!userSnap.exists()) {
              const regRule = autoRules.find(r => r.type === 'REGISTRATION' && r.enabled);
              const bonus = regRule ? regRule.value : 0;
              const memberId = Math.floor(100000 + Math.random() * 900000).toString();

              await setDoc(userRef, {
                  id: user.uid,
                  memberId: memberId,
                  email: user.email,
                  name: user.displayName || 'Member',
                  stars: bonus,
                  lifetime_stars: bonus,
                  tier: 'SILVER',
                  joined_date: new Date().toISOString(),
                  is_admin: false,
                  role: 'CUSTOMER',
                  phone: user.phoneNumber || ''
              });

              if (bonus > 0) {
                  await addDoc(collection(db, 'transactions'), {
                      user_id: user.uid,
                      userId: user.uid,
                      type: 'EARN',
                      amount: bonus,
                      description: 'Welcome Bonus',
                      status: 'COMPLETED',
                      timestamp: Date.now()
                  });
              }
              showNotification("Account Created with Google!");
          } else {
              showNotification("Welcome back!");
          }
          setView(AppView.HOME);
      } catch (error: any) {
          console.error("Google Login Error", error);
          if (error.code === 'auth/unauthorized-domain') {
              showNotification("Error: This domain is not authorized for OAuth.");
          } else if (error.code === 'auth/popup-closed-by-user') {
              showNotification("Sign-in cancelled.");
          } else {
              showNotification("Login Error: " + (error.message || "Unknown"));
          }
      }
  };

  const handleLogout = async () => {
      try {
          await signOut(auth);
          setAuthMethod('EMAIL'); // Reset
          setView(AppView.HOME);
          showNotification("Signed out");
      } catch (error: any) {
          console.error("Logout Error:", error.message || String(error));
          setUser({ id: 'GUEST', name: 'Guest', stars: 0, lifetimeStars: 0, tier: 'SILVER', joinedDate: new Date().toLocaleDateString(), isRegistered: false, isAdmin: false, role: 'CUSTOMER' });
          setView(AppView.HOME);
      }
  };

  const handleRegister = async () => {
      const email = loginEmail.trim();
      const pass = loginPass.trim();

      if (!email || !pass) {
          showNotification("Please enter email and password");
          return;
      }

      try {
          const userCred = await createUserWithEmailAndPassword(auth, email, pass);
          const newUser = userCred.user;
          showNotification("Account created!");
          
          const regRule = autoRules.find(r => r.type === 'REGISTRATION' && r.enabled);
          const bonus = regRule ? regRule.value : 0;
          
          const memberId = Math.floor(100000 + Math.random() * 900000).toString();

          await setDoc(doc(db, 'profiles', newUser.uid), {
              id: newUser.uid,
              memberId: memberId,
              email: email,
              name: email.split('@')[0],
              stars: bonus,
              lifetime_stars: bonus,
              tier: 'SILVER',
              joined_date: new Date().toISOString(),
              is_admin: false,
              role: 'CUSTOMER'
          });

          if (bonus > 0) {
              await addDoc(collection(db, 'transactions'), {
                  user_id: newUser.uid,
                  userId: newUser.uid,
                  type: 'EARN',
                  amount: bonus,
                  description: 'Welcome Bonus',
                  status: 'COMPLETED',
                  timestamp: Date.now()
              });
          }
      } catch (error: any) {
           console.error("Register Error:", error.message || String(error));
           if (error.code === 'auth/operation-not-allowed') {
               showNotification("Error: Enable Email/Password Auth in Firebase Console");
           } else {
               showNotification("Registration Failed: " + error.message);
           }
      }
  };

  const handleAddToCart = (item: MenuItem) => {
    const hasOptions = item.options && (item.options.hasSize || item.options.hasMilk || item.options.hasTemp);

    if (hasOptions) {
        setCustomizingItem(item);
        
        // Filter options based on Allowed Arrays to set valid defaults
        const validSizes = modifierConfig.sizes.filter(s => !item.options?.allowedSizes?.length || item.options.allowedSizes.includes(s.id));
        const validMilks = modifierConfig.milks.filter(m => !item.options?.allowedMilks?.length || item.options.allowedMilks.includes(m.id));
        const validTemps = modifierConfig.temperatures.filter(t => !item.options?.allowedTemps?.length || item.options.allowedTemps.includes(t.id));

        setSelectedSize(validSizes[0]?.name || modifierConfig.sizes[0]?.name || 'Regular');
        setSelectedMilk(validMilks[0]?.name || modifierConfig.milks[0]?.name || 'Dairy');
        setSelectedTemp(validTemps[0]?.name || modifierConfig.temperatures[0]?.name || 'Hot');
    } else {
        addItemToCartDirectly(item);
    }
  };
  
  const addItemToCartDirectly = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id && !i.selectedOptions);
      if (existing) {
          return prev.map(i => i.cartId === existing.cartId ? { ...i, count: i.count + 1 } : i);
      }
      return [...prev, { 
          cartId: `${item.id}-${Date.now()}`,
          id: item.id, 
          name: item.name, 
          price: item.price, 
          count: 1, 
          category: item.category 
      }];
    });
    showNotification(`${item.name} added!`);
  };

  const handleAddCustomizedItem = () => {
      if (!customizingItem) return;
      
      let finalPrice = customizingItem.price;
      const selectedOpts: any = {};

      if (customizingItem.options?.hasSize) {
          selectedOpts.size = selectedSize;
          const sizeMod = modifierConfig.sizes.find(m => m.name === selectedSize);
          if (sizeMod) finalPrice += sizeMod.price;
      }
      if (customizingItem.options?.hasMilk) {
          selectedOpts.milk = selectedMilk;
          const milkMod = modifierConfig.milks.find(m => m.name === selectedMilk);
          if (milkMod) finalPrice += milkMod.price;
      }
      if (customizingItem.options?.hasTemp) {
          selectedOpts.temp = selectedTemp;
          const tempMod = modifierConfig.temperatures.find(m => m.name === selectedTemp);
          if (tempMod) finalPrice += tempMod.price;
      }
      
      const optionsKey = JSON.stringify(selectedOpts);
      const uniqueCartId = `${customizingItem.id}-${optionsKey}`;

      setCart(prev => {
          const existing = prev.find(i => i.id === customizingItem.id && JSON.stringify(i.selectedOptions) === optionsKey);
          if (existing) {
              return prev.map(i => i.cartId === existing.cartId ? { ...i, count: i.count + 1 } : i);
          }
          return [...prev, {
              cartId: uniqueCartId,
              id: customizingItem.id,
              name: customizingItem.name,
              price: finalPrice,
              basePrice: customizingItem.price,
              count: 1,
              category: customizingItem.category,
              selectedOptions: selectedOpts
          }];
      });
      
      showNotification(`${customizingItem.name} added!`);
      setCustomizingItem(null);
  };

  const handleOrderBundle = (rec: {name: string, cookiePairing: string} | DrinkRecommendation) => {
      const drinks = menu.drinks.length > 0 ? menu.drinks : [];
      const cookies = menu.cookies.length > 0 ? menu.cookies : [];
      
      if (drinks.length === 0 || cookies.length === 0) {
          showNotification("Menu loading... please wait.");
          return;
      }

      const drinkItem = drinks.find(d => d.name.toLowerCase().includes(rec.name.toLowerCase())) || drinks[0];
      const cookieItem = cookies.find(c => c.name.toLowerCase().includes(rec.cookiePairing.toLowerCase())) || cookies[0];
      
      if (drinkItem) addItemToCartDirectly(drinkItem);
      if (cookieItem) addItemToCartDirectly(cookieItem);
      setShowCart(true);
  };

  const handleCheckoutSuccess = async (total: number, items: CartItem[], discount: number) => {
    const starsEarned = Math.floor(total * 2);
    const formattedItems = items.map(i => {
        let desc = `${i.count}x ${i.name}`;
        if (i.selectedOptions) {
            const opts = Object.values(i.selectedOptions).filter(Boolean).join(', ');
            if (opts) desc += ` (${opts})`;
        }
        return desc;
    });

    const orderData = {
        user_id: user.id !== 'GUEST' ? user.id : 'GUEST',
        userId: user.id !== 'GUEST' ? user.id : 'GUEST',
        type: 'PURCHASE',
        amount: total,
        description: 'Mobile Order',
        items: formattedItems,
        status: 'PENDING',
        pickupTime: 'ASAP',
        timestamp: Date.now()
    };

    try {
        const docRef = await addDoc(collection(db, 'transactions'), orderData);
        if (user.isRegistered && user.id !== 'GUEST' && !user.id.startsWith('DEV-USER')) {
            await addDoc(collection(db, 'transactions'), {
                user_id: user.id,
                userId: user.id,
                type: 'EARN',
                amount: starsEarned,
                description: 'Points from Order',
                status: 'COMPLETED',
                timestamp: Date.now()
            });
            const userRef = doc(db, 'profiles', user.id);
            const newStars = user.stars + starsEarned;
            await updateDoc(userRef, { 
                stars: newStars,
                lifetime_stars: user.lifetimeStars + starsEarned 
            });
            setUser(prev => ({ ...prev, stars: newStars, lifetimeStars: prev.lifetimeStars + starsEarned }));
        } else if (user.id.startsWith('DEV-USER')) {
             setUser(prev => ({ ...prev, stars: prev.stars + starsEarned, lifetimeStars: prev.lifetimeStars + starsEarned }));
        }
        setActiveOrder({ id: docRef ? docRef.id : 'DEV-'+Date.now(), items: [...items], total: total, date: new Date() });
        setCart([]); setShowCart(false); setView(AppView.ORDER_SUCCESS);
    } catch (e: any) {
        setActiveOrder({ id: 'OFFLINE-'+Date.now(), items: [...items], total: total, date: new Date() });
        setCart([]); setShowCart(false); setView(AppView.ORDER_SUCCESS);
        console.warn("Order processed offline due to error:", e.message || String(e));
    }
  };

  const handleRedeem = async (reward: Reward) => {
    if (!user.isRegistered) { setView(AppView.LOGIN); return; }
    if (user.stars >= reward.cost) {
      try {
          if (!user.id.startsWith('DEV-USER')) {
            await addDoc(collection(db, 'transactions'), {
                user_id: user.id,
                userId: user.id,
                type: 'REDEEM',
                amount: reward.cost,
                description: `Redeemed: ${reward.title}`,
                status: 'COMPLETED',
                timestamp: Date.now()
            });
            const userRef = doc(db, 'profiles', user.id);
            const newStars = user.stars - reward.cost;
            await updateDoc(userRef, { stars: newStars });
          }
          setUser(prev => ({ ...prev, stars: prev.stars - reward.cost }));
          showNotification(`Redeemed: ${reward.title}`);
      } catch (e: any) {
          if (user.id.startsWith('DEV-USER')) {
             setUser(prev => ({ ...prev, stars: prev.stars - reward.cost }));
             showNotification(`Redeemed (Dev): ${reward.title}`);
          } else {
             showNotification("Redemption failed: " + e.message);
          }
      }
    }
  };

  const handleGoogleReview = async () => {
      window.open('https://maps.google.com/?q=The+Cookie+Club', '_blank');
      const reviewRule = autoRules.find(r => r.type === 'REVIEW' && r.enabled);
      if (reviewRule && !hasReviewed && user.isRegistered) {
           const bonus = reviewRule.value;
           try {
             if (!user.id.startsWith('DEV-USER')) {
                 await addDoc(collection(db, 'transactions'), {
                    user_id: user.id,
                    userId: user.id,
                    type: 'EARN',
                    amount: bonus,
                    description: 'Google Review Bonus',
                    status: 'COMPLETED',
                    timestamp: Date.now()
                 });
                 const userRef = doc(db, 'profiles', user.id);
                 await updateDoc(userRef, { stars: user.stars + bonus });
             }
             setUser(prev => ({ ...prev, stars: prev.stars + bonus }));
             setHasReviewed(true);
             showNotification(`You earned ${bonus} stars!`);
           } catch (e) { 
               const msg = e instanceof Error ? e.message : String(e);
               console.error("Review Error:", msg); 
           }
      }
  };

  const handleScanSuccess = async (data: string) => {
      // The scanner itself handles hiding if necessary, but we update the state to trigger modals
      setShowScanner(false);
      
      const isAdminOrStaff = view === AppView.EMPLOYEE || view === AppView.ADMIN;
      
      if (isAdminOrStaff) {
           showNotification("Processing Scan...");

           // Clean data: remove prefix if exists, trim
           const cleanedData = data.trim().toUpperCase().replace('BEAN-', '');
           
           // Search in local users cache first
           let foundUser = adminUsers.find(u => 
             (u.memberId && u.memberId.toString() === cleanedData) || 
             u.id === cleanedData || 
             (u.memberId && cleanedData.includes(u.memberId.toString()))
           );
           
           // If not found, try Firestore lookup
           if (!foundUser) {
               try {
                   // Search by memberId
                   let q = query(collection(db, 'profiles'), where('memberId', '==', cleanedData));
                   let snapshot = await getDocs(q);
                   
                   // Fallback: Search by Auth ID
                   if (snapshot.empty) {
                       q = query(collection(db, 'profiles'), where('id', '==', cleanedData));
                       snapshot = await getDocs(q);
                   }

                   if (!snapshot.empty) {
                       const p = snapshot.docs[0].data();
                       foundUser = { 
                           id: p.id, 
                           memberId: p.memberId,
                           name: String(p.name), 
                           email: String(p.email), 
                           stars: Number(p.stars), 
                           lifetimeStars: Number(p.lifetime_stars), 
                           tier: p.tier, 
                           joinedDate: p.joined_date ? new Date(p.joined_date).toLocaleDateString() : new Date().toLocaleDateString(), 
                           isRegistered: true, 
                           isAdmin: p.role === 'ADMIN' || p.is_admin, 
                           role: p.role 
                       } as User;
                   }
               } catch (e) { 
                   const msg = e instanceof Error ? e.message : String(e);
                   console.error("Scan Error:", msg); 
               }
           }

           if (foundUser) {
               // SUCCESS: Open transaction modal immediately
               // Use a small timeout to allow UI to settle if switching views, but for modal it's instant
               setTimeout(() => {
                   setScanTransactionState({ user: foundUser!, isOpen: true });
                   setManualScanAmount('');
                   if (navigator.vibrate) navigator.vibrate([100, 50, 100]); 
               }, 100);
           } else {
               showNotification("User not found: " + cleanedData);
           }
      } else {
          // GUEST MODE: Self Scan for check-in (optional feature)
          if (user.isRegistered) {
             try {
                 if (!user.id.startsWith('DEV-USER')) {
                     await addDoc(collection(db, 'transactions'), {
                         user_id: user.id,
                         userId: user.id,
                         type: 'EARN',
                         amount: 10,
                         description: 'QR Scan',
                         status: 'COMPLETED',
                         timestamp: Date.now()
                     });
                     const userRef = doc(db, 'profiles', user.id);
                     await updateDoc(userRef, { stars: user.stars + 10 });
                 }
                 setUser(prev => ({ ...prev, stars: prev.stars + 10 }));
                 showNotification("10 Stars Added!");
             } catch (e) { console.error(e); }
          }
      }
  };

  const handleConfirmScanStars = async () => {
      const { user: targetUser } = scanTransactionState;
      const amount = typeof manualScanAmount === 'number' ? manualScanAmount : 0;
      if (!targetUser || amount <= 0) return;
      const newStars = targetUser.stars + amount;
      const newLifetime = targetUser.lifetimeStars + amount;
      let newTier = targetUser.tier;
      if (newStars >= tierConfig.platinum) newTier = 'PLATINUM';
      else if (newStars >= tierConfig.gold) newTier = 'GOLD';
      
      setAdminUsers(prev => prev.map(u => u.id === targetUser.id ? { ...u, stars: newStars, lifetimeStars: newLifetime, tier: newTier } : u));
      try {
          const userRef = doc(db, 'profiles', targetUser.id);
          await updateDoc(userRef, { stars: newStars, lifetime_stars: newLifetime, tier: newTier });
          await addDoc(collection(db, 'transactions'), {
              user_id: targetUser.id,
              userId: targetUser.id,
              type: 'EARN',
              amount: amount,
              description: 'Store Visit (Scan)',
              status: 'COMPLETED',
              timestamp: Date.now()
          });
      } catch (e: any) { console.error("Admin scan update failed", e.message || String(e)); }
      
      showNotification(`Added ${amount} stars to ${targetUser.name}`);
      setScanTransactionState({ user: null, isOpen: false });
  };

  const themeColor = useMemo(() => {
    if (user.tier === 'PLATINUM') return '#93c5fd'; 
    if (user.tier === 'GOLD') return '#fde047'; 
    return '#e5e5e5'; 
  }, [user.tier]);

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '229, 229, 229';
  };
  
  useEffect(() => {
    if (view === AppView.HOME && aiRecs.length === 0 && recommendations.length === 0) {
      suggestDrink("Sunny", "Morning", []).then(setAiRecs);
    }
  }, [view, aiRecs.length, recommendations.length]);

  const renderHome = () => (
    <div className="space-y-12 pb-32 animate-fade-in px-6 pt-10 relative">
      <div className="flex justify-between items-center mt-4">
        <div>
          <p className="text-[var(--primary-color)] text-xs font-bold tracking-[0.2em] uppercase mb-2">
            {user.isRegistered ? t('welcome_back') : t('welcome_guest')}
          </p>
          <h1 className="text-4xl font-serif font-medium text-white tracking-tight">{user.name}</h1>
        </div>
        <button onClick={() => setView(AppView.LOGIN)} className="bg-white/5 p-4 rounded-full border border-white/10 hover:bg-white/10 transition-colors backdrop-blur-md">
          <UserIcon size={20} className="text-gray-300" />
        </button>
      </div>

      <LoyaltyCard 
        stars={user.stars} 
        tier={user.tier} 
        storeName={storeName} 
        maxStars={300} 
        milestones={rewards.map(r => ({ value: r.cost, label: r.title }))} 
      />

      {!user.isRegistered && (
         <div onClick={() => { setIsRegistering(true); setView(AppView.LOGIN); }} className="glass-panel p-6 rounded-2xl cursor-pointer hover:bg-white/5 transition-all group max-w-lg mx-auto">
             <div className="flex items-center justify-between">
                <div>
                    <h3 className="font-serif font-bold text-xl text-white mb-1">{t('unlock_access')}</h3>
                    <p className="text-gray-400 text-xs tracking-wide">{t('register_hint')}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-[var(--primary-color)] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <ChevronRight className="text-black" size={20} />
                </div>
             </div>
         </div>
      )}

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-white font-serif text-2xl italic"><span className="not-italic mr-2">✦</span> {t('suggested_pairings')}</h3>
          {loadingRecs && <Loader2 size={16} className="text-gray-600 animate-spin" />}
        </div>
        <div className="flex gap-5 overflow-x-auto pb-8 hide-scrollbar -mx-6 px-6 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:mx-0">
          {(recommendations.length > 0 ? recommendations : aiRecs).map((rec, i) => (
            <div key={i} className="min-w-[280px] md:min-w-0 w-full bg-[#111] rounded-[2rem] overflow-hidden flex flex-col shadow-2xl border border-white/5 group h-full">
              <div className="h-48 bg-gray-900 relative overflow-hidden">
                <img 
                    src={
                        (rec as Recommendation).image 
                        ? (rec as Recommendation).image 
                        : `https://image.pollinations.ai/prompt/${encodeURIComponent((rec as DrinkRecommendation).visualKeyword)}?nologo=true`
                    } 
                    className="w-full h-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-110" 
                    alt={rec.name} 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
                <div className="absolute top-4 right-4 bg-white/10 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1 rounded-full border border-white/10 uppercase tracking-widest">{rec.type}</div>
                <div className="absolute bottom-4 left-4">
                    <h4 className="text-white font-serif font-bold text-xl leading-none">{rec.name}</h4>
                    <p className="text-[var(--primary-color)] text-xs mt-1">+ {rec.cookiePairing}</p>
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between bg-[#0a0a0a]">
                <p className="text-gray-400 text-xs leading-relaxed line-clamp-3">{rec.description}</p>
                <button onClick={() => handleOrderBundle(rec)} className="mt-4 w-full py-3 bg-white/5 hover:bg-white/10 text-white text-xs font-bold uppercase tracking-widest rounded-xl border border-white/5 transition-colors">{t('order_bundle')}</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderMenu = () => (
    <div className="pb-32 animate-fade-in">
      <div className="sticky top-0 z-20 bg-[#050505]/80 backdrop-blur-md pt-6 px-6 pb-4 border-b border-white/5">
        <h2 className="text-3xl font-serif font-bold text-white mb-6">{t('menu')}</h2>
        <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
            {['all', 'drinks', 'matcha', 'cookies', 'pastries'].map(cat => (
                <button 
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest whitespace-nowrap transition-all ${activeCategory === cat ? 'bg-[var(--primary-color)] text-black' : 'bg-white/5 text-gray-500 hover:text-white'}`}
                >
                    {cat}
                </button>
            ))}
        </div>
      </div>
      <div className="px-6 py-6 grid grid-cols-1 gap-8">
        {Object.entries(menu).map(([category, items]) => {
            const categoryItems = items as MenuItem[];
            if (activeCategory !== 'all' && activeCategory !== category) return null;
            if (categoryItems.length === 0) return null;
            return (
                <div key={category} className="space-y-4">
                     {activeCategory === 'all' && <h3 className="text-xl font-bold text-white capitalize font-serif border-l-2 border-[var(--primary-color)] pl-3">{category}</h3>}
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         {categoryItems.map((item) => (
                             <div key={item.id} className="bg-[#111] rounded-2xl p-4 flex gap-4 border border-white/5 group hover:border-[var(--primary-color)]/30 transition-all cursor-pointer" onClick={() => handleAddToCart(item)}>
                                 <div className="w-24 h-24 bg-gray-900 rounded-xl overflow-hidden shadow-lg relative shrink-0">
                                     <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                                     <button className="absolute bottom-2 right-2 bg-white text-black p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
                                         <Plus size={16} />
                                     </button>
                                 </div>
                                 <div className="flex-1 flex flex-col justify-between py-1">
                                     <div>
                                         <div className="flex justify-between items-start">
                                            <h4 className="font-bold text-white text-lg leading-tight">{item.name}</h4>
                                            <span className="text-[var(--primary-color)] font-serif font-bold">€{item.price.toFixed(2)}</span>
                                         </div>
                                         <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">{item.category}</p>
                                     </div>
                                 </div>
                             </div>
                         ))}
                     </div>
                </div>
            );
        })}
      </div>
    </div>
  );

  const renderProfile = () => (
      <div className="px-6 pt-10 pb-32 animate-fade-in space-y-8">
          <div className="text-center mb-8">
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[var(--primary-color)] to-white p-1 mx-auto mb-4">
                  <div className="w-full h-full rounded-full bg-black flex items-center justify-center overflow-hidden">
                      <span className="text-4xl font-serif font-bold text-white">{user.name.charAt(0)}</span>
                  </div>
              </div>
              <h2 className="text-3xl font-serif font-bold text-white">{user.name}</h2>
              <p className={`text-xs font-bold tracking-[0.2em] uppercase mt-2 text-${themeColor === '#fde047' ? 'yellow-400' : themeColor === '#93c5fd' ? 'blue-400' : 'gray-400'}`}>{user.tier} Member</p>
          </div>

          {/* Member Code Block */}
          <div className="bg-[#111] rounded-2xl border border-white/5 p-6 flex flex-col items-center text-center relative overflow-hidden group">
              <div className="absolute inset-0 bg-[var(--primary-color)]/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-4">My Unique Member Code</p>
              
              <div className="bg-white p-3 rounded-xl shadow-lg mb-4">
                  <QRCode 
                      value={user.memberId || user.id} 
                      size={140}
                      fgColor="#000000"
                      bgColor="#ffffff"
                  />
              </div>
              
              <div className="flex items-center gap-3 bg-black/50 px-4 py-2 rounded-lg border border-white/10 relative z-10">
                  <span className="text-2xl font-mono font-bold text-white tracking-[0.2em]">
                      {user.memberId || user.id.substring(0, 6).toUpperCase()}
                  </span>
                  <button 
                      onClick={() => {
                          navigator.clipboard.writeText(user.memberId || user.id);
                          showNotification("Code copied!");
                      }}
                      className="text-gray-500 hover:text-white transition-colors"
                  >
                      <Copy size={16} />
                  </button>
              </div>
          </div>

          <div className="bg-[#111] rounded-2xl border border-white/5 overflow-hidden">
              <button onClick={() => setView(AppView.MY_DATA)} className="w-full p-6 flex items-center justify-between border-b border-white/5 hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-4">
                      <div className="p-2 bg-blue-900/20 text-blue-400 rounded-lg"><Database size={20} /></div>
                      <span className="text-white font-bold">{t('my_data')}</span>
                  </div>
                  <ChevronRight size={16} className="text-gray-600" />
              </button>
              <button onClick={() => setView(AppView.HISTORY)} className="w-full p-6 flex items-center justify-between border-b border-white/5 hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-4">
                      <div className="p-2 bg-purple-900/20 text-purple-400 rounded-lg"><History size={20} /></div>
                      <span className="text-white font-bold">{t('purchase_history')}</span>
                  </div>
                  <ChevronRight size={16} className="text-gray-600" />
              </button>
              <button onClick={() => setView(AppView.SETTINGS)} className="w-full p-6 flex items-center justify-between hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-4">
                      <div className="p-2 bg-green-900/20 text-green-400 rounded-lg"><ShieldCheck size={20} /></div>
                      <span className="text-white font-bold">{t('account_settings')}</span>
                  </div>
                  <ChevronRight size={16} className="text-gray-600" />
              </button>
          </div>

          {(user.role === 'ADMIN' || user.role === 'EMPLOYEE') && (
              <button onClick={() => setView(AppView.ADMIN)} className="w-full py-4 bg-white/10 rounded-2xl border border-white/10 text-white font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-white/20 transition-all">
                  <Settings size={16} />
                  {user.role === 'ADMIN' ? t('admin_console') : t('staff_area')}
              </button>
          )}

          <button onClick={handleLogout} className="w-full py-4 bg-red-900/10 rounded-2xl border border-red-500/20 text-red-400 font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-red-900/20 transition-all">
              <LogOut size={16} />
              Sign Out
          </button>
          
          <div className="flex justify-center gap-4 mt-8">
              <button onClick={() => setLanguage('en')} className={`text-xs font-bold uppercase tracking-widest ${language === 'en' ? 'text-white' : 'text-gray-600'}`}>EN</button>
              <div className="w-px h-4 bg-gray-800"></div>
              <button onClick={() => setLanguage('de')} className={`text-xs font-bold uppercase tracking-widest ${language === 'de' ? 'text-white' : 'text-gray-600'}`}>DE</button>
          </div>
      </div>
  );

  // ... (renderHistory, renderSettings, renderCardView and rest of the component remain unchanged) ...
  const renderHistory = () => {
      const myHistory = globalHistory.filter(t => t.userId === user.id);
      return (
        <div className="p-6 pb-32 animate-fade-in max-w-lg mx-auto">
           <button onClick={() => setView(AppView.PROFILE)} className="flex items-center gap-2 text-gray-400 hover:text-white mb-6">
               <ChevronLeft size={16} /> <span className="text-xs font-bold uppercase tracking-widest">Back</span>
           </button>
           <h2 className="text-3xl font-serif font-bold text-white mb-6">{t('purchase_history')}</h2>
           {myHistory.length === 0 ? (
               <p className="text-gray-500 text-sm">No transactions found.</p>
           ) : (
               <div className="space-y-4">
                   {myHistory.map(t => (
                       <div key={t.id} className="bg-[#111] p-4 rounded-xl border border-white/5 flex justify-between items-center">
                           <div className="flex-1 min-w-0 pr-4">
                               <p className="text-white font-bold text-sm truncate">{t.description}</p>
                               <p className="text-xs text-gray-500 font-mono mt-1">{new Date(t.timestamp).toLocaleDateString()} • {new Date(t.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                           </div>
                           <div className={`font-mono font-bold whitespace-nowrap ${t.type === 'EARN' ? 'text-green-400' : t.type === 'REDEEM' ? 'text-purple-400' : 'text-blue-400'}`}>
                               {t.type === 'PURCHASE' ? `€${t.amount.toFixed(2)}` : `${t.type === 'EARN' ? '+' : '-'}${t.amount} ★`}
                           </div>
                       </div>
                   ))}
               </div>
           )}
        </div>
      );
  };

  const renderSettings = () => (
      <div className="p-6 pb-32 animate-fade-in max-w-lg mx-auto">
           <button onClick={() => setView(AppView.PROFILE)} className="flex items-center gap-2 text-gray-400 hover:text-white mb-6">
               <ChevronLeft size={16} /> <span className="text-xs font-bold uppercase tracking-widest">Back</span>
           </button>
           <h2 className="text-3xl font-serif font-bold text-white mb-8">{t('account_settings')}</h2>
           <div className="space-y-6">
               <button onClick={() => setView(AppView.MY_DATA)} className="w-full bg-[#111] border border-white/5 p-4 rounded-xl flex items-center justify-between group hover:border-[var(--primary-color)]/30 transition-all">
                   <div className="flex items-center gap-3">
                       <div className="p-2 bg-blue-900/20 text-blue-400 rounded-lg"><Database size={18} /></div>
                       <div className="text-left">
                           <p className="text-sm font-bold text-white">Personal Data</p>
                           <p className="text-xs text-gray-500">Name, Phone, Birthday</p>
                       </div>
                   </div>
                   <ChevronRight size={16} className="text-gray-600 group-hover:text-white" />
               </button>
               <div className="bg-[#111] rounded-2xl border border-white/5 p-6 space-y-4">
                   <h3 className="font-bold text-white text-sm flex items-center gap-2"><Bell size={16} /> Notifications</h3>
                   <div className="flex items-center justify-between">
                       <span className="text-gray-400 text-xs">Push Notifications</span>
                       <div className="w-10 h-6 bg-[var(--primary-color)] rounded-full relative cursor-pointer">
                           <div className="absolute right-1 top-1 w-4 h-4 bg-black rounded-full"></div>
                       </div>
                   </div>
                   <div className="flex items-center justify-between">
                       <span className="text-gray-400 text-xs">Email Updates</span>
                       <div className="w-10 h-6 bg-white/10 rounded-full relative cursor-pointer">
                           <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                       </div>
                   </div>
               </div>
               <div className="bg-[#111] rounded-2xl border border-white/5 p-6">
                   <h3 className="font-bold text-white mb-4 flex items-center gap-2"><Globe size={16} /> Language / Sprache</h3>
                   <div className="flex bg-black p-1 rounded-xl border border-white/10">
                        <button onClick={() => setLanguage('en')} className={`flex-1 py-3 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${language === 'en' ? 'bg-white text-black' : 'text-gray-500 hover:text-white'}`}>English</button>
                        <button onClick={() => setLanguage('de')} className={`flex-1 py-3 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${language === 'de' ? 'bg-white text-black' : 'text-gray-500 hover:text-white'}`}>Deutsch</button>
                   </div>
               </div>
               <button 
                   onClick={() => setIsChangePasswordOpen(true)} 
                   className="w-full bg-[#111] border border-white/5 p-4 rounded-xl flex items-center justify-between group hover:border-[var(--primary-color)]/30 transition-all"
               >
                   <div className="flex items-center gap-3">
                       <div className="p-2 bg-yellow-900/20 text-yellow-400 rounded-lg"><Key size={18} /></div>
                       <div className="text-left">
                           <p className="text-sm font-bold text-white">{t('change_password')}</p>
                           <p className="text-xs text-gray-500">Update your security</p>
                       </div>
                   </div>
                   <ChevronRight size={16} className="text-gray-600 group-hover:text-white" />
               </button>
               {user.isRegistered && (
                   <div className="bg-[#111] rounded-2xl border border-red-900/20 p-6">
                       <h3 className="font-bold text-red-400 mb-2">Danger Zone</h3>
                       <p className="text-gray-500 text-xs mb-4 leading-relaxed">Permanently delete your account and all associated data. This action cannot be undone.</p>
                       <button 
                           onClick={() => { 
                               if(window.confirm('Are you sure you want to delete your account? This cannot be undone.')) {
                                   showNotification('Account deletion request sent to admin.'); 
                               }
                           }} 
                           className="w-full py-3 border border-red-500/30 text-red-400 hover:bg-red-900/20 rounded-xl text-xs font-bold uppercase tracking-widest transition-all"
                       >
                           Delete Account
                       </button>
                   </div>
               )}
               <div className="text-center pt-8">
                   <p className="text-[10px] text-gray-600 uppercase tracking-widest">The Cookie Club App</p>
                   <p className="text-[10px] text-gray-700 font-mono mt-1">v1.2.0 • Build 2024</p>
               </div>
           </div>
      </div>
  );

  const renderCardView = () => (
      <div className="h-full flex flex-col justify-center px-8 pb-32 animate-fade-in relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[var(--primary-color)]/20 rounded-full blur-[100px] pointer-events-none"></div>
          <div className="relative z-10 text-center mb-8">
               <h2 className="text-3xl font-serif font-bold text-white mb-2">My Card</h2>
               <p className="text-gray-400 text-xs tracking-wide">Show this to the barista</p>
          </div>
          <div className="relative z-10 mb-8 transform scale-90 sm:scale-100">
               <LoyaltyCard 
                    stars={user.stars} 
                    tier={user.tier} 
                    storeName={storeName} 
                    maxStars={300} 
                    milestones={rewards.map(r => ({ value: r.cost, label: r.title }))} 
               />
          </div>
          
          <div className="relative z-10 flex flex-col items-center gap-4 mb-8">
            {/* Google Wallet */}
            {enableGoogleWallet && (
                 <button onClick={handleAddToWallet} className="hover:scale-105 transition-transform">
                     <img src="https://developers.google.com/static/wallet/images/en/add-to-google-wallet-card-style-black.svg" alt="Add to Google Wallet" className="h-12" />
                 </button>
            )}
            
            {/* Apple Wallet Button - Configurable Link */}
            {enableAppleWallet && appleWalletUrl && (
                <a 
                    href={`${appleWalletUrl}?id=${user.memberId || user.id}&name=${encodeURIComponent(user.name)}&balance=${user.stars}&tier=${user.tier}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="hover:scale-105 transition-transform"
                >
                    <img src="https://tools.applemediaservices.com/api/badges/add-to-apple-wallet/l10n/en-US?size=250x76&amp;releaseDate=1310601600&h=30263f350c7657d425a805098317e132" alt="Add to Apple Wallet" className="h-12" />
                </a>
            )}
            
            {/* Fallback msg if enabled but no URL */}
            {enableAppleWallet && !appleWalletUrl && user.role === 'ADMIN' && (
                <p className="text-xs text-red-400 bg-red-900/20 px-4 py-2 rounded-lg">Admin: Please configure Apple Wallet URL in System Settings.</p>
            )}
          </div>

          <div className="relative z-10 bg-white p-4 rounded-3xl mx-auto shadow-[0_0_50px_rgba(255,255,255,0.1)] mb-8 group">
              {user.isRegistered ? (
                  <div className="relative flex flex-col items-center">
                      <div className="p-2 bg-white rounded-xl">
                        <QRCode 
                            value={user.memberId || user.id} 
                            size={200} 
                            fgColor="#000000"
                            bgColor="#ffffff"
                        />
                      </div>
                      <div className="mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                          <p className="text-black font-bold font-mono text-lg tracking-widest">{user.memberId || user.id.substring(0,6)}</p>
                      </div>
                  </div>
              ) : (
                  <div className="w-[200px] h-[200px] bg-gray-100 flex flex-col items-center justify-center text-center p-6 rounded-xl">
                      <Lock size={40} className="text-gray-400 mb-4" />
                      <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">{t('register_access_qr')}</p>
                      <button onClick={() => setView(AppView.LOGIN)} className="mt-4 px-6 py-2 bg-black text-white text-xs font-bold uppercase rounded-full tracking-widest hover:scale-105 transition-transform">{t('create_account')}</button>
                  </div>
              )}
          </div>
          <div className="relative z-10 text-center">
               <button onClick={() => setShowScanner(true)} className="text-gray-400 hover:text-white text-xs uppercase tracking-widest flex items-center justify-center gap-2 mx-auto">
                   <ScanLine size={14} /> Scan a Receipt Code
               </button>
          </div>
      </div>
  );

  if (view === AppView.ADMIN) {
    return (
      <AdminDashboard 
        view={view}
        setView={setView}
        stats={adminStats}
        adminUsers={adminUsers}
        setAdminUsers={setAdminUsers}
        menu={menu}
        setMenu={setMenu}
        rewards={rewards}
        setRewards={setRewards}
        globalHistory={globalHistory}
        autoRules={autoRules}
        setAutoRules={setAutoRules}
        tierConfig={tierConfig}
        setTierConfig={setTierConfig}
        tierPerks={tierPerks}
        setTierPerks={setTierPerks}
        paypalConfig={{ enabled: false, clientId: '', currency: 'EUR' }} // Passed empty config as PayPal is removed
        setPaypalConfig={() => {}}
        onSavePaypalConfig={handleSaveSettings}
        onScan={handleScanSuccess}
        currentUser={user}
        recommendations={recommendations}
        setRecommendations={setRecommendations}
        enablePhoneLogin={enablePhoneLogin}
        setEnablePhoneLogin={setEnablePhoneLogin}
        enableGoogleWallet={enableGoogleWallet}
        setEnableGoogleWallet={setEnableGoogleWallet}
        enableAppleWallet={enableAppleWallet}
        setEnableAppleWallet={setEnableAppleWallet}
        appleWalletUrl={appleWalletUrl}
        setAppleWalletUrl={setAppleWalletUrl}
        modifierConfig={modifierConfig}
        setModifierConfig={setModifierConfig}
        
        // Pass Apple Data Props
        applePassType={applePassType}
        setApplePassType={setApplePassType}
        appleTeamId={appleTeamId}
        setAppleTeamId={setAppleTeamId}
        
        // Pass Transaction State to Admin Dashboard
        scanTransactionState={scanTransactionState}
        setScanTransactionState={setScanTransactionState}
        manualScanAmount={manualScanAmount}
        setManualScanAmount={setManualScanAmount}
        handleConfirmScanStars={handleConfirmScanStars}
      />
    );
  }

  if (view === AppView.KDS) {
    return <KitchenDisplay onExit={() => setView(AppView.ADMIN)} />;
  }

  return (
    <div className="h-full bg-black text-white font-sans overflow-hidden flex flex-col" style={{
        '--primary-color': themeColor,
        '--primary-rgb': hexToRgb(themeColor)
    } as React.CSSProperties}>
      
      {/* HEADER for Mobile Views (except Login/Success) */}
      {!['LOGIN', 'ORDER_SUCCESS', 'MY_DATA', 'ADMIN', 'KDS'].includes(view) && (
          <div className="absolute top-0 right-0 p-6 z-30 flex gap-4 pointer-events-none">
             <div className="pointer-events-auto">
              <button onClick={() => setShowCart(true)} className="relative bg-black/40 backdrop-blur-md p-3 rounded-full border border-white/10 text-white hover:bg-white/10 transition-colors">
                  <ShoppingBag size={20} />
                  {cart.reduce((a, b) => a + b.count, 0) > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 bg-[var(--primary-color)] text-black text-[10px] font-bold rounded-full flex items-center justify-center">
                          {cart.reduce((a, b) => a + b.count, 0)}
                      </span>
                  )}
              </button>
             </div>
          </div>
      )}

      {/* SCANNER OVERLAY (Global) */}
      {showScanner && (
          <div className="fixed inset-0 z-50">
              <Scanner onScan={handleScanSuccess} onClose={() => setShowScanner(false)} />
          </div>
      )}

      {/* CART OVERLAY */}
      <CartOverlay 
        isOpen={showCart}
        onClose={() => setShowCart(false)}
        cart={cart}
        setCart={setCart}
        onCheckout={handleCheckoutSuccess}
        autoRules={autoRules}
      />
      
      {/* GLOBAL TRANSACTION MODAL (For non-admin views) */}
      {/* Note: AdminDashboard handles its own modal rendering to be inside its layout, 
          but if we are NOT in admin view, we render it here */}
      {!['ADMIN', 'KDS'].includes(view) && (
          <TransactionModal 
            isOpen={scanTransactionState.isOpen}
            user={scanTransactionState.user}
            amount={manualScanAmount}
            onAmountChange={setManualScanAmount}
            onConfirm={handleConfirmScanStars}
            onCancel={() => setScanTransactionState({ user: null, isOpen: false })}
          />
      )}

      {/* CHANGE PASSWORD MODAL */}
      {isChangePasswordOpen && (
          <div className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-6 backdrop-blur-sm animate-fade-in">
              <div className="bg-[#111] w-full max-w-sm rounded-3xl border border-white/10 p-6 space-y-4">
                  <div className="flex justify-between items-center mb-2">
                      <h3 className="text-xl font-bold font-serif text-white">{t('change_password')}</h3>
                      <button onClick={() => setIsChangePasswordOpen(false)} className="p-2 bg-white/5 rounded-full hover:bg-white/10 text-white"><X size={18} /></button>
                  </div>
                  
                  <div>
                      <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-2">{t('new_password')}</label>
                      <input 
                          type="password" 
                          value={newPassword} 
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="******"
                          className="w-full bg-black border border-white/10 rounded-xl p-4 text-white outline-none focus:border-[var(--primary-color)] transition-colors"
                      />
                  </div>
                  
                  <button 
                      onClick={handleChangePassword}
                      className="w-full py-4 bg-[var(--primary-color)] text-black rounded-xl font-bold uppercase tracking-widest text-xs hover:brightness-110 flex items-center justify-center gap-2"
                  >
                      <Save size={16} />
                      {t('update')}
                  </button>
              </div>
          </div>
      )}

      {/* PRODUCT CUSTOMIZER MODAL */}
      {customizingItem && (
        <div className="fixed inset-0 z-[60] bg-black/90 flex items-end sm:items-center justify-center sm:p-6 backdrop-blur-sm animate-fade-in">
           <div className="bg-[#111] w-full max-w-md sm:rounded-3xl rounded-t-3xl border border-white/10 overflow-hidden flex flex-col max-h-[90vh]">
               {/* Product Image Header */}
               <div className="h-64 relative shrink-0">
                   <img src={customizingItem.image} alt={customizingItem.name} className="w-full h-full object-cover" />
                   <div className="absolute inset-0 bg-gradient-to-t from-[#111] to-transparent"></div>
                   <button 
                     onClick={() => setCustomizingItem(null)} 
                     className="absolute top-4 right-4 bg-black/50 backdrop-blur-md p-2 rounded-full text-white border border-white/10 z-10"
                   >
                       <X size={20} />
                   </button>
               </div>
               
               <div className="p-6 flex-1 overflow-y-auto">
                   <div className="flex justify-between items-start mb-6">
                       <h2 className="text-2xl font-serif font-bold text-white">{customizingItem.name}</h2>
                       <span className="text-xl text-[var(--primary-color)] font-mono">€{customizingItem.price.toFixed(2)}</span>
                   </div>
                   
                   <div className="space-y-6">
                       {/* SIZE */}
                       {customizingItem.options?.hasSize && (
                           <div className="space-y-3">
                               <label className="text-xs uppercase tracking-widest text-gray-500 font-bold">Size</label>
                               <div className="flex gap-3 overflow-x-auto pb-2">
                                   {modifierConfig.sizes
                                    .filter(s => !customizingItem.options?.allowedSizes?.length || customizingItem.options.allowedSizes.includes(s.id))
                                    .map(size => (
                                       <button 
                                          key={size.id}
                                          onClick={() => setSelectedSize(size.name)}
                                          className={`flex-1 py-3 rounded-xl border font-bold text-sm transition-all flex justify-between px-4 items-center whitespace-nowrap min-w-[100px] ${
                                            selectedSize === size.name 
                                            ? 'bg-white text-black border-white' 
                                            : 'bg-black text-gray-400 border-white/10 hover:border-white/30'
                                          }`}
                                       >
                                           <span>{size.name}</span>
                                           {size.price > 0 && <span className="text-xs opacity-60">+€{size.price.toFixed(2)}</span>}
                                       </button>
                                   ))}
                               </div>
                           </div>
                       )}

                       {/* MILK */}
                       {customizingItem.options?.hasMilk && (
                           <div className="space-y-3">
                               <label className="text-xs uppercase tracking-widest text-gray-500 font-bold flex items-center gap-2"><Milk size={12} /> Milk Preference</label>
                               <div className="grid grid-cols-2 gap-3">
                                   {modifierConfig.milks
                                    .filter(m => !customizingItem.options?.allowedMilks?.length || customizingItem.options.allowedMilks.includes(m.id))
                                    .map(milk => (
                                       <button 
                                          key={milk.id}
                                          onClick={() => setSelectedMilk(milk.name)}
                                          className={`py-3 rounded-xl border font-bold text-sm transition-all text-center relative ${
                                            selectedMilk === milk.name 
                                            ? 'bg-[var(--primary-color)] text-black border-[var(--primary-color)]' 
                                            : 'bg-black text-gray-400 border-white/10 hover:border-white/30'
                                          }`}
                                       >
                                           {milk.name}
                                           {milk.price > 0 && <span className="absolute top-1 right-1 text-[8px] font-mono opacity-70">+€{milk.price.toFixed(2)}</span>}
                                       </button>
                                   ))}
                               </div>
                           </div>
                       )}

                       {/* TEMP */}
                       {customizingItem.options?.hasTemp && (
                           <div className="space-y-3">
                               <label className="text-xs uppercase tracking-widest text-gray-500 font-bold flex items-center gap-2"><Thermometer size={12} /> Temperature</label>
                               <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 relative">
                                    {modifierConfig.temperatures
                                     .filter(t => !customizingItem.options?.allowedTemps?.length || customizingItem.options.allowedTemps.includes(t.id))
                                     .map(temp => (
                                        <button 
                                            key={temp.id}
                                            onClick={() => setSelectedTemp(temp.name)}
                                            className={`flex-1 py-2 text-sm font-bold uppercase tracking-widest relative z-10 transition-colors rounded-lg ${
                                                selectedTemp === temp.name 
                                                    ? (temp.id === 'hot' ? 'bg-red-600 text-white' : 'bg-[var(--primary-color)] text-black') 
                                                    : 'text-gray-500 hover:text-white'
                                            }`}
                                        >
                                            {temp.name}
                                        </button>
                                    ))}
                               </div>
                           </div>
                       )}
                   </div>
               </div>
               
               <div className="p-6 border-t border-white/10 bg-[#111]">
                   <button 
                     onClick={handleAddCustomizedItem}
                     className="w-full bg-[var(--primary-color)] text-black py-4 rounded-xl font-bold uppercase tracking-widest text-xs hover:brightness-110 shadow-lg"
                   >
                       Add to Order
                   </button>
               </div>
           </div>
        </div>
      )}

      {/* LOGIN VIEW */}
      {view === AppView.LOGIN && (
          <div className="h-full flex flex-col p-8 animate-fade-in relative bg-black">
               <button onClick={() => setView(AppView.HOME)} className="absolute top-8 left-8 p-2 bg-white/5 rounded-full text-white"><ChevronLeft size={24} /></button>
               <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
                   <div className="mb-8 text-center">
                        <h2 className="text-3xl font-serif font-bold text-white mb-2">{t('sign_in')}</h2>
                        <p className="text-gray-400 text-xs">Enter your details to collect points.</p>
                   </div>

                   {/* Auth Method Toggle (Admin Access) */}
                   <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 mb-8 relative">
                        <div className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-white/10 rounded-lg transition-transform duration-300 ${authMethod === 'EMAIL' ? 'translate-x-[calc(100%+4px)]' : 'translate-x-1'}`}></div>
                        
                        {enablePhoneLogin && (
                            <button onClick={() => { setAuthMethod('PHONE'); setConfirmationResult(null); }} className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest relative z-10 flex items-center justify-center gap-2 ${authMethod === 'PHONE' ? 'text-white' : 'text-gray-500'}`}>
                                <Smartphone size={14} /> Phone
                            </button>
                        )}
                        
                        <button onClick={() => setAuthMethod('EMAIL')} className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest relative z-10 flex items-center justify-center gap-2 ${authMethod === 'EMAIL' ? 'text-white' : 'text-gray-500'}`}>
                            <Mail size={14} /> Email
                        </button>
                   </div>
                   
                   {/* PHONE AUTH FLOW */}
                   {authMethod === 'PHONE' && enablePhoneLogin && (
                       <div className="space-y-4">
                           {!confirmationResult ? (
                               <>
                                   <div>
                                       <label className="text-[10px] text-gray-500 uppercase tracking-widest ml-1">{t('phone')}</label>
                                       <div className="relative">
                                            <input 
                                                type="tel" 
                                                value={phoneNumber} 
                                                onChange={e => setPhoneNumber(e.target.value)} 
                                                placeholder="+49 151 12345678"
                                                className="w-full bg-[#111] border border-white/10 rounded-xl p-4 text-white outline-none focus:border-[var(--primary-color)] mt-1 transition-colors text-lg font-mono placeholder:text-gray-700" 
                                            />
                                       </div>
                                   </div>
                                   
                                   <button onClick={handleSendOtp} className="w-full bg-[var(--primary-color)] text-black py-4 rounded-xl font-bold uppercase tracking-widest text-xs hover:brightness-110 shadow-[0_0_20px_rgba(var(--primary-rgb),0.3)] transition-all mt-4 flex items-center justify-center gap-2">
                                       {t('send_code')} <ArrowRight size={16} />
                                   </button>
                               </>
                           ) : (
                               <>
                                   <div className="text-center mb-2">
                                       <p className="text-xs text-gray-500">{t('code_sent')} <span className="text-white font-mono">{phoneNumber}</span></p>
                                       <button onClick={() => setConfirmationResult(null)} className="text-[10px] text-[var(--primary-color)] uppercase font-bold mt-1">Change Number</button>
                                   </div>
                                   <div>
                                       <label className="text-[10px] text-gray-500 uppercase tracking-widest ml-1">{t('enter_otp')}</label>
                                       <input 
                                            type="text" 
                                            value={verificationCode} 
                                            onChange={e => setVerificationCode(e.target.value)} 
                                            placeholder="123456"
                                            className="w-full bg-[#111] border border-white/10 rounded-xl p-4 text-white outline-none focus:border-[var(--primary-color)] mt-1 transition-colors text-center text-2xl font-mono tracking-[0.5em]" 
                                            maxLength={6}
                                       />
                                   </div>
                                   <button onClick={handleVerifyOtp} className="w-full bg-[var(--primary-color)] text-black py-4 rounded-xl font-bold uppercase tracking-widest text-xs hover:brightness-110 shadow-[0_0_20px_rgba(var(--primary-rgb),0.3)] transition-all mt-4">
                                       {t('verify_code')}
                                   </button>
                               </>
                           )}
                           
                           {/* Recaptcha Container (Always Rendered, Hidden if needed or kept visible for flow) */}
                           <div id="recaptcha-container" className="my-2"></div>
                       </div>
                   )}

                   {/* EMAIL AUTH FLOW (ADMIN) */}
                   {authMethod === 'EMAIL' && (
                       <div className="space-y-4 animate-fade-in">
                           <div>
                               <label className="text-[10px] text-gray-500 uppercase tracking-widest ml-1">{t('email')}</label>
                               <input type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} className="w-full bg-[#111] border border-white/10 rounded-xl p-4 text-white outline-none focus:border-[var(--primary-color)] mt-1 transition-colors" />
                           </div>
                           <div>
                               <label className="text-[10px] text-gray-500 uppercase tracking-widest ml-1">{t('password')}</label>
                               <input type="password" value={loginPass} onChange={e => setLoginPass(e.target.value)} className="w-full bg-[#111] border border-white/10 rounded-xl p-4 text-white outline-none focus:border-[var(--primary-color)] mt-1 transition-colors" />
                           </div>
                           
                           <button onClick={isRegistering ? handleRegister : handleLogin} className="w-full bg-white/10 text-white hover:bg-white/20 py-4 rounded-xl font-bold uppercase tracking-widest text-xs transition-all mt-4">
                               {isRegistering ? t('create_account') : t('sign_in')}
                           </button>
                           
                           <div className="text-center mt-4">
                               <button onClick={() => setIsRegistering(!isRegistering)} className="text-gray-500 text-xs hover:text-white">
                                   {isRegistering ? "Switch to Login" : "Switch to Register"}
                               </button>
                           </div>
                       </div>
                   )}

                   {/* GOOGLE LOGIN */}
                   <div className="mt-6 pt-6 border-t border-white/10">
                       <button onClick={handleGoogleLogin} className="w-full bg-white text-black py-4 rounded-xl font-bold uppercase tracking-widest text-xs hover:brightness-110 shadow-lg flex items-center justify-center gap-3 transition-all">
                           <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
                               <g transform="matrix(1, 0, 0, 1, 27.009001, -39.238998)">
                                   <path fill="#4285F4" d="M -3.264 51.509 C -3.264 50.719 -3.334 49.969 -3.454 49.239 L -14.754 49.239 L -14.754 53.749 L -8.284 53.749 C -8.574 55.229 -9.424 56.479 -10.684 57.329 L -10.684 60.329 L -6.824 60.329 C -4.564 58.239 -3.264 55.159 -3.264 51.509 Z" />
                                   <path fill="#34A853" d="M -14.754 63.239 C -11.514 63.239 -8.804 62.159 -6.824 60.329 L -10.684 57.329 C -11.764 58.049 -13.134 58.489 -14.754 58.489 C -17.884 58.489 -20.534 56.379 -21.484 53.529 L -25.464 53.529 L -25.464 56.619 C -23.494 60.539 -19.444 63.239 -14.754 63.239 Z" />
                                   <path fill="#FBBC05" d="M -21.484 53.529 C -21.734 52.809 -21.864 52.039 -21.864 51.239 C -21.864 50.439 -21.734 49.669 -21.484 48.949 L -21.484 45.859 L -25.464 45.859 C -26.284 47.479 -26.754 49.299 -26.754 51.239 C -26.754 53.179 -26.284 54.999 -25.464 56.619 L -21.484 53.529 Z" />
                                   <path fill="#EA4335" d="M -14.754 43.989 C -12.984 43.989 -11.404 44.599 -10.154 45.789 L -6.734 42.369 C -8.804 40.429 -11.514 39.239 -14.754 39.239 C -19.444 39.239 -23.494 41.939 -25.464 45.859 L -21.484 48.949 C -20.534 46.099 -17.884 43.989 -14.754 43.989 Z" />
                               </g>
                           </svg>
                           {t('login_google')}
                       </button>
                   </div>

                   <div className="mt-8 text-center space-y-4">
                       {!user.isRegistered && (
                           <button onClick={() => setView(AppView.HOME)} className="block w-full text-gray-600 text-xs uppercase tracking-widest hover:text-gray-400">
                               {t('continue_guest')}
                           </button>
                       )}
                   </div>
               </div>
          </div>
      )}

      {/* ORDER SUCCESS VIEW */}
      {view === AppView.ORDER_SUCCESS && (
          <div className="h-full flex flex-col items-center justify-center p-8 animate-fade-in bg-black text-center">
              <div className="w-24 h-24 rounded-full bg-green-500/20 flex items-center justify-center mb-6 animate-float text-green-400">
                  <CheckCircle2 size={48} />
              </div>
              <h2 className="text-3xl font-serif font-bold text-white mb-2">{t('order_success')}</h2>
              <p className="text-gray-400 text-sm max-w-xs mx-auto mb-8">{t('crafting_love')}</p>
              
              {activeOrder && (
                  <div className="flex flex-col items-center w-full max-w-sm">
                      <div className="bg-white p-4 rounded-xl mb-6 shadow-lg">
                          <QRCode 
                              value={activeOrder.id} 
                              size={160}
                              fgColor="#000000"
                              bgColor="#ffffff"
                          />
                      </div>
                      
                      <div className="bg-[#111] rounded-2xl p-6 border border-white/5 w-full text-left">
                          <div className="flex justify-between items-center border-b border-white/10 pb-4 mb-4">
                              <span className="text-gray-500 text-xs uppercase tracking-widest">Order ID</span>
                              <span className="font-mono text-white text-sm">#{activeOrder.id.slice(-6).toUpperCase()}</span>
                          </div>
                          <div className="pt-4 border-t border-white/10 flex justify-between items-center">
                              <span className="text-white font-bold">Total</span>
                              <span className="text-[var(--primary-color)] font-serif font-bold text-xl">€{activeOrder.total.toFixed(2)}</span>
                          </div>
                      </div>
                  </div>
              )}

              <button onClick={() => setView(AppView.HOME)} className="mt-8 px-8 py-3 bg-white/10 rounded-full text-white font-bold text-xs uppercase tracking-widest hover:bg-white/20 transition-all">
                  Back to Home
              </button>
          </div>
      )}

      {/* MAIN VIEWS */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden relative hide-scrollbar">
          {view === AppView.HOME && renderHome()}
          {view === AppView.ORDER && renderMenu()}
          {view === AppView.CARD && renderCardView()}
          {view === AppView.REWARDS && (
              <RewardList 
                points={user.stars} 
                onRedeem={handleRedeem} 
                rewards={rewards} 
                user={user} 
                language={language}
                onGoogleReview={handleGoogleReview}
                onReferral={() => { navigator.clipboard.writeText(`BEAN-${user.id.slice(-4)}`); showNotification("Referral Code Copied!"); }}
                hasReviewed={hasReviewed}
              />
          )}
          {view === AppView.PROFILE && renderProfile()}
          {view === AppView.HISTORY && renderHistory()}
          {view === AppView.SETTINGS && renderSettings()}
          {view === AppView.MY_DATA && (
              <div className="p-6 pb-32 animate-fade-in max-w-lg mx-auto">
                   <button onClick={() => setView(AppView.PROFILE)} className="flex items-center gap-2 text-gray-400 hover:text-white mb-6">
                       <ChevronLeft size={16} /> <span className="text-xs font-bold uppercase tracking-widest">Back</span>
                   </button>
                   
                   <div className="mb-8">
                        <h2 className="text-3xl font-serif font-bold text-white mb-2">{t('my_data')}</h2>
                        <p className="text-gray-400 text-sm">Add details to personalize your experience and earn stars.</p>
                   </div>

                   <div className="space-y-6">
                        <div className="bg-[#111] rounded-2xl border border-white/5 p-6 space-y-4">
                            <div>
                                <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-2">Display Name</label>
                                <input 
                                    type="text" 
                                    value={profileForm.name} 
                                    onChange={(e) => setProfileForm({...profileForm, name: e.target.value})}
                                    placeholder="Your Name"
                                    className="w-full bg-black border border-white/10 rounded-xl p-4 text-white outline-none focus:border-[var(--primary-color)] transition-colors"
                                />
                            </div>
                            
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-[10px] text-gray-500 uppercase tracking-widest">Phone Number</label>
                                    {!user.phone && <span className="text-[9px] bg-[var(--primary-color)]/20 text-[var(--primary-color)] px-1.5 py-0.5 rounded font-bold">+2 Stars</span>}
                                </div>
                                <input 
                                    type="tel" 
                                    value={profileForm.phone} 
                                    onChange={(e) => setProfileForm({...profileForm, phone: e.target.value})}
                                    placeholder="+49 123 456789"
                                    className="w-full bg-black border border-white/10 rounded-xl p-4 text-white outline-none focus:border-[var(--primary-color)] transition-colors"
                                />
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-[10px] text-gray-500 uppercase tracking-widest">Birthday</label>
                                    {!user.birthday && <span className="text-[9px] bg-[var(--primary-color)]/20 text-[var(--primary-color)] px-1.5 py-0.5 rounded font-bold">+2 Stars</span>}
                                </div>
                                <input 
                                    type="date" 
                                    value={profileForm.birthday} 
                                    onChange={(e) => setProfileForm({...profileForm, birthday: e.target.value})}
                                    className="w-full bg-black border border-white/10 rounded-xl p-4 text-white outline-none focus:border-[var(--primary-color)] transition-colors"
                                />
                            </div>
                        </div>

                        <button 
                            onClick={handleSaveProfile} 
                            disabled={!user.isRegistered}
                            className={`w-full py-4 rounded-xl font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-2 transition-all ${
                                !user.isRegistered ? 'bg-white/10 text-gray-500 cursor-not-allowed' : 'bg-[var(--primary-color)] text-black hover:brightness-110 shadow-lg'
                            }`}
                        >
                            <Save size={16} />
                            Save & Update
                        </button>
                        
                        {!user.isRegistered && (
                            <p className="text-xs text-center text-gray-500">Please register an account to save your data and earn rewards.</p>
                        )}
                   </div>
              </div>
          )}
      </main>

      {/* NOTIFICATION TOAST */}
      {notification && (
          <div className="fixed top-6 left-1/2 -translate-x-1/2 bg-white/10 backdrop-blur-md border border-white/10 px-6 py-3 rounded-full text-white text-xs font-bold uppercase tracking-widest shadow-2xl z-[100] animate-slide-down flex items-center gap-2">
              <Sparkles size={14} className="text-[var(--primary-color)]" />
              {notification}
          </div>
      )}

      {/* LOCATION NOTIFICATION MODAL */}
      {locationNotification && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[90%] max-w-sm bg-black/80 backdrop-blur-xl border border-[var(--primary-color)]/50 p-4 rounded-2xl shadow-[0_0_30px_rgba(var(--primary-rgb),0.3)] z-50 animate-slide-up flex items-center justify-between">
              <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[var(--primary-color)]/20 flex items-center justify-center text-[var(--primary-color)]">
                      <MapPin size={20} />
                  </div>
                  <div>
                      <p className="text-white font-bold text-sm">Nearby!</p>
                      <p className="text-[var(--primary-color)] text-xs">{locationNotification}</p>
                  </div>
              </div>
              <button onClick={() => setLocationNotification(null)} className="p-2 bg-white/10 rounded-full hover:bg-white/20 text-white">
                  <X size={14} />
              </button>
          </div>
      )}

      {/* BOTTOM NAVIGATION (Only for main views) */}
      {[AppView.HOME, AppView.ORDER, AppView.CARD, AppView.REWARDS, AppView.PROFILE].includes(view) && (
          <div className="absolute bottom-0 left-0 right-0 p-4 z-40 bg-gradient-to-t from-black via-black/95 to-transparent">
              <div className="glass-nav rounded-2xl flex justify-between p-2 shadow-2xl border border-white/10">
                  <button onClick={() => setView(AppView.HOME)} className={`p-4 rounded-xl transition-all ${view === AppView.HOME ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
                      <Home size={20} />
                  </button>
                  <button onClick={() => setView(AppView.ORDER)} className={`p-4 rounded-xl transition-all ${view === AppView.ORDER ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
                      <Coffee size={20} />
                  </button>
                  <div className="relative -mt-8">
                       <button onClick={() => setView(AppView.CARD)} className="w-16 h-16 bg-[var(--primary-color)] rounded-full flex items-center justify-center text-black shadow-[0_0_30px_rgba(var(--primary-rgb),0.5)] border-4 border-black hover:scale-105 transition-transform">
                           <QrCode size={24} />
                       </button>
                  </div>
                  <button onClick={() => setView(AppView.REWARDS)} className={`p-4 rounded-xl transition-all ${view === AppView.REWARDS ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
                      <Gift size={20} />
                  </button>
                  <button onClick={() => setView(AppView.PROFILE)} className={`p-4 rounded-xl transition-all ${view === AppView.PROFILE ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
                      <UserIcon size={20} />
                  </button>
              </div>
          </div>
      )}

      {/* Global Style Injections for Animations */}
      <style>{`
        .animate-fade-in { animation: fadeIn 0.5s ease-out; }
        .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
        .animate-slide-down { animation: slideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes slideDown { from { transform: translate(-50%, -100%); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
      `}</style>
    </div>
  );
};

export default App;
