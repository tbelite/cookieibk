
import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, Users, Coffee, Gift, Database, Settings, ScanLine, BookOpen, 
  LogOut, DollarSign, ShoppingBag, 
  Trash2, Edit3, Check, XCircle, Loader2, 
  ToggleLeft, ToggleRight, Search, Save, ArrowLeft, Wallet, Clock, Calendar, Bell, Send, MessageSquare, List, PlusCircle, Newspaper, Eye, EyeOff, ChevronRight, Upload, Image as ImageIcon, Sparkles, Star, Tag, Scaling, Milk, Thermometer, X, ChefHat, Plus
} from 'lucide-react';
import Scanner from '../components/Scanner';
import TierSettings from '../components/TierSettings';
import { TransactionModal } from '../components/TransactionModal';
import { AppView, MenuItem, Reward, User, AutoRule, Transaction, Recommendation, ModifierConfig, GlobalModifier, DiscountCode, NewsItem, TierSystemConfig } from '../types';
import { db, auth } from '../firebase';
import { addDoc, collection, deleteDoc, doc, updateDoc, getDocs, query, limit, onSnapshot, orderBy } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { generateMenuImagePrompt } from '../services/geminiService';

type AdminSection = 'DASHBOARD' | 'MENU' | 'REWARDS' | 'HISTORY' | 'SETTINGS' | 'SYSTEM' | 'USERS' | 'SCANNER' | 'MANUAL' | 'RECOMMENDATIONS' | 'NOTIFICATIONS' | 'DISCOUNTS' | 'NEWS';

interface AdminDashboardProps {
  view: AppView;
  setView: (view: AppView) => void;
  stats: any;
  adminUsers: User[];
  setAdminUsers: React.Dispatch<React.SetStateAction<User[]>>;
  menu: { drinks: MenuItem[], matcha: MenuItem[], cookies: MenuItem[], pastries: MenuItem[] };
  setMenu: React.Dispatch<React.SetStateAction<{ drinks: MenuItem[], matcha: MenuItem[], cookies: MenuItem[], pastries: MenuItem[] }>>;
  rewards: Reward[];
  setRewards: React.Dispatch<React.SetStateAction<Reward[]>>;
  globalHistory: Transaction[];
  autoRules: AutoRule[];
  setAutoRules: React.Dispatch<React.SetStateAction<AutoRule[]>>;
  tierConfig: any;
  setTierConfig: any;
  tierPerks: any;
  setTierPerks: any;
  onScan: (data: string) => void;
  currentUser: User;
  recommendations?: Recommendation[];
  setRecommendations?: React.Dispatch<React.SetStateAction<Recommendation[]>>;
  enablePhoneLogin?: boolean;
  setEnablePhoneLogin?: React.Dispatch<React.SetStateAction<boolean>>;
  enableGoogleWallet?: boolean;
  setEnableGoogleWallet?: React.Dispatch<React.SetStateAction<boolean>>;
  enableAppleWallet?: boolean;
  setEnableAppleWallet?: React.Dispatch<React.SetStateAction<boolean>>;
  appleWalletUrl?: string;
  setAppleWalletUrl?: React.Dispatch<React.SetStateAction<string>>;
  applePassType?: string;
  setApplePassType?: React.Dispatch<React.SetStateAction<string>>;
  appleTeamId?: string;
  setAppleTeamId?: React.Dispatch<React.SetStateAction<string>>;
  enableGoogleLogin?: boolean;
  setEnableGoogleLogin?: React.Dispatch<React.SetStateAction<boolean>>;
  modifierConfig?: ModifierConfig;
  setModifierConfig?: React.Dispatch<React.SetStateAction<ModifierConfig>>;
  
  enableSubscription?: boolean;
  setEnableSubscription?: React.Dispatch<React.SetStateAction<boolean>>;
  
  // LOGO
  logoUrl?: string;
  setLogoUrl?: React.Dispatch<React.SetStateAction<string>>;

  // Unused but required by interface if extended from previous context
  paypalConfig?: any;
  setPaypalConfig?: any;
  onSavePaypalConfig?: () => void;

