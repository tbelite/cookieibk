

export type MembershipTier = 'SILVER' | 'GOLD' | 'PLATINUM';
export type UserRole = 'CUSTOMER' | 'EMPLOYEE' | 'ADMIN';

export interface User {
  id: string;
  memberId?: string; // 6-digit numeric ID for QR codes
  name: string;
  email?: string;
  phone?: string;    // Added for My Data
  birthday?: string; // Added for My Data
  stars: number;
  lifetimeStars: number;
  tier: MembershipTier;
  joinedDate: string;
  isAdmin?: boolean;
  isRegistered?: boolean;
  role?: UserRole;
}

export interface TierThresholds {
  gold: number;
  platinum: number;
}

export interface Reward {
  id: string;
  title: string;
  description: string;
  cost: number;
  image: string;
  expirationDate?: string;
}

export interface Recommendation {
  id: string;
  name: string;
  description: string;
  image: string;
  type: string; // e.g., "Morning Vibe"
  cookiePairing: string; // The text for "+ CookieName"
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  image: string;
  // 'food' is kept for backward compatibility with existing database items
  category: 'drinks' | 'matcha' | 'cookies' | 'pastries' | 'food';
  options?: {
    hasSize?: boolean;
    hasMilk?: boolean;
    hasTemp?: boolean;
    hasComments?: boolean;
    allowedSizes?: string[];
    allowedMilks?: string[];
    allowedTemps?: string[];
  };
}

export type OrderStatus = 'PENDING' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';

export interface Transaction {
  id: string;
  userId: string;         // The customer who received/spent
  staffId?: string;       // The staff member who processed it (optional)
  type: 'EARN' | 'REDEEM' | 'PURCHASE';
  amount: number;         // For Purchase, this is $, for Earn/Redeem this is Stars
  date: string;
  timestamp: number;      // For sorting
  description: string;
  items?: string[];
  // New fields for KDS and Ordering
  status?: OrderStatus;
  pickupTime?: string;
  completedTimestamp?: number;
}

export interface CartItem {
    id: string;
    cartId?: string;
    name: string;
    price: number;
    basePrice?: number;
    count: number;
    category?: string; // Added to help with Happy Hour logic
    selectedOptions?: {
        size?: string;
        milk?: string;
        temp?: string;
    };
}

export interface AutoRule {
    id: string;
    type: 'REGISTRATION' | 'REVIEW' | 'REFERRAL' | 'PROMOTION';
    name: string;
    value: number;
    enabled: boolean;
    targetCategory?: string;
}

export enum AppView {
  HOME = 'HOME',
  ORDER = 'ORDER',
  CARD = 'CARD',
  REWARDS = 'REWARDS',
  PROFILE = 'PROFILE',
  MY_DATA = 'MY_DATA',  // Replaces Profile/Setup for guests
  HISTORY = 'HISTORY',  // Purchase History View
  SETTINGS = 'SETTINGS', // Account Settings View
  LOGIN = 'LOGIN',      // Login/Register Screen
  ADMIN = 'ADMIN',      // System/Dev Settings
  BUSINESS = 'BUSINESS', // Store Owner Settings
  EMPLOYEE = 'EMPLOYEE',  // Staff Scanning
  KDS = 'KDS',          // Kitchen Display System
  ORDER_SUCCESS = 'ORDER_SUCCESS'
}

// --- NEW GLOBAL SETTINGS TYPES ---

export interface GlobalModifier {
    id: string;
    name: string;
    price: number;
}

export interface ModifierConfig {
    sizes: GlobalModifier[];
    milks: GlobalModifier[];
    temperatures: GlobalModifier[];
}

export interface DiscountCode {
    id: string;
    code: string;
    type: 'PERCENTAGE' | 'FIXED';
    value: number;
    active: boolean;
    currentUsage: number;
    validFrom: string;
    validUntil: string;
}

export interface NewsItem {
    id: string;
    title: string;
    content: string;
    imageUrl?: string;
    publishedAt: string;
    isVisible: boolean;
}

export interface TierBenefit {
    threshold: number;
    benefits: string[];
    color: string;
}

export interface TierSystemConfig {
    SILVER: TierBenefit;
    GOLD: TierBenefit;
    PLATINUM: TierBenefit;
}