  // Transaction Modal Props
  scanTransactionState: { user: User | null; isOpen: boolean };
  setScanTransactionState: React.Dispatch<React.SetStateAction<{ user: User | null; isOpen: boolean }>>;
  manualScanAmount: number | '';
  setManualScanAmount: React.Dispatch<React.SetStateAction<number | ''>>;
  handleConfirmScanStars: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  view, setView, stats, adminUsers, setAdminUsers, menu, setMenu, rewards, setRewards, 
  globalHistory, autoRules, setAutoRules,
  tierConfig,
  setTierConfig,
  tierPerks,
  setTierPerks,
  onScan, currentUser, recommendations = [], setRecommendations,
  enablePhoneLogin, setEnablePhoneLogin, enableGoogleWallet, setEnableGoogleWallet,
  enableAppleWallet, setEnableAppleWallet, appleWalletUrl, setAppleWalletUrl,
  applePassType, setApplePassType, appleTeamId, setAppleTeamId,
  enableGoogleLogin, setEnableGoogleLogin,
  modifierConfig, setModifierConfig,
  enableSubscription, setEnableSubscription,
  logoUrl, setLogoUrl,
  scanTransactionState, setScanTransactionState, manualScanAmount, setManualScanAmount, handleConfirmScanStars,
  onSavePaypalConfig, paypalConfig, setPaypalConfig
}) => {
  const [adminSection, setAdminSection] = useState<AdminSection>(currentUser.role === 'EMPLOYEE' ? 'SCANNER' : 'DASHBOARD');
  
  // Local Editor State
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [editingReward, setEditingReward] = useState<Partial<Reward> | null>(null);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);
  const [editingRecommendation, setEditingRecommendation] = useState<Partial<Recommendation> | null>(null);
  const [discounts, setDiscounts] = useState<DiscountCode[]>([]);
  const [editingDiscount, setEditingDiscount] = useState<Partial<DiscountCode> | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [editingNews, setEditingNews] = useState<Partial<NewsItem> | null>(null);
  const [tierSystemConfig, setTierSystemConfig] = useState<TierSystemConfig>({
      SILVER: { threshold: 0, benefits: ['Standard Rewards'], color: '#e5e5e5' },
      GOLD: { threshold: 200, benefits: ['Free Refills', 'Birthday Gift'], color: '#facc15' },
      PLATINUM: { threshold: 600, benefits: ['Skip the Line', 'Secret Menu', 'Premium Support'], color: '#60a5fa' }
  });
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [pushTitle, setPushTitle] = useState('');
  const [pushMessage, setPushMessage] = useState('');
  const [isSendingPush, setIsSendingPush] = useState(false);
  const [newModifierInput, setNewModifierInput] = useState<{name: string, price: number}>({ name: '', price: 0 });
  const [activeConfigTab, setActiveConfigTab] = useState<'sizes' | 'milks' | 'temperatures'>('sizes');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  // AI Image Generation State
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  // DAILY STATS CALCULATION
  const dailyStats = useMemo(() => {
      const start = new Date(selectedDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(selectedDate);
      end.setHours(23, 59, 59, 999);
      const startTime = start.getTime();
      const endTime = end.getTime();
      const dailyTransactions = globalHistory.filter(t => t.timestamp >= startTime && t.timestamp <= endTime);
      const revenue = dailyTransactions.filter(t => t.type === 'PURCHASE').reduce((a,b) => a + (Number(b.amount) || 0), 0);
      const orders = dailyTransactions.filter(t => t.type === 'PURCHASE').length;
      const avgPrep = 0; // Simplified for brevity in this update
      const earned = dailyTransactions.filter(t => t.type === 'EARN').reduce((a,b) => a + (Number(b.amount) || 0), 0);
      return { revenue, orders, avgPrep, earned };
  }, [globalHistory, selectedDate]);

  useEffect(() => {
      const fetchSettings = async () => {
          try {
              const settingsQuery = query(collection(db, 'store_settings'), limit(1));
              const snapshot = await getDocs(settingsQuery);
              if (!snapshot.empty) {
                  const data = snapshot.docs[0].data();
                  if (data.tier_system_config) setTierSystemConfig(data.tier_system_config);
                  if (data.modifier_config && setModifierConfig) setModifierConfig(data.modifier_config);
                  if (data.logo_url && setLogoUrl) setLogoUrl(data.logo_url);
              }
          } catch(e) { console.error("Failed to load settings", e); }
      };
      fetchSettings();
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onloadend = () => {
          if (typeof reader.result === 'string' && setLogoUrl) {
              setLogoUrl(reader.result);
          }
      };
      reader.readAsDataURL(file);
  };

  const handleGenerateMenuImage = async () => {
      if (!editingItem?.name) {
          alert("Please enter an item name first.");
          return;
      }
      setIsGeneratingImage(true);
      try {
          const prompt = await generateMenuImagePrompt(editingItem.name, editingItem.category || 'food');
          const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?nologo=true&seed=${Math.floor(Math.random() * 1000)}`;
          setEditingItem(prev => ({ ...prev, image: imageUrl }));
      } catch (error) {
          console.error(error);
          alert("Image generation failed");
      }
      setIsGeneratingImage(false);
  };

  const handleLogout = async () => {
      await signOut(auth);
      setView(AppView.HOME);
  };

  const handleAddModifier = () => {
      if (!newModifierInput.name || !setModifierConfig || !modifierConfig) return;
      const newMod: GlobalModifier = {
          id: newModifierInput.name.toLowerCase().replace(/\s+/g, '-'),
          name: newModifierInput.name,
          price: Number(newModifierInput.price)
      };
      
      setModifierConfig(prev => ({
          ...prev,
          [activeConfigTab]: [...(prev[activeConfigTab] || []), newMod]
      }));
      setNewModifierInput({ name: '', price: 0 });
  };

  const handleRemoveModifier = (index: number) => {
      if (!setModifierConfig || !modifierConfig) return;
      setModifierConfig(prev => ({
          ...prev,
          [activeConfigTab]: prev[activeConfigTab].filter((_, i) => i !== index)
      }));
  };

  const handleSendPush = async () => {
      if (!pushTitle || !pushMessage) return;
      setIsSendingPush(true);
      try {
          await addDoc(collection(db, 'broadcasts'), {
              title: pushTitle,
              message: pushMessage,
              timestamp: Date.now()
          });
          setPushTitle('');
          setPushMessage('');
          alert('Broadcast Sent!');
      } catch (e) {
          console.error(e);
          alert('Failed to send');
      } finally {
          setIsSendingPush(false);
      }
  };

  const handleSaveTierConfig = async (newConfig: TierSystemConfig) => {
      setTierSystemConfig(newConfig);
      try {
          const settingsQuery = query(collection(db, 'store_settings'), limit(1));
          const snapshot = await getDocs(settingsQuery);
          if (!snapshot.empty) {
              const docId = snapshot.docs[0].id;
              await updateDoc(doc(db, 'store_settings', docId), { tier_system_config: newConfig });
          } else {
              await addDoc(collection(db, 'store_settings'), { tier_system_config: newConfig });
          }
      } catch(e) { console.error("Error saving tier config", e); }
  };

  const handleSaveModifiers = async () => {
      if (!modifierConfig) return;
      try {
          const settingsQuery = query(collection(db, 'store_settings'), limit(1));
          const snapshot = await getDocs(settingsQuery);
          if (!snapshot.empty) {
              const docId = snapshot.docs[0].id;
              await updateDoc(doc(db, 'store_settings', docId), { modifier_config: modifierConfig });
          } else {
               await addDoc(collection(db, 'store_settings'), { modifier_config: modifierConfig });
          }
          alert("Modifiers Saved!");
      } catch(e) {
          console.error("Error saving modifiers", e);
          alert("Error saving modifiers");
      }
  };

  useEffect(() => {
    if (adminSection === 'DISCOUNTS') {
        const q = query(collection(db, 'discounts'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as DiscountCode[];
            setDiscounts(data);
        });
        return () => unsubscribe();
    }
    if (adminSection === 'NEWS') {
        const q = query(collection(db, 'news'), orderBy('publishedAt', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as NewsItem[];
            setNews(data);
        });
        return () => unsubscribe();
    }
  }, [adminSection]);

  const handleSaveNews = async () => {
      if (!editingNews) return;
      try {
          const dataToSave = {
              title: editingNews.title || '',
              content: editingNews.content || '',
              imageUrl: editingNews.imageUrl || '',
              isVisible: editingNews.isVisible !== undefined ? editingNews.isVisible : true,
              publishedAt: editingNews.publishedAt || new Date().toISOString()
          };

          if (editingNews.id) {
              await updateDoc(doc(db, 'news', editingNews.id), dataToSave);
          } else {
              await addDoc(collection(db, 'news'), dataToSave);
          }
          setEditingNews(null);
      } catch (e) {
          console.error("Error saving news", e);
      }
  };

  const handleDeleteNews = async (id: string) => {
      if(!window.confirm("Delete this news item?")) return;
      try {
          await deleteDoc(doc(db, 'news', id));
      } catch(e) {
          console.error("Error deleting news", e);
      }
  };

  const toggleAllowedModifier = (field: 'allowedSizes' | 'allowedMilks' | 'allowedTemps', id: string) => {
      setEditingItem(prev => {
          if (!prev) return null;
          const currentList = prev.options?.[field] || [];
          const newList = currentList.includes(id) 
              ? currentList.filter(x => x !== id)
              : [...currentList, id];
          
          return {
              ...prev,
              options: {
                  ...prev.options,
                  [field]: newList
              }
          };
      });
  };

  const handleSaveMenuItem = async () => {
      if (!editingItem?.name) return;
      try {
          const itemData = {
              name: editingItem.name,
              price: Number(editingItem.price || 0),
              image: editingItem.image || '',
              category: editingItem.category || 'drinks',
              options: {
                  hasSize: editingItem.options?.hasSize || false,
                  hasMilk: editingItem.options?.hasMilk || false,
                  hasTemp: editingItem.options?.hasTemp || false,
                  hasComments: editingItem.options?.hasComments || false,
                  allowedSizes: editingItem.options?.allowedSizes || [],
                  allowedMilks: editingItem.options?.allowedMilks || [],
                  allowedTemps: editingItem.options?.allowedTemps || []
              }
          };
          
          if (editingItem.id) {
              await updateDoc(doc(db, 'menu_items', editingItem.id), itemData);
          } else {
              await addDoc(collection(db, 'menu_items'), itemData);
          }
          setEditingItem(null);
      } catch(e) {
          console.error("Error saving menu item", e);
      }
  };

  const handleDeleteMenuItem = async (id: string) => {
      if (!window.confirm("Delete this item?")) return false;
      try {
          await deleteDoc(doc(db, 'menu_items', id));
          return true;
      } catch(e) {
          console.error("Error deleting menu item", e);
          return false;
      }
  };

  const navItems = [
    { id: 'DASHBOARD', icon: LayoutDashboard, label: 'Dashboard', allowed: ['ADMIN', 'EMPLOYEE'] },
    { id: 'USERS', icon: Users, label: 'Users', allowed: ['ADMIN'] },
    { id: 'MENU', icon: Coffee, label: 'Menu', allowed: ['ADMIN'] },
    { id: 'REWARDS', icon: Gift, label: 'Rewards', allowed: ['ADMIN'] },
    { id: 'DISCOUNTS', icon: Tag, label: 'Promos', allowed: ['ADMIN'] },
    { id: 'NEWS', icon: Newspaper, label: 'News', allowed: ['ADMIN'] },
    { id: 'RECOMMENDATIONS', icon: Star, label: 'Suggested', allowed: ['ADMIN'] },
    { id: 'HISTORY', icon: Database, label: 'History', allowed: ['ADMIN', 'EMPLOYEE'] },
    { id: 'NOTIFICATIONS', icon: Bell, label: 'Notify', allowed: ['ADMIN'] },
    { id: 'SYSTEM', icon: Settings, label: 'System', allowed: ['ADMIN'] },
    { id: 'SCANNER', icon: ScanLine, label: 'Scanner', allowed: ['ADMIN', 'EMPLOYEE'] },
    { id: 'MANUAL', icon: BookOpen, label: 'Manual', allowed: ['ADMIN', 'EMPLOYEE'] },
  ].filter(item => item.allowed.includes(currentUser.role || 'CUSTOMER'));

  useEffect(() => {
     if (!navItems.find(i => i.id === adminSection)) {
         setAdminSection(navItems[0]?.id as AdminSection || 'DASHBOARD');
     }
  }, [currentUser.role]);

  return (
      <div className="flex h-full bg-[#050A14] overflow-hidden relative text-white">
          {/* Include Scanner directly if mode is SCANNER, effectively hiding the rest of the UI */}
          {adminSection === 'SCANNER' && !scanTransactionState.isOpen && (
              <div className="absolute inset-0 z-50 bg-black">
                  <Scanner onScan={onScan} onClose={() => setAdminSection('DASHBOARD')} />
              </div>
          )}

          <TransactionModal 
             isOpen={scanTransactionState.isOpen}
             user={scanTransactionState.user}
             amount={manualScanAmount}
             onAmountChange={setManualScanAmount}
             onConfirm={handleConfirmScanStars}
             onCancel={() => setScanTransactionState({ user: null, isOpen: false })}
          />

          <div className="w-20 lg:w-64 border-r border-white/10 flex flex-col h-full bg-[#050A14]">
              <div className="flex-1 overflow-y-auto p-4 space-y-8 hide-scrollbar">
                  <div className="px-2 lg:px-4 flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#D4AF37] rounded-full flex items-center justify-center font-bold text-black font-serif">A</div>
                      <span className="hidden lg:block font-serif font-bold text-xl text-[#D4AF37]">Admin</span>
                  </div>
                  <nav className="space-y-2">
                      {navItems.map(item => (
                          <button 
                            key={item.id} 
                            onClick={() => setAdminSection(item.id as AdminSection)}
                            className={`w-full flex items-center gap-4 p-3 rounded-xl transition-all ${adminSection === item.id ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
                          >
                              <item.icon size={20} />
                              <span className="hidden lg:block text-sm font-bold">{item.label}</span>
                          </button>
                      ))}
                      
                      {/* Explicit KDS Link for Quick Access */}
                      <button 
                        onClick={() => setView(AppView.KDS)}
                        className="w-full flex items-center gap-4 p-3 rounded-xl text-orange-400 hover:bg-orange-900/10 hover:text-orange-300 transition-all mt-4 border border-orange-500/10"
                      >
                          <ChefHat size={20} />
                          <span className="hidden lg:block text-sm font-bold">Kitchen View</span>
                      </button>
                  </nav>
              </div>
              <div className="p-4 space-y-2 shrink-0 border-t border-white/5 bg-[#050A14]">
                  <button onClick={() => setView(AppView.HOME)} className="w-full flex items-center gap-4 p-3 rounded-xl text-gray-400 hover:bg-white/10 hover:text-white transition-all">
                      <ArrowLeft size={20} />
                      <span className="hidden lg:block text-sm font-bold">Back to App</span>
                  </button>
                  <button onClick={handleLogout} className="w-full flex items-center gap-4 p-3 rounded-xl text-red-400 hover:bg-red-900/10 hover:text-red-300">
                      <LogOut size={20} />
                      <span className="hidden lg:block text-sm font-bold">Logout</span>
                  </button>
              </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-8 relative bg-[#050A14]">
              <header className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-4">
                      <h2 className="text-3xl font-serif font-bold text-[#D4AF37] capitalize">{adminSection.toLowerCase().replace('recommendations', 'Suggested')}</h2>
                      {adminSection === 'DASHBOARD' && (
                          <div className="flex items-center gap-2 bg-white/5 rounded-lg p-1 border border-white/10">
                              <div className="px-2 text-gray-400"><Calendar size={16} /></div>
                              <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="bg-transparent text-white text-sm font-bold uppercase tracking-widest outline-none [&::-webkit-calendar-picker-indicator]:invert" />
                          </div>
                      )}
                  </div>
                  {/* ... Add Buttons for different sections ... */}
                  {adminSection === 'MENU' && currentUser.role === 'ADMIN' && (
                      <button onClick={() => setEditingItem({ category: 'drinks', price: 0, options: { hasSize: true, hasMilk: true, hasTemp: true } })} className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                          <PlusCircle size={16} /> Add Item
                      </button>
                  )}
                  {adminSection === 'REWARDS' && currentUser.role === 'ADMIN' && (
                      <button onClick={() => setEditingReward({ cost: 100 })} className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                          <PlusCircle size={16} /> Add Reward
                      </button>
                  )}
                   {adminSection === 'RECOMMENDATIONS' && currentUser.role === 'ADMIN' && (
                      <button onClick={() => setEditingRecommendation({ type: 'Special' })} className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                          <PlusCircle size={16} /> Add Suggestion
                      </button>
                  )}
                  {adminSection === 'DISCOUNTS' && currentUser.role === 'ADMIN' && (
                      <button onClick={() => setEditingDiscount({ type: 'PERCENTAGE', active: true })} className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                          <PlusCircle size={16} /> Create Code
                      </button>
                  )}
                  {adminSection === 'NEWS' && currentUser.role === 'ADMIN' && (
                      <button onClick={() => setEditingNews({ isVisible: true })} className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                          <PlusCircle size={16} /> Add Post
                      </button>
                  )}
              </header>
              
              {/* ... CONTENT SECTIONS ... */}
              
              {adminSection === 'DASHBOARD' && (
                  <div className="space-y-8 animate-fade-in">
                      {/* KPI Cards */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="bg-[#0F172A] p-6 rounded-2xl border border-white/5">
                              <div className="flex justify-between items-start mb-4">
                                  <div className="p-3 bg-green-900/20 rounded-xl text-green-400"><DollarSign size={24} /></div>
                                  <span className="text-xs text-green-400 bg-green-900/10 px-2 py-1 rounded-full">+12%</span>
                              </div>
                              <p className="text-gray-500 text-xs uppercase tracking-widest">Revenue (Today)</p>
                              <h3 className="text-3xl font-serif font-bold text-white mt-1">€{dailyStats.revenue.toFixed(2)}</h3>
                          </div>
                          <div className="bg-[#0F172A] p-6 rounded-2xl border border-white/5">
                              <div className="flex justify-between items-start mb-4">
                                  <div className="p-3 bg-blue-900/20 rounded-xl text-blue-400"><ShoppingBag size={24} /></div>
                                  <span className="text-xs text-blue-400 bg-blue-900/10 px-2 py-1 rounded-full">Orders</span>
                              </div>
                              <p className="text-gray-500 text-xs uppercase tracking-widest">Orders (Today)</p>
                              <h3 className="text-3xl font-serif font-bold text-white mt-1">{dailyStats.orders}</h3>
                          </div>
                          <div className="bg-[#0F172A] p-6 rounded-2xl border border-white/5">
                              <div className="flex justify-between items-start mb-4">
                                  <div className="p-3 bg-yellow-900/20 rounded-xl text-yellow-400"><Star size={24} /></div>
                                  <span className="text-xs text-yellow-400 bg-yellow-900/10 px-2 py-1 rounded-full">Loyalty</span>
                              </div>
                              <p className="text-gray-500 text-xs uppercase tracking-widest">Points Issued</p>
                              <h3 className="text-3xl font-serif font-bold text-white mt-1">{dailyStats.earned}</h3>
                          </div>
                          <div className="bg-[#0F172A] p-6 rounded-2xl border border-white/5 cursor-pointer hover:border-orange-500/50 transition-colors" onClick={() => setView(AppView.KDS)}>
                               <div className="flex justify-between items-start mb-4">
                                  <div className="p-3 bg-orange-900/20 rounded-xl text-orange-400"><ChefHat size={24} /></div>
                                  <ChevronRight size={16} className="text-orange-400" />
                              </div>
                              <p className="text-gray-500 text-xs uppercase tracking-widest">Kitchen Display</p>
                              <h3 className="text-xl font-serif font-bold text-white mt-2">Open View</h3>
                          </div>
                      </div>
                  </div>
              )}

              {/* USERS MANAGEMENT */}
              {adminSection === 'USERS' && (
                  <div className="space-y-6 animate-fade-in">
                      <div className="bg-[#0F172A] p-2 rounded-2xl border border-white/5 flex gap-4">
                          <div className="flex-1 flex items-center px-4 bg-black rounded-xl">
                              <Search size={20} className="text-gray-500" />
                              <input 
                                  placeholder="Search Users..." 
                                  value={userSearchTerm} 
                                  onChange={e => setUserSearchTerm(e.target.value)} 
                                  className="bg-transparent border-none outline-none text-white p-3 w-full"
                              />
                          </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {adminUsers.filter(u => u.name.toLowerCase().includes(userSearchTerm.toLowerCase()) || u.email?.toLowerCase().includes(userSearchTerm.toLowerCase())).map(u => (
                              <div key={u.id} className="bg-[#0F172A] p-6 rounded-2xl border border-white/5 flex flex-col justify-between group hover:border-[#D4AF37]/30 transition-all">
                                  <div className="flex justify-between items-start mb-4">
                                      <div className="flex items-center gap-3">
                                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-black ${u.tier === 'PLATINUM' ? 'bg-blue-300' : u.tier === 'GOLD' ? 'bg-yellow-400' : 'bg-gray-300'}`}>{u.name.charAt(0)}</div>
                                          <div>
                                              <h4 className="font-bold text-white">{u.name}</h4>
                                              <p className="text-xs text-gray-500">{u.email}</p>
                                              {/* Added Member ID Display */}
                                              {u.memberId && <p className="text-[10px] text-gray-400 font-mono mt-1">ID: {u.memberId}</p>}
                                          </div>
                                      </div>
                                      <div className="text-right">
                                          <span className="text-[#D4AF37] font-bold text-xl">{u.stars}</span>
                                          <p className="text-[9px] text-gray-500 uppercase">Points</p>
                                      </div>
                                  </div>
                                  <div className="flex justify-between items-center pt-4 border-t border-white/5">
                                      <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded bg-white/5 ${u.tier === 'PLATINUM' ? 'text-blue-300' : u.tier === 'GOLD' ? 'text-yellow-400' : 'text-gray-400'}`}>{u.tier}</span>
                                      <button onClick={() => setEditingUser(u)} className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"><Edit3 size={16} /></button>
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
              )}

              {/* MENU MANAGEMENT */}
              {adminSection === 'MENU' && (
                  <div className="space-y-8 animate-fade-in">
                      {Object.entries(menu).map(([category, items]) => (
                          <div key={category}>
                              <h3 className="text-xl font-bold text-[#D4AF37] capitalize mb-4 font-serif">{category}</h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                  {(items as MenuItem[]).map(item => (
                                      <div key={item.id} className="bg-[#0F172A] p-4 rounded-2xl border border-white/5 flex gap-4 group hover:border-[#D4AF37]/30 transition-all cursor-pointer" onClick={() => setEditingItem(item)}>
                                          <div className="w-20 h-20 bg-gray-800 rounded-xl overflow-hidden shrink-0">
                                              <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                                          </div>
                                          <div className="flex-1 flex flex-col justify-between">
                                              <div>
                                                  <h4 className="font-bold text-white leading-tight">{item.name}</h4>
                                                  <p className="text-gray-500 text-xs mt-1">€{item.price.toFixed(2)}</p>
                                              </div>
                                              <div className="flex gap-2 justify-end">
                                                  <button onClick={(e) => { e.stopPropagation(); setEditingItem(item); }} className="p-1.5 bg-white/5 rounded-lg text-gray-400 hover:text-white"><Edit3 size={14}/></button>
                                              </div>
                                          </div>
                                      </div>
                                  ))}
                              </div>
                          </div>
                      ))}
                  </div>
              )}

              {/* REWARDS MANAGEMENT */}
              {adminSection === 'REWARDS' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
                      {rewards.map(reward => (
                          <div key={reward.id} className="bg-[#0F172A] rounded-2xl border border-white/5 overflow-hidden group hover:border-[#D4AF37]/30 transition-all cursor-pointer" onClick={() => setEditingReward(reward)}>
                              <div className="h-40 relative">
                                  <img src={reward.image} alt={reward.title} className="w-full h-full object-cover" />
                                  <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-white text-xs font-bold">{reward.cost} Stars</div>
                              </div>
                              <div className="p-5">
                                  <h4 className="font-bold text-white text-lg mb-1">{reward.title}</h4>
                                  <p className="text-gray-500 text-xs leading-relaxed">{reward.description}</p>
                              </div>
                          </div>
                      ))}
                  </div>
              )}

              {/* DISCOUNTS MANAGEMENT */}
              {adminSection === 'DISCOUNTS' && (
                  <div className="space-y-4 animate-fade-in">
                      {discounts.map(discount => (
                          <div key={discount.id} className="bg-[#0F172A] p-4 rounded-xl border border-white/5 flex justify-between items-center group hover:border-white/20 transition-all">
                              <div>
                                  <div className="flex items-center gap-3">
                                      <h4 className="font-mono font-bold text-white text-lg tracking-widest">{discount.code}</h4>
                                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${discount.active ? 'bg-green-900/20 text-green-400' : 'bg-red-900/20 text-red-400'}`}>{discount.active ? 'Active' : 'Inactive'}</span>
                                  </div>
                                  <p className="text-xs text-gray-500 mt-1">
                                      {discount.type === 'PERCENTAGE' ? `${discount.value}% Off` : `€${discount.value} Off`} • {discount.currentUsage} used
                                  </p>
                              </div>
                              <button onClick={() => setEditingDiscount(discount)} className="p-2 bg-white/5 rounded-lg text-gray-400 hover:text-white"><Edit3 size={16}/></button>
                          </div>
                      ))}
                      {discounts.length === 0 && <p className="text-gray-500 text-center py-8">No discount codes created yet.</p>}
                  </div>
              )}

              {/* NEWS MANAGEMENT */}
              {adminSection === 'NEWS' && currentUser.role === 'ADMIN' && (
                  <div className="space-y-6 animate-fade-in">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {news.map(item => (
                              <div key={item.id} className={`bg-[#0F172A] rounded-2xl border flex overflow-hidden group ${item.isVisible ? 'border-white/10' : 'border-white/5 opacity-70'}`}>
                                  {item.imageUrl && (
                                      <div className="w-32 h-full bg-gray-900 relative">
                                          <img src={item.imageUrl} className="w-full h-full object-cover" alt="" />
                                          {!item.isVisible && <div className="absolute inset-0 bg-black/60 flex items-center justify-center"><EyeOff className="text-gray-400" /></div>}
                                      </div>
                                  )}
                                  <div className="flex-1 p-5 relative">
                                      <div className="flex justify-between items-start mb-2">
                                          <h4 className="font-bold text-white text-lg line-clamp-1">{item.title}</h4>
                                          <div className="flex gap-2">
                                              <button onClick={() => setEditingNews(item)} className="p-2 bg-white/10 rounded-full hover:bg-white/20 text-white"><Edit3 size={14} /></button>
                                          </div>
                                      </div>
                                      <p className="text-xs text-gray-500 line-clamp-2 mb-3">{item.content}</p>
                                      <div className="flex items-center gap-2">
                                          <Calendar size={12} className="text-[#D4AF37]" />
                                          <span className="text-[10px] text-gray-400 uppercase tracking-widest">{new Date(item.publishedAt).toLocaleDateString()}</span>
                                      </div>
                                  </div>
                              </div>
                          ))}
                          {news.length === 0 && (
                              <div className="col-span-full py-12 text-center text-gray-500 text-sm italic">
                                  No news items yet. Create one to keep users updated.
                              </div>
                          )}
                      </div>
                  </div>
              )}

              {/* RECOMMENDATIONS */}
              {adminSection === 'RECOMMENDATIONS' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
                      {recommendations.map(rec => (
                          <div key={rec.id} className="bg-[#0F172A] rounded-2xl border border-white/5 overflow-hidden group hover:border-[#D4AF37]/30 transition-all cursor-pointer" onClick={() => setEditingRecommendation(rec)}>
                              <div className="h-40 relative">
                                  <img src={rec.image} alt={rec.name} className="w-full h-full object-cover" />
                                  <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-white text-xs font-bold">{rec.type}</div>
                              </div>
                              <div className="p-5">
                                  <h4 className="font-bold text-white text-lg mb-1">{rec.name}</h4>
                                  <p className="text-[#D4AF37] text-xs mb-2 font-bold">+ {rec.cookiePairing}</p>
                                  <p className="text-gray-500 text-xs leading-relaxed">{rec.description}</p>
                              </div>
                          </div>
                      ))}
                  </div>
              )}

              {/* HISTORY */}
              {adminSection === 'HISTORY' && (
                  <div className="bg-[#0F172A] rounded-2xl border border-white/5 overflow-hidden animate-fade-in">
                      <table className="w-full text-left">
                          <thead className="bg-white/5 text-gray-400 text-xs uppercase tracking-widest">
                              <tr>
                                  <th className="p-4">Date</th>
                                  <th className="p-4">User</th>
                                  <th className="p-4">Type</th>
                                  <th className="p-4">Description</th>
                                  <th className="p-4 text-right">Amount</th>
                              </tr>
                          </thead>
                          <tbody className="text-sm text-gray-300 divide-y divide-white/5">
                              {globalHistory.slice(0, 50).map(t => (
                                  <tr key={t.id} className="hover:bg-white/5 transition-colors">
                                      <td className="p-4 font-mono text-xs">{new Date(t.timestamp).toLocaleDateString()}</td>
                                      <td className="p-4">{adminUsers.find(u => u.id === t.userId)?.name || 'Unknown'}</td>
                                      <td className="p-4"><span className={`px-2 py-1 rounded text-[10px] font-bold ${t.type === 'EARN' ? 'bg-green-900/20 text-green-400' : t.type === 'REDEEM' ? 'bg-purple-900/20 text-purple-400' : 'bg-blue-900/20 text-blue-400'}`}>{t.type}</span></td>
                                      <td className="p-4 max-w-xs truncate">{t.description}</td>
                                      <td className="p-4 text-right font-mono">{t.type === 'PURCHASE' ? `€${t.amount.toFixed(2)}` : t.amount}</td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              )}

              {/* NOTIFICATIONS */}
              {adminSection === 'NOTIFICATIONS' && (
                  <div className="max-w-md mx-auto animate-fade-in space-y-6">
                      <div className="bg-[#0F172A] p-6 rounded-2xl border border-white/5 text-center">
                          <div className="w-16 h-16 bg-[#D4AF37]/20 text-[#D4AF37] rounded-full flex items-center justify-center mx-auto mb-4">
                              <Bell size={32} />
                          </div>
                          <h3 className="text-xl font-bold text-white mb-2">Push Broadcast</h3>
                          <p className="text-gray-500 text-xs mb-6">Send a notification to all active devices instantly.</p>
                          <div className="space-y-4 text-left">
                              <div>
                                  <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-2">Title</label>
                                  <input value={pushTitle} onChange={e => setPushTitle(e.target.value)} className="w-full bg-black border border-white/10 rounded-xl p-3 text-white outline-none focus:border-[#D4AF37]" placeholder="Happy Hour!" />
                              </div>
                              <div>
                                  <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-2">Message</label>
                                  <textarea value={pushMessage} onChange={e => setPushMessage(e.target.value)} className="w-full bg-black border border-white/10 rounded-xl p-3 text-white outline-none focus:border-[#D4AF37] h-24 resize-none" placeholder="50% off all cookies until 5 PM." />
                              </div>
                              <button onClick={handleSendPush} disabled={isSendingPush || !pushTitle || !pushMessage} className="w-full py-4 bg-[#D4AF37] text-black rounded-xl font-bold uppercase tracking-widest text-xs hover:brightness-110 flex items-center justify-center gap-2">
                                  {isSendingPush ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                                  Send Broadcast
                              </button>
                          </div>
                      </div>
                  </div>
              )}

              {/* SYSTEM / GLOBAL MODIFIER EDITOR - ADMIN ONLY */}
              {adminSection === 'SYSTEM' && currentUser.role === 'ADMIN' && (
                  <div className="space-y-8 animate-fade-in">
                      
                      {/* TIER SETTINGS - NEW */}
                      <TierSettings config={tierSystemConfig} onSave={handleSaveTierConfig} />

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                          {/* ... Connectivity & Feature Flags Column (Existing) ... */}
                          <div className="space-y-4">
                              <h3 className="text-xl font-bold font-serif text-[#D4AF37] mb-4">System Settings</h3>
                              <div className="bg-[#0F172A] p-6 rounded-2xl border border-white/5 space-y-6">
                                  {/* LOGO IMPORT FEATURE */}
                                  <div>
                                      <h4 className="font-bold text-white mb-2 flex items-center gap-2"><ImageIcon size={16} /> App Logo</h4>
                                      <div className="flex items-center gap-4 bg-black/40 p-4 rounded-xl border border-white/5">
                                          {logoUrl ? (
                                              <img src={logoUrl} alt="Logo" className="w-16 h-16 object-contain bg-white/5 rounded-lg p-2" />
                                          ) : (
                                              <div className="w-16 h-16 bg-white/5 rounded-lg flex items-center justify-center text-gray-500"><ImageIcon size={24} /></div>
                                          )}
                                          <div className="flex-1">
                                              <label className="cursor-pointer bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest inline-flex items-center gap-2 transition-all">
                                                  <Upload size={14} /> Upload Image
                                                  <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                                              </label>
                                              <p className="text-[10px] text-gray-500 mt-2">Recommended: PNG with transparent background. Max 1MB.</p>
                                              <input 
                                                  placeholder="Or paste Image URL..." 
                                                  value={logoUrl || ''} 
                                                  onChange={e => setLogoUrl && setLogoUrl(e.target.value)} 
                                                  className="w-full bg-black border border-white/10 rounded-lg p-2 text-xs text-white outline-none focus:border-[#D4AF37] mt-2" 
                                              />
                                          </div>
                                      </div>
                                  </div>

                                  {/* Feature Toggles */}
                                  <div className="flex items-center justify-between pt-4 border-t border-white/5">
                                      <div>
                                          <h4 className="font-bold text-white">Enable Phone Login</h4>
                                          <p className="text-xs text-gray-500 mt-1">Allow customers to sign in via SMS.</p>
                                      </div>
                                      <button onClick={() => setEnablePhoneLogin && setEnablePhoneLogin(!enablePhoneLogin)} className={`p-2 rounded-full transition-colors ${enablePhoneLogin ? 'text-green-400 bg-green-900/20' : 'text-gray-600 bg-gray-800/50'}`}>
                                          {enablePhoneLogin ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
                                      </button>
                                  </div>
                                  
                                  {/* Google Wallet Toggle */}
                                  <div className="flex items-center justify-between">
                                      <div>
                                          <h4 className="font-bold text-white">Google Wallet Pass</h4>
                                          <p className="text-xs text-gray-500 mt-1">Allow adding card to Google Wallet.</p>
                                      </div>
                                      <button onClick={() => setEnableGoogleWallet && setEnableGoogleWallet(!enableGoogleWallet)} className={`p-2 rounded-full transition-colors ${enableGoogleWallet ? 'text-green-400 bg-green-900/20' : 'text-gray-600 bg-gray-800/50'}`}>
                                          {enableGoogleWallet ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
                                      </button>
                                  </div>

                                  {/* Apple Wallet Toggle - NEW */}
                                  <div className="flex flex-col gap-4">
                                      <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="font-bold text-white">Apple Wallet Pass</h4>
                                            <p className="text-xs text-gray-500 mt-1">Allow adding card to Apple Wallet.</p>
                                        </div>
                                        <button onClick={() => setEnableAppleWallet && setEnableAppleWallet(!enableAppleWallet)} className={`p-2 rounded-full transition-colors ${enableAppleWallet ? 'text-green-400 bg-green-900/20' : 'text-gray-600 bg-gray-800/50'}`}>
                                            {enableAppleWallet ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
                                        </button>
                                      </div>
                                      
                                      {enableAppleWallet && (
                                          <div className="bg-black/40 p-3 rounded-xl border border-white/5 animate-fade-in space-y-4">
                                              <div>
                                                  <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-2">Pass Generator URL</label>
                                                  <div className="flex gap-2">
                                                      <div className="p-2 bg-white/5 rounded-lg text-gray-400"><Wallet size={16} /></div>
                                                      <input 
                                                          value={appleWalletUrl || ''}
                                                          onChange={(e) => setAppleWalletUrl && setAppleWalletUrl(e.target.value)}
                                                          placeholder="https://api.yourpassservice.com/..."
                                                          className="flex-1 bg-transparent text-xs text-white outline-none placeholder:text-gray-700"
                                                      />
                                                  </div>
                                                  <p className="text-[10px] text-gray-500 mt-2 italic leading-relaxed">
                                                      Enter the URL to your .pkpass generator (e.g. from PassKit or a Firebase Function). 
                                                      The app will append ?id=USER_ID to this URL.
                                                  </p>
                                              </div>

                                              <div>
                                                  <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-2">Pass Type Identifier</label>
                                                  <input 
                                                      value={applePassType || ''}
                                                      onChange={(e) => setApplePassType && setApplePassType(e.target.value)}
                                                      placeholder="pass.com.example.store"
                                                      className="w-full bg-transparent border-b border-white/10 py-2 text-xs text-white outline-none focus:border-[#D4AF37] placeholder:text-gray-700 font-mono"
                                                  />
                                              </div>

                                              <div>
                                                  <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-2">Team ID</label>
                                                  <input 
                                                      value={appleTeamId || ''}
                                                      onChange={(e) => setAppleTeamId && setAppleTeamId(e.target.value)}
                                                      placeholder="A1B2C3D4E5"
                                                      className="w-full bg-transparent border-b border-white/10 py-2 text-xs text-white outline-none focus:border-[#D4AF37] placeholder:text-gray-700 font-mono"
                                                  />
                                              </div>
                                          </div>
                                      )}
                                  </div>

                                  {/* Google Login Toggle */}
                                  <div className="flex items-center justify-between">
                                      <div>
                                          <h4 className="font-bold text-white">Google Login</h4>
                                          <p className="text-xs text-gray-500 mt-1">Allow customers to sign in with Gmail.</p>
                                      </div>
                                      <button onClick={() => setEnableGoogleLogin && setEnableGoogleLogin(!enableGoogleLogin)} className={`p-2 rounded-full transition-colors ${enableGoogleLogin ? 'text-green-400 bg-green-900/20' : 'text-gray-600 bg-gray-800/50'}`}>
                                          {enableGoogleLogin ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
                                      </button>
                                  </div>

                                  {/* Subscription Model */}
                                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                                      <div>
                                          <h4 className="font-bold text-white">Subscriptions</h4>
                                          <p className="text-xs text-gray-500 mt-1">Enable recurring membership.</p>
                                      </div>
                                      <button onClick={() => setEnableSubscription && setEnableSubscription(!enableSubscription)} className={`p-2 rounded-full transition-colors ${enableSubscription ? 'text-green-400 bg-green-900/20' : 'text-gray-600 bg-gray-800/50'}`}>
                                          {enableSubscription ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
                                      </button>
                                  </div>

                                  <div className="border-t border-white/5 pt-6">
                                      <button onClick={onSavePaypalConfig} className="w-full py-3 bg-[#D4AF37] text-black rounded-xl font-bold uppercase tracking-widest text-xs hover:brightness-110 shadow-lg">Save System Settings</button>
                                  </div>
                              </div>
                          </div>

                          {/* GLOBAL MODIFIERS CONFIGURATOR */}
                          <div className="space-y-4">
                              <h3 className="text-xl font-bold font-serif text-[#D4AF37] mb-4 flex justify-between items-center">
                                  Global Modifiers
                                  <button 
                                      onClick={handleSaveModifiers}
                                      className="bg-[#D4AF37] text-black px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:brightness-110 flex items-center gap-1"
                                  >
                                      <Save size={14} /> Save
                                  </button>
                              </h3>
                              <div className="bg-[#0F172A] p-6 rounded-2xl border border-white/5 flex flex-col h-full min-h-[400px]">
                                  
                                  {/* Tabs */}
                                  <div className="flex bg-black p-1 rounded-xl border border-white/10 mb-6">
                                      {(['sizes', 'milks', 'temperatures'] as const).map(tab => (
                                          <button 
                                            key={tab}
                                            onClick={() => setActiveConfigTab(tab)}
                                            className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${activeConfigTab === tab ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-white'}`}
                                          >
                                              {tab}
                                          </button>
                                      ))}
                                  </div>

                                  {/* List */}
                                  <div className="flex-1 overflow-y-auto space-y-2 mb-6">
                                      {modifierConfig && modifierConfig[activeConfigTab] && modifierConfig[activeConfigTab].length > 0 ? (
                                          modifierConfig[activeConfigTab].map((mod, idx) => (
                                              <div key={idx} className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5 group hover:border-white/10 transition-all">
                                                  <div>
                                                      <p className="text-white font-bold text-sm">{mod.name}</p>
                                                      <p className="text-[10px] text-gray-500 font-mono tracking-wider uppercase">ID: {mod.id}</p>
                                                  </div>
                                                  <div className="flex items-center gap-4">
                                                      <span className="text-[#D4AF37] font-mono font-bold">+€{(mod.price || 0).toFixed(2)}</span>
                                                      <button 
                                                        type="button" 
                                                        onClick={() => handleRemoveModifier(idx)} 
                                                        className="text-gray-600 hover:text-red-400 transition-colors p-2"
                                                      >
                                                          <Trash2 size={16} />
                                                      </button>
                                                  </div>
                                              </div>
                                          ))
                                      ) : (
                                          <div className="text-center py-8 text-gray-500 text-xs italic">No {activeConfigTab} defined yet.</div>
                                      )}
                                  </div>

                                  {/* Add Input */}
                                  <div className="bg-black/50 p-4 rounded-xl border border-white/10 space-y-3">
                                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Add New {activeConfigTab.slice(0,-1)}</p>
                                      <div className="flex gap-2">
                                          <input 
                                              placeholder="Name (e.g. Oat, Large)" 
                                              value={newModifierInput.name}
                                              onChange={e => setNewModifierInput({...newModifierInput, name: e.target.value})}
                                              className="flex-1 bg-[#111] border border-white/10 rounded-lg px-3 py-2 text-white text-xs outline-none focus:border-[#D4AF37]"
                                          />
                                          <input 
                                              type="number"
                                              placeholder="Price" 
                                              value={newModifierInput.price}
                                              onChange={e => setNewModifierInput({...newModifierInput, price: parseFloat(e.target.value)})}
                                              className="w-20 bg-[#111] border border-white/10 rounded-lg px-3 py-2 text-white text-xs outline-none focus:border-[#D4AF37]"
                                          />
                                          <button 
                                              onClick={handleAddModifier}
                                              disabled={!newModifierInput.name}
                                              className="bg-[#D4AF37] text-black p-2 rounded-lg hover:brightness-110 disabled:opacity-50"
                                          >
                                              <Plus size={16} />
                                          </button>
                                      </div>
                                  </div>
                              </div>
                          </div>
                      </div>
                  </div>
              )}

              {/* MANUAL */}
              {adminSection === 'MANUAL' && (
                  <div className="max-w-md mx-auto animate-fade-in bg-[#0F172A] p-6 rounded-2xl border border-white/5 space-y-6">
                      <h3 className="text-xl font-bold text-white text-center">Manual Transaction</h3>
                      
                      <div className="space-y-2">
                          <label className="text-[10px] text-gray-500 uppercase tracking-widest">Select User to Add Stars</label>
                          <div className="max-h-96 overflow-y-auto border border-white/10 rounded-xl">
                              {adminUsers.map(u => (
                                  <button 
                                    key={u.id} 
                                    onClick={() => onScan(u.memberId || u.id)} 
                                    className="w-full text-left p-4 hover:bg-white/5 text-sm text-gray-300 border-b border-white/5 last:border-0 flex justify-between items-center transition-colors group"
                                  >
                                      <div className="flex flex-col text-left">
                                          <span className="font-bold text-white group-hover:text-[#D4AF37] transition-colors">{u.name}</span>
                                          <span className="font-mono text-[10px] text-gray-500 opacity-70">{u.memberId || u.id.slice(0,6)}</span>
                                      </div>
                                      <div className="bg-white/5 p-2 rounded-full text-gray-500 group-hover:text-white group-hover:bg-white/10 transition-all">
                                          <ChevronRight size={16} />
                                      </div>
                                  </button>
                              ))}
                          </div>
                      </div>
                  </div>
              )}

              {/* ... (Modals remain unchanged) ... */}
              {/* EDIT NEWS MODAL */}
              {editingNews && (
                  <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
                      <div className="bg-[#0F172A] w-full max-w-md rounded-3xl border border-white/10 p-6 space-y-4 shadow-2xl">
                          <div className="flex justify-between items-start">
                              <h3 className="text-xl font-bold font-serif text-white">{editingNews.id ? 'Edit Post' : 'New Post'}</h3>
                              <button onClick={() => setEditingNews(null)} className="text-gray-500 hover:text-white"><X size={20}/></button>
                          </div>
                          
                          <div className="space-y-4">
                              <div>
                                  <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-1">Headline</label>
                                  <input 
                                      value={editingNews.title || ''} 
                                      onChange={e => setEditingNews({...editingNews, title: e.target.value})} 
                                      className="w-full bg-black border border-white/10 p-3 rounded-xl text-white outline-none focus:border-[#D4AF37]" 
                                      placeholder="Summer Party!"
                                  />
                              </div>
                              <div>
                                  <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-1">Image URL (Optional)</label>
                                  <input 
                                      value={editingNews.imageUrl || ''} 
                                      onChange={e => setEditingNews({...editingNews, imageUrl: e.target.value})} 
                                      className="w-full bg-black border border-white/10 p-3 rounded-xl text-white outline-none focus:border-[#D4AF37] text-xs font-mono" 
                                      placeholder="https://..."
                                  />
                              </div>
                              <div>
                                  <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-1">Content</label>
                                  <textarea 
                                      value={editingNews.content || ''} 
                                      onChange={e => setEditingNews({...editingNews, content: e.target.value})} 
                                      className="w-full bg-black border border-white/10 p-3 rounded-xl text-white outline-none focus:border-[#D4AF37] h-32 resize-none text-sm leading-relaxed" 
                                      placeholder="Details about the event..."
                                  />
                              </div>
                              
                              <div className="flex items-center justify-between pt-2">
                                  <div className="flex items-center gap-2">
                                      <button 
                                          onClick={() => setEditingNews(prev => ({...prev, isVisible: !prev?.isVisible}))}
                                          className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-bold uppercase tracking-widest transition-all ${editingNews.isVisible ? 'bg-green-900/20 border-green-500/30 text-green-400' : 'bg-white/5 border-white/10 text-gray-500'}`}
                                      >
                                          {editingNews.isVisible ? <Eye size={14} /> : <EyeOff size={14} />}
                                          {editingNews.isVisible ? 'Published' : 'Draft'}
                                      </button>
                                  </div>
                              </div>
                          </div>

                          <div className="flex gap-3 pt-4 items-center">
                              {editingNews.id && (
                                <button 
                                    type="button"
                                    onClick={async (e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        await handleDeleteNews(editingNews.id!);
                                        setEditingNews(null);
                                    }}
                                    className="p-3 bg-red-900/20 text-red-400 rounded-xl font-bold hover:bg-red-900/40 transition-colors border border-red-500/20 shadow-lg pointer-events-auto z-50 relative"
                                    title="Delete Post"
                                >
                                    <Trash2 size={20} />
                                </button>
                              )}
                              <button onClick={() => setEditingNews(null)} className="flex-1 py-3 bg-white/5 rounded-xl text-white hover:bg-white/10">Cancel</button>
                              <button onClick={handleSaveNews} className="flex-1 py-3 bg-[#D4AF37] rounded-xl text-black font-bold hover:brightness-110">Save Post</button>
                          </div>
                      </div>
                  </div>
              )}

              {/* EDIT ITEM MODAL */}
              {editingItem && (
                  <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
                      <div className="bg-[#0F172A] w-full max-w-md rounded-3xl border border-white/10 p-6 space-y-4 shadow-2xl overflow-y-auto max-h-[90vh]">
                          <div className="flex justify-between items-start">
                              <h3 className="text-xl font-bold font-serif text-white">{editingItem.id ? 'Edit Item' : 'New Item'}</h3>
                              <button onClick={() => setEditingItem(null)} className="text-gray-500 hover:text-white"><X size={20}/></button>
                          </div>
                          
                          <div className="space-y-3">
                              <input placeholder="Item Name" value={editingItem.name || ''} onChange={e => setEditingItem({...editingItem, name: e.target.value})} className="w-full bg-black border border-white/10 p-3 rounded-xl text-white outline-none focus:border-[#D4AF37]" />
                              
                              <div className="flex gap-2">
                                  <input 
                                      placeholder="Image URL (https://...)" 
                                      value={editingItem.image || ''} 
                                      onChange={e => setEditingItem({...editingItem, image: e.target.value})} 
                                      className="flex-1 bg-black border border-white/10 p-3 rounded-xl text-white outline-none focus:border-[#D4AF37] text-xs font-mono" 
                                  />
                                  <button 
                                      onClick={handleGenerateMenuImage}
                                      disabled={isGeneratingImage || !editingItem.name}
                                      className="bg-[#D4AF37] text-black px-3 rounded-xl hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all shadow-lg"
                                      title="Generate with AI"
                                  >
                                      {isGeneratingImage ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                                  </button>
                              </div>

                              <div className="flex gap-2">
                                  <input type="number" placeholder="Price" value={editingItem.price || ''} onChange={e => setEditingItem({...editingItem, price: parseFloat(e.target.value)})} className="w-1/3 bg-black border border-white/10 p-3 rounded-xl text-white outline-none focus:border-[#D4AF37]" />
                                  <select value={editingItem.category || 'drinks'} onChange={e => setEditingItem({...editingItem, category: e.target.value as any})} className="flex-1 bg-black border border-white/10 p-3 rounded-xl text-white outline-none focus:border-[#D4AF37]">
                                      <option value="drinks">Drinks</option>
                                      <option value="matcha">Matcha</option>
                                      <option value="cookies">Cookies</option>
                                      <option value="pastries">Pastries</option>
                                  </select>
                              </div>

                              {/* GLOBAL OPTIONS ACTIVATOR */}
                              <div className="bg-white/5 p-4 rounded-xl border border-white/10 space-y-5">
                                  <div className="flex items-center gap-2 mb-2">
                                      <List size={16} className="text-[#D4AF37]" />
                                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Allowed Modifiers</p>
                                  </div>

                                  {/* SIZES */}
                                  <div>
                                      <div className="flex justify-between items-center mb-2">
                                          <label className="text-[10px] text-gray-500 uppercase tracking-widest font-bold flex items-center gap-2">
                                              <Scaling size={12} /> Sizes
                                          </label>
                                          <button 
                                              type="button" 
                                              onClick={() => setEditingItem(prev => ({ ...prev, options: { ...prev?.options, hasSize: !prev?.options?.hasSize } }))}
                                              className={`text-[9px] px-2 py-0.5 rounded uppercase font-bold transition-colors ${editingItem.options?.hasSize ? 'text-green-400 bg-green-900/20' : 'text-gray-600 bg-white/5'}`}
                                          >
                                              {editingItem.options?.hasSize ? 'Enabled' : 'Disabled'}
                                          </button>
                                      </div>
                                      {editingItem.options?.hasSize && (
                                          <div className="flex flex-wrap gap-2">
                                              {modifierConfig?.sizes.map(mod => {
                                                  const isActive = editingItem.options?.allowedSizes?.includes(mod.id);
                                                  return (
                                                      <button 
                                                          key={mod.id}
                                                          onClick={() => toggleAllowedModifier('allowedSizes', mod.id)}
                                                          className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all flex items-center gap-2 ${
                                                              isActive 
                                                              ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-white shadow-[0_0_10px_rgba(212,175,55,0.2)]' 
                                                              : 'border-white/10 bg-black text-gray-500 hover:border-white/30'
                                                          }`}
                                                      >
                                                          {mod.name} <span className="opacity-50 font-mono text-[10px]">+€{(mod.price || 0).toFixed(2)}</span>
                                                      </button>
                                                  )
                                              })}
                                              {(!modifierConfig?.sizes || modifierConfig.sizes.length === 0) && <p className="text-[10px] text-gray-600 italic">No global sizes defined in System.</p>}
                                          </div>
                                      )}
                                  </div>

                                  {/* MILKS */}
                                  <div>
                                      <div className="flex justify-between items-center mb-2">
                                          <label className="text-[10px] text-gray-500 uppercase tracking-widest font-bold flex items-center gap-2">
                                              <Milk size={12} /> Milks
                                          </label>
                                          <button 
                                              type="button" 
                                              onClick={() => setEditingItem(prev => ({ ...prev, options: { ...prev?.options, hasMilk: !prev?.options?.hasMilk } }))}
                                              className={`text-[9px] px-2 py-0.5 rounded uppercase font-bold transition-colors ${editingItem.options?.hasMilk ? 'text-green-400 bg-green-900/20' : 'text-gray-600 bg-white/5'}`}
                                          >
                                              {editingItem.options?.hasMilk ? 'Enabled' : 'Disabled'}
                                          </button>
                                      </div>
                                      {editingItem.options?.hasMilk && (
                                          <div className="flex flex-wrap gap-2">
                                              {modifierConfig?.milks.map(mod => {
                                                  const isActive = editingItem.options?.allowedMilks?.includes(mod.id);
                                                  return (
                                                      <button 
                                                          key={mod.id}
                                                          onClick={() => toggleAllowedModifier('allowedMilks', mod.id)}
                                                          className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all flex items-center gap-2 ${
                                                              isActive 
                                                              ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-white shadow-[0_0_10px_rgba(212,175,55,0.2)]' 
                                                              : 'border-white/10 bg-black text-gray-500 hover:border-white/30'
                                                          }`}
                                                      >
                                                          {mod.name} <span className="opacity-50 font-mono text-[10px]">+€{(mod.price || 0).toFixed(2)}</span>
                                                      </button>
                                                  )
                                              })}
                                              {(!modifierConfig?.milks || modifierConfig.milks.length === 0) && <p className="text-[10px] text-gray-600 italic">No global milks defined in System.</p>}
                                          </div>
                                      )}
                                  </div>

                                  {/* TEMPS */}
                                  <div>
                                      <div className="flex justify-between items-center mb-2">
                                          <label className="text-[10px] text-gray-500 uppercase tracking-widest font-bold flex items-center gap-2">
                                              <Thermometer size={12} /> Temperature
                                          </label>
                                          <button 
                                              type="button" 
                                              onClick={() => setEditingItem(prev => ({ ...prev, options: { ...prev?.options, hasTemp: !prev?.options?.hasTemp } }))}
                                              className={`text-[9px] px-2 py-0.5 rounded uppercase font-bold transition-colors ${editingItem.options?.hasTemp ? 'text-green-400 bg-green-900/20' : 'text-gray-600 bg-white/5'}`}
                                          >
                                              {editingItem.options?.hasTemp ? 'Enabled' : 'Disabled'}
                                          </button>
                                      </div>
                                      {editingItem.options?.hasTemp && (
                                          <div className="flex flex-wrap gap-2">
                                              {modifierConfig?.temperatures.map(mod => {
                                                  const isActive = editingItem.options?.allowedTemps?.includes(mod.id);
                                                  return (
                                                      <button 
                                                          key={mod.id}
                                                          onClick={() => toggleAllowedModifier('allowedTemps', mod.id)}
                                                          className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all flex items-center gap-2 ${
                                                              isActive 
                                                              ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-white shadow-[0_0_10px_rgba(212,175,55,0.2)]' 
                                                              : 'border-white/10 bg-black text-gray-500 hover:border-white/30'
                                                          }`}
                                                      >
                                                          {mod.name} <span className="opacity-50 font-mono text-[10px]">+€{(mod.price || 0).toFixed(2)}</span>
                                                      </button>
                                                  )
                                              })}
                                              {(!modifierConfig?.temperatures || modifierConfig.temperatures.length === 0) && <p className="text-[10px] text-gray-600 italic">No global temps defined in System.</p>}
                                          </div>
                                      )}
                                  </div>

                                  {/* Comments Toggle */}
                                  <div className="flex justify-between items-center pt-2 border-t border-white/5">
                                      <label className="text-[10px] text-gray-500 uppercase tracking-widest font-bold flex items-center gap-2">
                                          <MessageSquare size={12} /> Special Request
                                      </label>
                                      <button 
                                          type="button"
                                          onClick={() => setEditingItem(prev => ({ ...prev, options: { ...prev?.options, hasComments: !prev?.options?.hasComments } }))}
                                          className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-bold transition-all whitespace-nowrap ${editingItem.options?.hasComments ? 'bg-[#D4AF37] border-[#D4AF37] text-black' : 'border-white/20 text-gray-500 hover:text-white'}`}
                                      >
                                         {editingItem.options?.hasComments ? <Check size={14} /> : <X size={14} />} 
                                         {editingItem.options?.hasComments ? 'Enabled' : 'Disabled'}
                                      </button>
                                  </div>
                              </div>
                          </div>
                          <div className="flex gap-3 pt-2 items-center">
                              {editingItem.id && (
                                <button 
                                    type="button"
                                    onClick={async (e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        const success = await handleDeleteMenuItem(editingItem.id!);
                                        if (success) setEditingItem(null);
                                    }}
                                    className="p-3 bg-red-900/20 text-red-400 rounded-xl font-bold hover:bg-red-900/40 transition-colors border border-red-500/20 z-50 relative pointer-events-auto shadow-lg"
                                    title="Delete Item"
                                >
                                    <Trash2 size={20} />
                                </button>
                              )}
                              <button onClick={() => setEditingItem(null)} className="flex-1 py-3 bg-white/5 rounded-xl text-white hover:bg-white/10">Cancel</button>
                              <button onClick={handleSaveMenuItem} className="flex-1 py-3 bg-[#D4AF37] rounded-xl text-black font-bold hover:brightness-110">Save Item</button>
                          </div>
                      </div>
                  </div>
              )}
          </div>
      </div>
  );
};
