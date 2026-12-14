'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { getAuthToken } from '../../lib/auth';
import { useScrollLock } from '../../lib/scrollLock';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { useCart, CartItem } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatTitleCase } from '../../data/products';
import {
  ShoppingCart,
  Search,
  Trash2,
  Plus,
  Minus,
  Sparkles,
  Calendar,
  PhoneCall,
  ExternalLink,
  Clock,
  User,
  Tag,
  Heart,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Check,
  Lock,
  Package,
  X,
  FileText,
  CreditCard,
  Building,
  CheckCircle2,
  Sparkle,
  MapPin,
  Edit3,
  QrCode,
  ShieldCheck,
  Shield,
  Banknote,
  Percent,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Copy,
  Layers,
  RefreshCw,
} from 'lucide-react';

interface RecommendedProduct {
  id: string;
  name: string;
  price: number;
  priceFormatted: string;
  image: string;
  category: string;
  tag: string;
}

const RECOMMENDED_PRODUCTS: RecommendedProduct[] = [
  {
    id: 'tiger_eye',
    name: 'Tiger Eye Bracelet',
    price: 1299,
    priceFormatted: '₹ 1,299',
    image: '/products/prod-tiger-eye-macro.jpg',
    category: 'wealth',
    tag: 'Courage & Wealth',
  },
  {
    id: 'black_tourmaline',
    name: 'Black Tourmaline Bracelet',
    price: 1499,
    priceFormatted: '₹ 1,499',
    image: '/products/prod-black-tourmaline.png',
    category: 'protection',
    tag: 'Aura Protection',
  },
  {
    id: 'golden_pyrite',
    name: 'Golden Pyrite Bracelet',
    price: 1599,
    priceFormatted: '₹ 1,599',
    image: '/products/prod-pyrite.png',
    category: 'wealth',
    tag: 'Money Magnet',
  },
  {
    id: 'rose_quartz',
    name: 'Rose Quartz Crystal Bracelet',
    price: 1199,
    priceFormatted: '₹ 1,199',
    image: '/products/prod-rose-quartz.png',
    category: 'love',
    tag: 'Love & Peace',
  },
  {
    id: 'green_aventurine',
    name: 'Green Aventurine Bracelet',
    price: 1299,
    priceFormatted: '₹ 1,299',
    image: '/products/prod-aventurine.png',
    category: 'wealth',
    tag: 'Fortune & Luck',
  },
  {
    id: 'carnelian',
    name: 'Carnelian Fire Bracelet',
    price: 1349,
    priceFormatted: '₹ 1,349',
    image: '/products/prod-carnelian.png',
    category: 'wealth',
    tag: 'Vitality & Courage',
  },
];

const DEFAULT_SAMPLE_ITEMS: CartItem[] = [
  {
    id: 'astrological-consultation',
    name: 'Astrological Consultation',
    price: 999,
    priceFormatted: '₹ 999',
    image: '/services/consultation.jpg',
    category: 'services',
    quantity: 1,
    tag: '60 mins • Expert Astrologers',
  },
  {
    id: 'marriage-match-making',
    name: 'Marriage Match Making',
    price: 1499,
    priceFormatted: '₹ 1,499',
    image: '/services/marriage.jpg',
    category: 'services',
    quantity: 1,
    tag: '45 mins • Expert Astrologers',
  },
  {
    id: 'rose-quartz-crystal',
    name: 'Rose Quartz Crystal',
    price: 999,
    priceFormatted: '₹ 999',
    image: '/products/prod-rose-quartz.png',
    category: 'products',
    quantity: 1,
    tag: 'Product • Wellness Products',
  },
];

export interface SavedAddress {
  id: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  label: 'Home' | 'Work' | 'Other';
  isDefault?: boolean;
}

const DEFAULT_RECOMMENDED_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-rec-1',
    fullName: 'Rahul Sharma',
    phone: '+91 98765 43210',
    address: 'B-14, Shivalik Enclave, Lanka',
    city: 'Varanasi',
    state: 'Uttar Pradesh',
    pincode: '221005',
    label: 'Home',
    isDefault: true,
  },
  {
    id: 'addr-rec-2',
    fullName: 'Rahul Sharma',
    phone: '+91 98765 43210',
    address: 'Office 302, Vedic Heritage Tower, Sigra',
    city: 'Varanasi',
    state: 'Uttar Pradesh',
    pincode: '221010',
    label: 'Work',
    isDefault: false,
  },
];

function formatOrderReference(rawId?: string | null): string {
  if (!rawId) return '#ORD-PENDING';
  const clean = String(rawId).trim();
  if (clean.startsWith('#ORD-')) return clean;
  if (clean.startsWith('ORD-')) return `#${clean}`;
  if (clean.startsWith('AVD-ORD-')) return `#${clean}`;
  if (clean.startsWith('#')) {
    const withoutHash = clean.slice(1);
    if (withoutHash.startsWith('ORD-')) return clean;
    const short = withoutHash.length >= 8 ? withoutHash.slice(0, 8).toUpperCase() : withoutHash.toUpperCase();
    return `#ORD-${short}`;
  }
  const short = clean.length >= 8 ? clean.slice(0, 8).toUpperCase() : clean.toUpperCase();
  return `#ORD-${short}`;
}

function formatFullAddress(addr?: SavedAddress | null): string {
  if (!addr) return 'Devra chek, Narayangarh, Madhya Pradesh, India - 458553';
  const parts: string[] = [];
  const rawAddr = (addr.address || '').trim().replace(/,\s*$/, '');
  if (rawAddr) parts.push(rawAddr);

  const city = (addr.city || '').trim();
  if (city && !rawAddr.toLowerCase().includes(city.toLowerCase())) {
    parts.push(city);
  }

  const state = (addr.state || '').trim();
  if (state && !rawAddr.toLowerCase().includes(state.toLowerCase())) {
    parts.push(state);
  }

  if (!rawAddr.toLowerCase().includes('india') && !parts.some(p => p.toLowerCase().includes('india'))) {
    parts.push('India');
  }

  let result = parts.join(', ');
  if (addr.pincode && !result.includes(addr.pincode)) {
    result += ` - ${addr.pincode}`;
  }
  return result;
}

export default function CartPage() {
  const router = useRouter();
  const { t, language } = useLanguage();
  const { items, totalCount, subtotal, updateQuantity, removeItem, clearCart, addItem } = useCart();

  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [isPaymentConfirmModalOpen, setIsPaymentConfirmModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrderNumber, setCompletedOrderNumber] = useState<string>('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [copiedOrderNumber, setCopiedOrderNumber] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [lastOrderSummary, setLastOrderSummary] = useState<{
    orderNumber: string;
    itemsCount: number;
    totalAmount: number;
    paymentMethod: string;
  } | null>(null);

  const handleCopyOrderNumber = (e: React.MouseEvent) => {
    e.stopPropagation();
    const textToCopy = formatOrderReference(completedOrderNumber);
    if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(textToCopy);
      setCopiedOrderNumber(true);
      setTimeout(() => setCopiedOrderNumber(false), 2000);
    }
  };

  // Allow direct preview or deep-linking to step 3 / order confirmation via ?step=3 / ?placed=true
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('step') === '3' || sp.get('placed') === 'true' || sp.get('success') === 'true') {
        const ref = sp.get('order') || sp.get('ref') || 'AVD-ORD-78692';
        setCompletedOrderNumber(ref);
        setLastOrderSummary({
          orderNumber: ref,
          itemsCount: 2,
          totalAmount: 1850,
          paymentMethod: 'upi',
        });
        setCurrentStep(3);
      }
    }
  }, []);

  // Automatically reset step to 1 ONLY if user actually adds new items while on confirmation view without an active completed order
  useEffect(() => {
    if (items.length > 0 && currentStep === 3 && !completedOrderNumber) {
      setCurrentStep(1);
    }
  }, [items.length, currentStep, completedOrderNumber]);

  // Clean up completion state on unmount so next visit always starts fresh at step 1
  useEffect(() => {
    return () => {
      setCurrentStep(1);
      setCompletedOrderNumber('');
    };
  }, []);

  // Handle pageshow / BFCache restore
  useEffect(() => {
    const handlePageShow = () => {
      if (items.length > 0) {
        setCurrentStep(1);
        setCompletedOrderNumber('');
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [items.length]);

  // Floating order confirmation notification state
  const [orderNotification, setOrderNotification] = useState<{
    show: boolean;
    orderNumber: string;
    itemsCount: number;
    amount: number;
  } | null>(null);

  // Auto-dismiss floating toast after 8 seconds
  useEffect(() => {
    if (!orderNotification?.show) return;
    const timer = setTimeout(() => {
      setOrderNotification(null);
    }, 8000);
    return () => clearTimeout(timer);
  }, [orderNotification]);

  // Recommended products carousel state (show 3 at a time)
  const [recStartIndex, setRecStartIndex] = useState(0);
  const visibleRecCount = 3;

  const handlePrevRec = () => {
    setRecStartIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextRec = () => {
    setRecStartIndex((prev) => Math.min(RECOMMENDED_PRODUCTS.length - visibleRecCount, prev + 1));
  };

  // Saved addresses for address recommendation
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(DEFAULT_RECOMMENDED_ADDRESSES);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('addr-rec-1');
  const [checkoutStep, setCheckoutStep] = useState<'address' | 'payment'>('address');
  const [isChangingAddress, setIsChangingAddress] = useState(false);
  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

  // New Address form
  const [newAddressForm, setNewAddressForm] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    label: 'Home' as 'Home' | 'Work' | 'Other',
  });

  // Selected payment sub-details
  const [upiId, setUpiId] = useState('');
  const [upiVerified, setUpiVerified] = useState(false);
  const [selectedUpiApp, setSelectedUpiApp] = useState<'gpay' | 'phonepe' | 'paytm' | 'bhim' | 'qr'>('gpay');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [cardDetails, setCardDetails] = useState({
    number: '',
    name: '',
    expiry: '',
    cvv: '',
  });
  const [isCouponOpen, setIsCouponOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(true);

  // Expand/collapse states for price breakdown
  const [isItemPriceOpen, setIsItemPriceOpen] = useState(true);
  const orderSummaryRef = useRef<HTMLDivElement>(null);
  const [isOrderSummaryInView, setIsOrderSummaryInView] = useState(true);

  useEffect(() => {
    const el = orderSummaryRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsOrderSummaryInView(entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [currentStep, items.length]);
  const [isDiscountOpen, setIsDiscountOpen] = useState(true);

  // Load saved addresses from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('astro_saved_addresses');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSavedAddresses(parsed);
            setSelectedAddressId(parsed[0].id);
            return;
          }
        }
        const userStored = localStorage.getItem('astro_user');
        if (userStored) {
          const userData = JSON.parse(userStored);
          if (userData?.name) {
            const userAddr: SavedAddress[] = [
              {
                id: 'addr-user-default',
                fullName: userData.name,
                phone: userData.phone || '+91 98765 43210',
                address: 'B-14, Shivalik Enclave, Lanka',
                city: 'Varanasi',
                state: 'Uttar Pradesh',
                pincode: '221005',
                label: 'Home',
                isDefault: true,
              },
            ];
            setSavedAddresses(userAddr);
            setSelectedAddressId(userAddr[0].id);
            localStorage.setItem('astro_saved_addresses', JSON.stringify(userAddr));
            return;
          }
        }
        localStorage.setItem('astro_saved_addresses', JSON.stringify(DEFAULT_RECOMMENDED_ADDRESSES));
      } catch (err) {
        console.error(err);
      }
    }
  }, []);

  const activeAddress = savedAddresses.find((a) => a.id === selectedAddressId) || savedAddresses[0] || DEFAULT_RECOMMENDED_ADDRESSES[0];

  const handleStartEditAddress = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setNewAddressForm({
      fullName: addr.fullName,
      phone: addr.phone,
      address: addr.address,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      label: addr.label,
    });
    setIsAddingNewAddress(true);
    setCheckoutStep('address');
  };

  const handleDeleteAddress = (idToDelete: string) => {
    const updated = savedAddresses.filter((a) => a.id !== idToDelete);
    setSavedAddresses(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('astro_saved_addresses', JSON.stringify(updated));
    }
    if (selectedAddressId === idToDelete && updated.length > 0) {
      setSelectedAddressId(updated[0].id);
    }
  };

  const handleSaveNewAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddressForm.fullName || !newAddressForm.phone || !newAddressForm.address || !newAddressForm.pincode) {
      return;
    }
    if (editingAddressId) {
      const updated = savedAddresses.map((a) =>
        a.id === editingAddressId
          ? {
              ...a,
              ...newAddressForm,
            }
          : a
      );
      setSavedAddresses(updated);
      setSelectedAddressId(editingAddressId);
      if (typeof window !== 'undefined') {
        localStorage.setItem('astro_saved_addresses', JSON.stringify(updated));
      }
      setEditingAddressId(null);
    } else {
      const newId = `addr-${Date.now()}`;
      const newEntry: SavedAddress = {
        id: newId,
        ...newAddressForm,
      };
      const updated = [newEntry, ...savedAddresses];
      setSavedAddresses(updated);
      setSelectedAddressId(newId);
      if (typeof window !== 'undefined') {
        localStorage.setItem('astro_saved_addresses', JSON.stringify(updated));
      }
    }
    setIsAddingNewAddress(false);
    setIsChangingAddress(false);
    setCheckoutStep('payment');
    setNewAddressForm({
      fullName: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      label: 'Home',
    });
  };

  // Shipping form state for checkout step
  const [shippingForm, setShippingForm] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    sankalpName: '',
    sankalpGotra: '',
    paymentMethod: 'upi',
  });

  // Tracks which payment method details accordion is open/expanded
  const [expandedPayment, setExpandedPayment] = useState<string>('upi');

  // Reference to payment methods container for click-outside detection
  const paymentMethodsRef = useRef<HTMLDivElement>(null);
  const checkoutLeftColRef = useRef<HTMLDivElement>(null);

  // Close open payment method section accordion if user clicks on empty space outside the payment options
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (!expandedPayment) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Do not close if clicking inside payment method options or buttons
      if (paymentMethodsRef.current && paymentMethodsRef.current.contains(target)) {
        return;
      }

      // Do not close if clicking submit button or terms checkbox
      if (
        target.closest('button[type="submit"]') ||
        target.closest('#termsCheck') ||
        target.closest('label[for="termsCheck"]')
      ) {
        return;
      }

      // Close the open payment method accordion back to unexpanded stage
      setExpandedPayment('');
    };

    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [expandedPayment]);

  // Listen to logout & auth changes to immediately wipe all checkout details, modals, and shopping state
  useEffect(() => {
    const handleAuthChange = (e: any) => {
      const user =
        e?.detail?.user ||
        (typeof window !== 'undefined' && localStorage.getItem('astro_user')
          ? JSON.parse(localStorage.getItem('astro_user') || '{}')
          : null);

      if (!user || !user.id) {
        setIsCheckoutModalOpen(false);
        setCurrentStep(1);
        setCompletedOrderNumber('');
        setAppliedCoupon(null);
        setCouponInput('');
        setCouponError(null);
        setShippingForm({
          fullName: '',
          phone: '',
          address: '',
          city: '',
          state: '',
          pincode: '',
          sankalpName: '',
          sankalpGotra: '',
          paymentMethod: 'upi',
        });
        clearCart();
        if (typeof window !== 'undefined' && (window.location.pathname === '/cart' || window.location.pathname.startsWith('/cart'))) {
          router.replace('/');
        }
      }
    };

    window.addEventListener('astro-auth-change', handleAuthChange);
    return () => window.removeEventListener('astro-auth-change', handleAuthChange);
  }, [clearCart, router]);

  // Prevent background scrolling and scroll chaining when checkout & payment modal is open
  useScrollLock(isCheckoutModalOpen);

  // Wishlist toggle
  const toggleWishlist = (id: string) => {
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Helper to get formatted currency string
  const formatRupee = (val: number) => {
    return `₹ ${val.toLocaleString('en-IN')}`;
  };

  // Promo / Voucher state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Mantra Siddhi (Vedic Energization) optional add-on (live-synced from backend per-product, default ₹251)
  const [liveSiddhiPrices, setLiveSiddhiPrices] = useState<Record<string, number>>({});

  useEffect(() => {
    if (items.length === 0) return;
    let active = true;
    const apiBase = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');
    fetch(`${apiBase}/api/products?limit=100`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const list = Array.isArray(data.data)
          ? data.data
          : Array.isArray(data.products)
          ? data.products
          : Array.isArray(data)
          ? data
          : [];
        const priceMap: Record<string, number> = {};
        for (const p of list) {
          if (typeof p?.mantraSiddhiPrice === 'number' && p.mantraSiddhiPrice >= 0) {
            if (p.id) priceMap[p.id] = p.mantraSiddhiPrice;
            if (p.slug) priceMap[p.slug] = p.mantraSiddhiPrice;
          }
        }
        setLiveSiddhiPrices(priceMap);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [items.length]);

  const resolveItemSiddhiPrice = (it: CartItem): number => {
    if (typeof liveSiddhiPrices[it.id] === 'number') return liveSiddhiPrices[it.id];
    const matchedKey = Object.keys(liveSiddhiPrices).find((pid) => it.id.startsWith(`${pid}-`));
    if (matchedKey) return liveSiddhiPrices[matchedKey];
    if (typeof it.mantraSiddhiPrice === 'number' && it.mantraSiddhiPrice >= 0) {
      return it.mantraSiddhiPrice;
    }
    return 251;
  };

  const MANTRA_SIDDHI_FEE =
    items.length > 0 ? Math.max(...items.map(resolveItemSiddhiPrice)) : 251;
  const [mantraSiddhi, setMantraSiddhi] = useState<boolean>(false);

  const handleApplyCoupon = (codeToApply?: string) => {
    const code = (codeToApply || couponInput).trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a voucher code');
      return;
    }
    if (code === 'VEDIC10' || code === 'EMOX10' || code === 'SAVE10') {
      const discount = Math.round(subtotal * 0.1);
      setAppliedCoupon({ code, discount });
      setCouponInput('');
      setCouponError(null);
    } else {
      setCouponError('Invalid code. Try VEDIC10 for 10% OFF');
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
  };

  // Calculate totals using exact product selling prices (no inflated MRP or MRP discount)
  const discountAmount = appliedCoupon ? appliedCoupon.discount : 0;
  const energizationFee = mantraSiddhi && items.length > 0 ? MANTRA_SIDDHI_FEE : 0;
  const orderTotal = Math.max(0, subtotal - discountAmount + energizationFee);
  const totalItemPrice = subtotal;

  // Metadata helper for item cards
  const getItemDetails = (item: CartItem) => {
    if (item.id === 'astrological-consultation' || item.name.toLowerCase().includes('consultation')) {
      return {
        desc: 'Personalized guidance from experienced astrologers for your life, career, health, and relationships.',
        badge1: '60 mins',
        badge1Icon: 'clock',
        badge2: 'Expert Astrologers',
        badge2Icon: 'user',
      };
    }
    if (item.id === 'marriage-match-making' || item.name.toLowerCase().includes('marriage')) {
      return {
        desc: 'Ensure a harmonious married life with accurate kundali matching and compatibility analysis.',
        badge1: '45 mins',
        badge1Icon: 'clock',
        badge2: 'Expert Astrologers',
        badge2Icon: 'user',
      };
    }
    if (item.id === 'rose-quartz-crystal' || item.name.toLowerCase().includes('quartz')) {
      return {
        desc: 'Enhance love, harmony and emotional well-being.',
        badge1: 'Product',
        badge1Icon: 'tag',
        badge2: 'Wellness Products',
        badge2Icon: 'user',
      };
    }
    return {
      desc: item.tag || 'Authentic Vedic consecrated spiritual item handcrafted with sacred mantras.',
      badge1: item.category === 'services' ? 'Session' : 'Product',
      badge1Icon: item.category === 'services' ? 'clock' : 'tag',
      badge2: 'AstroVD Certified',
      badge2Icon: 'user',
    };
  };

  // Handle adding recommended product
  const handleAddRecommended = (prod: RecommendedProduct) => {
    addItem({
      id: prod.id,
      name: prod.name,
      price: prod.price,
      priceFormatted: prod.priceFormatted,
      image: prod.image,
      category: prod.category,
      quantity: 1,
      tag: prod.tag,
    });
  };

  // Reset sample items if user cleared and wants to see screenshot view again
  const handleRestoreSampleItems = () => {
    clearCart();
    DEFAULT_SAMPLE_ITEMS.forEach((item) => addItem(item, item.quantity));
  };

  // Handle checkout form submit with mandatory login verification
  const handleProceedToPayment = () => {
    if (items.length === 0) return;
    const token = getAuthToken();
    if (!token) {
      router.push('/login?redirect=/cart');
      return;
    }
    setCheckoutError(null);
    setIdempotencyKey(`demo-ord-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`);
    setCurrentStep(2);
    if (savedAddresses && savedAddresses.length > 0) {
      setCheckoutStep('payment');
    } else {
      setCheckoutStep('address');
    }
    setIsChangingAddress(false);
    setIsAddingNewAddress(false);
    setIsCheckoutModalOpen(true);
  };

  const handleCompleteOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    const activePaymentMethod = shippingForm.paymentMethod || expandedPayment || 'upi';

    setIsSubmitting(true);

    const token = getAuthToken();
    if (!token) {
      setIsSubmitting(false);
      router.push('/login?redirect=/cart');
      return;
    }

    const currentIdempotencyKey = idempotencyKey || `demo-ord-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    try {
      const res = await fetch(`${backendUrl}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: items.map((it) => ({
            productId: it.id,
            quantity: it.quantity,
          })),
          shippingAddress: {
            recipient: activeAddress?.fullName || 'Valued Seeker',
            addressLine: activeAddress?.address || 'Sacred Varanasi Sanctum',
            city: activeAddress?.city || 'Varanasi',
            state: activeAddress?.state || 'Uttar Pradesh',
            pincode: activeAddress?.pincode || '221001',
            phone: activeAddress?.phone || '+91 98765 43210',
            notes: activeAddress?.label || 'Home',
            idempotencyKey: currentIdempotencyKey,
          },
          paymentMethod: activePaymentMethod,
          couponCode: appliedCoupon?.code,
          energizationFee: mantraSiddhi ? MANTRA_SIDDHI_FEE : 0,
          idempotencyKey: currentIdempotencyKey,
        }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        const errMsg = errBody?.message || `Order creation failed (HTTP ${res.status}). Please check your items and retry.`;
        throw new Error(errMsg);
      }

      const responseData = await res.json();
      const createdOrder = responseData.order || responseData;
      const realOrderId = createdOrder.id || `ORD-${Date.now()}`;

      setCompletedOrderNumber(realOrderId);
      setLastOrderSummary({
        orderNumber: formatOrderReference(realOrderId),
        itemsCount: items.length,
        totalAmount: createdOrder.totalAmount || orderTotal,
        paymentMethod: activePaymentMethod,
      });
      setIsSubmitting(false);
      setIsPaymentConfirmModalOpen(false);
      setIsCheckoutModalOpen(false);
      setCurrentStep(3);

      setOrderNotification({
        show: true,
        orderNumber: formatOrderReference(realOrderId),
        itemsCount: items.length,
        amount: createdOrder.totalAmount || orderTotal,
      });

      // Clear cart ONLY after successful backend database persistence
      clearCart();
    } catch (err: any) {
      console.error('Order submission failed:', err);
      setCheckoutError(err.message || 'Failed to place order. Your cart items are preserved.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col font-sans selection:bg-[#3E1F18] selection:text-white">
      <Navbar />

      {/* Main Content Area */}
      <main
        className={
          currentStep === 3
            ? 'flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 flex flex-col justify-center items-center pt-24 sm:pt-28 pb-10 min-h-[calc(100vh-48px)]'
            : 'flex-1 max-w-7xl xl:max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 pb-16'
        }
      >
        {/* Step 3: Order Confirmation View - Balanced Proportions */}
        {currentStep === 3 ? (
          <div className="w-full max-w-[580px] mx-auto bg-white rounded-[22px] border border-[#EAE1D8] shadow-[0_14px_40px_rgba(42,24,16,0.06)] p-6 sm:p-8 relative overflow-hidden text-center my-auto transition-all font-['Inter',sans-serif]">
            {/* Sacred Checkmark Badge */}
            <div className="relative mx-auto w-14 h-14 bg-gradient-to-br from-emerald-50 to-emerald-100/90 border border-emerald-200 text-emerald-600 rounded-2xl flex items-center justify-center shadow-xs">
              <CheckCircle2 className="w-7.5 h-7.5 text-emerald-600 stroke-[2]" />
            </div>

            {/* Header info */}
            <div className="mt-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/80">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                <span>{t('Order Placed Successfully', 'ऑर्डर सफलतापूर्वक दर्ज हो गया')}</span>
              </span>
              <h2 className="text-[22px] sm:text-[26px] font-serif font-bold text-[#2A1810] mt-2.5 tracking-tight">
                {t('Thank You for Your Order!', 'आपके ऑर्डर के लिए धन्यवाद!')}
              </h2>
              <div className="text-[13px] sm:text-[14px] text-[#736B63] mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
                <span>{t('Order Reference:', 'ऑर्डर संदर्भ संख्या:')}</span>
                <span className="inline-flex items-center gap-1.5 font-semibold font-mono text-[#76224F] bg-[#FDF7FA] border border-[#EBD6E0] px-2.5 py-0.5 rounded-lg text-xs sm:text-[13px]">
                  <span>{formatOrderReference(completedOrderNumber)}</span>
                  <button
                    type="button"
                    onClick={handleCopyOrderNumber}
                    className="hover:text-[#4A2940] text-[#76224F]/70 p-0.5 transition-colors cursor-pointer"
                    title="Copy Order Reference"
                  >
                    {copiedOrderNumber ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </span>
                {copiedOrderNumber && (
                  <span className="text-[11px] text-emerald-700 font-medium animate-in fade-in">
                    {t('Copied!', 'कॉपी हुआ!')}
                  </span>
                )}
              </div>
            </div>

            {/* Order Status, Payment Method & Total Grid */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
              <div className="p-3 sm:p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE1D8] flex items-center justify-between sm:flex-col sm:items-start gap-1.5">
                <span className="text-[10.5px] font-semibold text-[#77717A] uppercase tracking-wider">
                  {t('Status', 'स्थिति')}
                </span>
                <span className="font-semibold text-amber-900 bg-amber-100/90 border border-amber-300/80 px-2.5 py-0.5 rounded-full text-[11px] inline-flex items-center gap-1.5 w-fit">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
                  <span>{t('Pending Verification', 'सत्यापन लंबित')}</span>
                </span>
              </div>

              <div className="p-3 sm:p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE1D8] flex items-center justify-between sm:flex-col sm:items-start gap-1.5">
                <span className="text-[10.5px] font-semibold text-[#77717A] uppercase tracking-wider">
                  {t('Payment', 'भुगतान')}
                </span>
                <span className="font-semibold text-[13px] text-[#303039] truncate">
                  {t('Paytm UPI', 'Paytm UPI')}
                </span>
              </div>

              <div className="p-3 sm:p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE1D8] flex items-center justify-between sm:flex-col sm:items-start gap-1.5">
                <span className="text-[10.5px] font-semibold text-[#77717A] uppercase tracking-wider">
                  {t('Amount Paid', 'कुल राशि')}
                </span>
                <span className="font-bold text-[14px] text-[#76224F]">
                  ₹{(lastOrderSummary?.totalAmount || orderTotal || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Order Updates Banner (Short & Simple) */}
            <div className="mt-4 p-3.5 sm:p-4 rounded-xl bg-[#FAF8F5] border border-[#EAE1D8] text-left">
              <div className="flex items-center gap-2 font-semibold text-xs sm:text-[13px] text-[#2A1810]">
                <Package className="w-4 h-4 text-[#76224F] shrink-0" />
                <span>{t('Order Updates & Tracking', 'ऑर्डर अपडेट एवं ट्रैकिंग')}</span>
              </div>
              <p className="text-[12px] sm:text-[12.5px] text-[#6E6760] leading-relaxed mt-1">
                {t(
                  'Your order is saved to your account. Track status and delivery updates anytime in My Orders.',
                  'आपका ऑर्डर सेव हो गया है। आप My Orders में कभी भी ऑर्डर और डिलीवरी ट्रैक कर सकते हैं।'
                )}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href="/dashboard?tab=orders"
                onClick={() => {
                  setCurrentStep(1);
                  setCompletedOrderNumber('');
                }}
                className="flex-1 px-5 py-3 rounded-xl bg-[#76224F] hover:bg-[#5E1A3E] text-white font-semibold text-[13px] sm:text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer group"
              >
                <Package className="w-4 h-4 text-amber-200" />
                <span>{t('View in My Orders', 'मेरे ऑर्डर देखें')}</span>
                <ArrowRight className="w-4 h-4 text-amber-200 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                href="/products"
                onClick={() => {
                  setCurrentStep(1);
                  setCompletedOrderNumber('');
                }}
                className="px-5 py-3 rounded-xl border border-[#DFD6CE] bg-white text-[#524B45] hover:text-[#2A1810] font-medium text-[13px] sm:text-sm hover:bg-[#FAF7F2] transition-colors flex items-center justify-center"
              >
                {t('Continue Shopping', 'खरीदारी जारी रखें')}
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-8 items-start">
            {/* Left Column (8 cols): Wider, Professional Container for Cart + Recommended (contents on mobile for CSS-only ordering) */}
            <div className="contents lg:flex lg:col-span-8 lg:flex-col">
              {/* Unified Single Container Card */}
              <div className="contents lg:block lg:bg-white lg:rounded-3xl lg:border lg:border-[#ECE5DC] lg:shadow-[0_4px_24px_rgba(42,24,16,0.04)] lg:overflow-hidden">
                {/* 1. Upper Section: Your Cart Items */}
                <div className="order-1 lg:order-none bg-white rounded-2xl lg:rounded-none border border-[#ECE5DC] lg:border-0 p-4 md:p-6 lg:p-8 lg:pb-9 min-w-0">
                  {/* Header: Cart (X items) + Clear All */}
                  <div className="flex items-center justify-between pb-4 sm:pb-5 border-b border-[#F0EBE3]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#FAF5EE] border border-[#EBE3D7] flex items-center justify-center text-[#3E1F18]">
                        <ShoppingCart className="w-4 h-4" />
                      </div>
                      <h2 className="font-sans font-semibold text-lg sm:text-xl text-[#2A1810] tracking-tight">
                        Cart ({items.length} {items.length === 1 ? 'item' : 'items'})
                      </h2>
                    </div>
                    {items.length > 0 && (
                      <button
                        onClick={clearCart}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#ECE5DC] text-xs font-semibold text-[#8C8075] hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50/60 transition-all cursor-pointer"
                        title="Remove all items from cart"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear All</span>
                      </button>
                    )}
                  </div>

                  {/* Items List */}
                  {items.length === 0 ? (
                    <div className="py-14 text-center flex flex-col items-center">
                      <div className="w-16 h-16 rounded-full bg-[#FAF7F2] flex items-center justify-center text-[#736B63] mb-4">
                        <ShoppingCart className="w-8 h-8 opacity-60" />
                      </div>
                      <p className="font-serif font-bold text-lg text-[#2A1810]">Your cart is currently empty</p>
                      <p className="text-xs sm:text-sm text-[#736B63] mt-1.5 max-w-sm">
                        Explore our consecrated Vedic consultations and sacred energised products.
                      </p>
                      <div className="mt-6 flex flex-wrap gap-3 justify-center">
                        <Link
                          href="/services"
                          className="shine shine-md px-6 py-2.5 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-xs sm:text-sm font-bold hover:scale-105 active:scale-95 transition-all"
                        >
                          <span className="text-shiny-gold">Explore Services</span>
                        </Link>
                        <Link
                          href="/products"
                          className="shine shine-md px-6 py-2.5 rounded-full border-[1.5px] border-[#79243b] text-[#79243b] bg-white hover:bg-[#79243b] hover:text-[#FFEAA0] text-xs sm:text-sm font-bold hover:scale-105 active:scale-95 transition-all"
                        >
                          <span>Browse Products</span>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3.5 pt-4">
                      {items.map((item) => {
                        const details = getItemDetails(item);
                        const isDuplicateTag =
                          item.tag &&
                          item.tag.toLowerCase().trim() === item.name.toLowerCase().trim();
                        const displayTag =
                          !isDuplicateTag && item.tag
                            ? item.tag
                            : item.category === 'services'
                            ? 'Vedic Consultation'
                            : 'Sacred Consecrated Item';

                        return (
                          <div
                            key={item.id}
                            className="p-4 sm:p-5 rounded-2xl bg-white border border-[#ECE5DC] hover:border-amber-300/80 transition-all duration-200 flex flex-col sm:flex-row gap-4 sm:gap-5 items-start sm:items-center justify-between group shadow-2xs"
                          >
                            {/* Left: Thumbnail & Details */}
                            <div className="flex gap-3.5 sm:gap-4 items-center flex-1 min-w-0 w-full sm:w-auto">
                              {/* Compact Thumbnail */}
                              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-white border border-[#ECE5DC] shrink-0 relative shadow-2xs">
                                <img
                                  src={item.image || '/services/consultation.jpg'}
                                  alt={item.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              </div>

                              {/* Middle Info */}
                              <div className="flex-1 min-w-0 space-y-1">
                                <h3 className="font-sans font-semibold text-lg sm:text-xl text-[#2A1810] tracking-tight truncate group-hover:text-[#800000] transition-colors">
                                  {formatTitleCase(item.name)}
                                </h3>

                                {/* Clean Tag / Benefaction - Never Duplicate Name */}
                                <p className="text-xs text-[#736B63] truncate">
                                  {displayTag}
                                </p>

                              </div>
                            </div>

                            {/* Right: Quantity Stepper, Price & Remove Button */}
                            <div className="flex items-center justify-between sm:justify-end gap-3.5 sm:gap-5 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-[#ECE5DC]/70 shrink-0">
                              {/* Stepper Pill */}
                              <div className="inline-flex items-center border border-[#ECE5DC] rounded-full bg-white px-1.5 py-0.5 shadow-2xs">
                                <button
                                  onClick={() =>
                                    item.quantity > 1
                                      ? updateQuantity(item.id, item.quantity - 1)
                                      : removeItem(item.id)
                                  }
                                  className="w-7 h-7 flex items-center justify-center text-[#736B63] hover:text-[#111827] hover:bg-stone-100 rounded-full transition-colors cursor-pointer"
                                  title="Decrease quantity"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-6 text-center text-xs sm:text-sm font-sans font-semibold text-[#111827]">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                  className="w-7 h-7 flex items-center justify-center text-[#736B63] hover:text-[#2A1810] hover:bg-stone-100 rounded-full transition-colors cursor-pointer"
                                  title="Increase quantity"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {/* Price */}
                              <div className="text-right min-w-[85px]">
                                <div
                                  className="product-price-style text-base sm:text-lg"
                                  style={{
                                    fontFamily: "'Assistant', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
                                    fontWeight: 700,
                                    color: '#212121',
                                  }}
                                >
                                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                                </div>
                              </div>

                              {/* Individual Remove Button */}
                              <button
                                onClick={() => removeItem(item.id)}
                                className="w-8 h-8 rounded-full border border-transparent hover:border-[#ECE5DC] hover:bg-white text-stone-400 hover:text-rose-600 flex items-center justify-center transition-all cursor-pointer"
                                title="Remove item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 1.5 Mantra Siddhi (Vedic Energization) Add-On Section (order-2 on mobile) */}
                {items.length > 0 && (
                  <div className="order-2 lg:order-none rounded-2xl lg:rounded-none border border-[#ECE5DC] lg:border-0 lg:border-t px-4 py-4 lg:px-8 lg:py-5 bg-[#FFFDF8] min-w-0">
                    <div
                      onClick={() => setMantraSiddhi((prev) => !prev)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setMantraSiddhi((prev) => !prev);
                        }
                      }}
                      className={`shine shine-loop-3s rounded-2xl p-4 sm:p-4.5 border transition-all cursor-pointer select-none ${
                        mantraSiddhi
                          ? 'bg-[#FFF9EC] border-[#D49B2A] shadow-[0_4px_16px_rgba(212,155,42,0.12)]'
                          : 'bg-white border-[#ECE5DC] hover:border-[#D49B2A]/60 shadow-2xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              mantraSiddhi
                                ? 'bg-[#79243b] border-[#79243b] text-[#F5C252]'
                                : 'bg-white border-[#CBD5E1] text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[14.5px] sm:text-[15px] font-semibold text-[#2A1810]">
                                {t('Mantra Siddhi (Vedic Energization)', 'मंत्र सिद्धि (वैदिक प्राण-प्रतिष्ठा)')}
                              </span>
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#79243b] border border-[#F5C252] shadow-[0_0_8px_rgba(245,194,82,0.3)] text-[10.5px] font-bold tracking-wide uppercase">
                                <span className="text-shiny-gold">{t('Sacred Add-on', 'विशेष अनुष्ठान')}</span>
                              </span>
                            </div>
                            <p className="text-xs sm:text-[13px] text-[#736B63] leading-relaxed mt-1">
                              {t(
                                'Includes personalized Sankalp & 108-mantra Pran Pratishtha chanting by AstroVD Acharyas before dispatch.',
                                'प्रेषण से पूर्व AstroVD के आचार्यों द्वारा आपके नाम से संकल्प एवं 108 मंत्रों द्वारा विशेष प्राण-प्रतिष्ठा अनुष्ठान।'
                              )}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-bold text-sm sm:text-[15px] text-[#79243b] tabular-nums">
                          +₹{MANTRA_SIDDHI_FEE}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Recommended Products Wrapper (moves to end on mobile via order-4) */}
                <div className="order-4 lg:order-none bg-white rounded-2xl lg:rounded-none border border-[#ECE5DC] lg:border-0 overflow-hidden min-w-0">
                {/* 2. Recommended Products Divider Bar */}
                <div className="border-t-0 lg:border-t border-[#ECE5DC] bg-gradient-to-r from-[#FAF6EE] via-[#F5ECE0] to-[#FAF6EE] px-4 py-3.5 md:px-8 md:py-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-sans font-semibold text-[20px] md:text-xl text-[#2A1810] tracking-tight leading-tight">
                        Recommended Products
                      </span>
                      <span className="text-xs sm:text-sm text-[#786C60] font-sans hidden md:inline">
                        • Curated for your sacred journey
                      </span>
                    </div>
                  </div>

                  <Link
                    href="/products"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#3E1F18] md:hover:text-[#800000] transition-colors group/link px-2 md:px-3 py-1.5 min-h-[44px] md:min-h-0 rounded-lg md:hover:bg-white/60 whitespace-nowrap shrink-0"
                  >
                    <span>Explore All</span>
                    <ArrowRight className="w-4 h-4 md:group-hover/link:translate-x-1 transition-transform text-[#8C6239]" />
                  </Link>
                </div>

                {/* 3. Lower Section: 3 Recommended Products Cards with Carousel Arrow after 3rd Product */}
                <div className="relative p-4 md:p-8 bg-[#FCFAF7] border-t border-[#F0EBE3]">
                  {/* Previous Arrow (Desktop/Tablet only) */}
                  {recStartIndex > 0 && (
                    <button
                      onClick={handlePrevRec}
                      className="hidden md:flex absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white border border-[#E2D6C5] shadow-[0_4px_16px_rgba(42,24,16,0.12)] items-center justify-center text-[#3E1F18] hover:bg-[#FAF5EE] hover:scale-105 active:scale-95 transition-all cursor-pointer group"
                      title="View previous products"
                      aria-label="Previous product"
                    >
                      <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
                    </button>
                  )}

                  {/* 3 Products Grid (Horizontal swipe row on mobile, 3-col grid on md+) */}
                  <div
                    className="flex items-stretch overflow-x-auto snap-x snap-mandatory gap-3 -mx-4 px-4 pb-1 no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-3 md:gap-5 md:mx-0 md:px-0 md:overflow-visible"
                    style={{ touchAction: 'pan-x pan-y' }}
                  >
                    {RECOMMENDED_PRODUCTS.slice(recStartIndex, recStartIndex + visibleRecCount).map((prod) => {
                      const isWishlisted = wishlist.includes(prod.id);
                      const inCartQty = items.find((ci) => ci.id === prod.id)?.quantity || 0;
                      return (
                        <div
                          key={prod.id}
                          className="stagger-card group relative shrink-0 snap-start w-[46vw] min-w-[150px] max-w-[190px] md:w-auto md:min-w-0 md:max-w-none py-0 md:py-2 h-full animate-in fade-in duration-300"
                        >
                          <div className="astro-product-card box-border w-full h-full p-2.5 md:p-0 rounded-2xl bg-[#FFF5EE] border border-stone-200/70 md:group-hover:border-stone-300 overflow-hidden flex flex-col shadow-xs">
                            {/* Top: Image Area */}
                            <div className="relative mx-0 mt-0 md:mx-2.5 md:mt-2.5 aspect-square md:aspect-[6/5] rounded-xl bg-[#FFFDF9] overflow-hidden shrink-0">
                              <Link
                                href={`/products/${prod.id}`}
                                className="relative block w-full h-full rounded-xl"
                              >
                                <Image
                                  src={prod.image}
                                  alt={prod.name}
                                  fill
                                  sizes="(max-width: 767px) 46vw, 25vw"
                                  className="astro-product-card__img object-cover"
                                />
                              </Link>

                              {/* Top-Right Floating Wishlist Heart */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  toggleWishlist(prod.id);
                                }}
                                className={`astro-product-card__heart absolute top-1.5 right-1.5 md:top-2.5 md:right-2.5 z-10 w-8 h-8 rounded-full bg-white/95 backdrop-blur-xs border border-[#E9BD83] flex items-center justify-center text-[#94170F] shadow-xs cursor-pointer before:content-[''] before:absolute before:-inset-1.5 ${
                                  isWishlisted ? 'border-[#94170F] shadow-sm' : ''
                                }`}
                                title="Add to Wishlist"
                                aria-label="Save to Wishlist"
                              >
                                <Heart
                                  className={`w-4 h-4 transition-all duration-300 ${
                                    isWishlisted ? 'fill-[#94170F] text-[#94170F]' : 'text-[#94170F]'
                                  }`}
                                />
                              </button>
                            </div>

                            {/* Bottom: Product Information Area */}
                            <div className="px-0 pt-2 pb-0 md:px-3.5 md:pt-2.5 md:pb-3.5 flex flex-col flex-1 min-w-0 bg-[#FFF5EE]">
                              <div>
                                <Link
                                  href={`/products/${prod.id}`}
                                  className="block"
                                >
                                  <h4
                                    className="font-sans font-semibold md:font-medium uppercase tracking-[0.04em] md:tracking-[0.09em] text-[12.5px] md:text-[14px] text-[#9E7B3E] transition-colors line-clamp-2 leading-[1.25] md:leading-snug"
                                    style={{ fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif' }}
                                  >
                                    {formatTitleCase(prod.name)}
                                  </h4>
                                </Link>

                                <p className="text-[12px] md:text-[13px] text-[#6B4A55] line-clamp-2 mt-1 md:mt-0.5 leading-[1.4] md:leading-snug">
                                  {prod.tag}
                                </p>
                              </div>

                              {/* Price & Add to Cart Button */}
                              <div className="mt-auto pt-2 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                                <div className="flex items-baseline gap-1.5 font-ember">
                                  <span className="font-ember text-[16px] font-bold md:text-[22px] md:font-medium leading-none [font-variant-numeric:lining-nums_tabular-nums] bg-gradient-to-r from-[#8A6114] via-[#D49B2A] to-[#9E7018] bg-clip-text text-transparent drop-shadow-[0_1px_1px_rgba(244,185,67,0.35)]">
                                    ₹{prod.price.toLocaleString('en-IN')}
                                  </span>
                                </div>

                                {inCartQty > 0 ? (
                                  <div
                                    className="inline-flex items-center justify-between rounded-full bg-white border-[1.5px] border-[#B8224E] px-2 py-0.5 gap-1.5 w-full md:w-[104px] h-[40px] md:h-[36px] shrink-0"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                    }}
                                  >
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        if (inCartQty <= 1) {
                                          removeItem(prod.id);
                                        } else {
                                          updateQuantity(prod.id, inCartQty - 1);
                                        }
                                      }}
                                      className="w-6 h-6 flex items-center justify-center text-[#B8224E] hover:bg-[#B8224E]/10 rounded-full cursor-pointer text-xs font-bold active:scale-90 transition-all"
                                      aria-label="Decrease quantity"
                                    >
                                      <Minus className="w-3.5 h-3.5 stroke-[2.5] text-[#B8224E]" />
                                    </button>
                                    <span className="text-[15px] sm:text-[16px] font-bold font-sans select-none px-1 text-[#2B1B22] leading-none min-w-[18px] text-center">
                                      {inCartQty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        updateQuantity(prod.id, inCartQty + 1);
                                      }}
                                      className="w-6 h-6 flex items-center justify-center text-[#B8224E] hover:bg-[#B8224E]/10 rounded-full cursor-pointer text-xs font-bold active:scale-90 transition-all"
                                      aria-label="Increase quantity"
                                    >
                                      <Plus className="w-3.5 h-3.5 stroke-[2.5] text-[#B8224E]" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleAddRecommended(prod)}
                                    aria-label={t('Buy now', 'अभी खरीदें')}
                                    className="astro-product-card__cart-btn shine inline-flex items-center justify-center rounded-full bg-[#79243b] border-[1.5px] border-[#F5C252] md:hover:border-[#FFEAA0] w-full md:w-[104px] h-[40px] md:h-[36px] text-[#F5C252] shadow-[0_0_10px_rgba(245,194,82,0.35)] md:hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] active:scale-95 cursor-pointer shrink-0"
                                  >
                                    <span className="relative z-10 text-shiny-gold font-bold text-[14px] tracking-wide">
                                      {t('Buy', 'खरीदें')}
                                    </span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Next Arrow (Desktop/Tablet only) */}
                  {recStartIndex < RECOMMENDED_PRODUCTS.length - visibleRecCount && (
                    <button
                      onClick={handleNextRec}
                      className="hidden md:flex absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white border border-[#E2D6C5] shadow-[0_4px_16px_rgba(42,24,16,0.12)] items-center justify-center text-[#3E1F18] hover:bg-[#FAF5EE] hover:scale-105 active:scale-95 transition-all cursor-pointer group"
                      title="View next products"
                      aria-label="Next product"
                    >
                      <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  )}
                </div>
                </div>
              </div>
            </div>

            {/* Right Column (4 cols): Luxury Order Summary Card (order-3 on mobile) */}
            <div ref={orderSummaryRef} className="order-3 lg:order-none lg:col-span-4 min-w-0 transition-all">
              <div className="bg-white rounded-2xl md:rounded-3xl border border-[#ECE5DC] p-4 md:p-7 shadow-[0_4px_24px_rgba(42,24,16,0.06)] flex flex-col gap-4 md:gap-5">
                {/* Header: Order Summary */}
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#F0EBE3]">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-[#FAF5EE] border border-[#EBE3D7] flex items-center justify-center text-[#3E1F18] shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-sans font-semibold text-lg sm:text-xl text-[#2A1810] tracking-tight">
                        Order Summary
                      </h3>
                      <p className="text-xs text-[#786C60] font-sans mt-0.5 truncate">
                        Temple consecrated booking summary
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center justify-center whitespace-nowrap leading-none px-3 py-1.5 min-h-[28px] w-auto text-[13px] md:text-xs font-medium text-[#6E4B37] bg-[#F5ECE0] border border-[#EADDCB] rounded-full font-sans shrink-0">
                    {totalCount} {totalCount === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {/* Clean Price Breakdown as shown in image */}
                <div className="flex flex-col text-[#1F2937] font-sans pt-1">
                  {/* Total item price */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setIsItemPriceOpen(!isItemPriceOpen)}
                      className="w-full min-h-[44px] md:min-h-0 flex items-center justify-between text-left cursor-pointer group py-1"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm sm:text-[15px] text-[#111827]">
                          Total item price
                        </span>
                        <span className="text-[10px] text-[#4B5563] group-hover:text-black transition-transform">
                          {isItemPriceOpen ? '▲' : '▼'}
                        </span>
                      </div>
                      <span className="font-semibold text-sm sm:text-[15px] text-[#111827]">
                        ₹ {totalItemPrice.toLocaleString('en-IN')}
                      </span>
                    </button>

                    {isItemPriceOpen && (
                      <div className="pl-6 sm:pl-7 pt-2.5 pb-1 space-y-2.5 text-xs sm:text-[14px] text-[#374151]">
                        {items.length > 0 ? (
                          items.map((item, idx) => {
                            const itemTotal = item.price * item.quantity;
                            return (
                              <div key={item.id} className="flex items-center justify-between">
                                <span className="truncate pr-3">
                                  {items.length > 1 ? `Item ${idx + 1}: ` : ''}{item.name} {item.quantity > 1 ? `(x${item.quantity})` : ''}
                                </span>
                                <span className="shrink-0 font-medium text-[#111827]">
                                  ₹{itemTotal.toLocaleString('en-IN')}
                                </span>
                              </div>
                            );
                          })
                        ) : (
                          <div className="flex items-center justify-between text-[#9CA3AF]">
                            <span>No items in cart</span>
                            <span>₹0</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {appliedCoupon && appliedCoupon.discount > 0 && (
                    <>
                      <div className="border-t border-dashed border-[#D1D5DB] my-3.5 sm:my-4" />
                      <div className="flex items-center justify-between text-xs sm:text-[14px] text-[#00A884] py-1">
                        <span>Vedic Voucher ({appliedCoupon.code})</span>
                        <span className="font-medium">-₹{appliedCoupon.discount.toLocaleString('en-IN')}</span>
                      </div>
                    </>
                  )}

                  {mantraSiddhi && items.length > 0 && (
                    <>
                      <div className="border-t border-dashed border-[#D1D5DB] my-3.5 sm:my-4" />
                      <div className="flex items-center justify-between text-xs sm:text-[14px] text-[#79243b] py-1">
                        <span className="font-medium">{t('Mantra Siddhi (Vedic Energization)', 'मंत्र सिद्धि शुल्क')}</span>
                        <span className="font-semibold">+₹{MANTRA_SIDDHI_FEE.toLocaleString('en-IN')}</span>
                      </div>
                    </>
                  )}

                  {/* Dashed Separator */}
                  <div className="border-t border-dashed border-[#D1D5DB] my-3.5 sm:my-4" />

                  {/* Total payable */}
                  <div className="flex items-center justify-between py-1">
                    <span className="font-bold text-base sm:text-lg text-[#111827]">
                      Total payable
                    </span>
                    <span
                      className="product-price-style text-xl sm:text-2xl font-bold"
                      style={{
                        fontFamily: "'Assistant', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
                        fontWeight: 700,
                        color: '#212121',
                      }}
                    >
                      ₹{orderTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Big Proceed To Checkout Button matching exact reference design */}
                <button
                  onClick={handleProceedToPayment}
                  disabled={items.length === 0}
                  title={items.length === 0 ? 'Add items to your cart to proceed' : 'Proceed To Checkout'}
                  className={`shine shine-lg w-full py-4 px-8 rounded-full font-sans font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all duration-300 ${
                    items.length > 0
                      ? 'bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] active:scale-[0.99] cursor-pointer group'
                      : 'bg-[#79243b]/60 border-[1.5px] border-[#F5C252]/40 text-white/60 cursor-not-allowed'
                  }`}
                >
                  <span className={items.length > 0 ? 'text-shiny-gold' : ''}>Proceed To Checkout</span>
                  <ChevronRight className={`w-4 h-4 stroke-[2.5] group-hover:translate-x-1 transition-transform ${items.length > 0 ? 'text-[#F5C252]' : 'text-white/60'}`} />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Checkout & Payment Full-Page Experience - Exact Match to Payment & Checkout Header */}
      {isCheckoutModalOpen && (
        <div
          data-lenis-prevent="true"
          className={`fixed inset-0 z-50 bg-[#FAF9F7] w-full h-full min-h-screen flex flex-col overscroll-contain modal-scroll-container font-['Inter',sans-serif] selection:bg-[#3E1F18] selection:text-white no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
            checkoutStep === 'payment' ? 'overflow-y-auto lg:overflow-hidden' : 'overflow-y-auto'
          }`}
          onWheel={(e) => e.stopPropagation()}
        >
          {/* Top Header Bar - Exact Visual Reference */}
          <header className="w-full h-14 md:h-auto bg-[#FFFFFF] border-b border-[#E7E7EA] px-3 sm:px-6 lg:px-12 py-2 md:py-3.5 flex items-center justify-between gap-2 shrink-0 sticky top-0 z-30">
            {/* Left: Back to Cart | Payment & Checkout | 256-Bit SSL Secure */}
            <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1 md:flex-none">
              <button
                type="button"
                onClick={() => {
                  setIsCheckoutModalOpen(false);
                  setCurrentStep(1);
                }}
                className="inline-flex items-center justify-center gap-1.5 w-10 h-10 md:w-auto md:h-auto md:px-3.5 md:py-1.5 rounded-full bg-white hover:bg-stone-50 active:bg-stone-100 border border-stone-200 text-[12.5px] sm:text-[13px] font-medium text-stone-700 hover:text-stone-900 transition-all cursor-pointer shadow-2xs active:scale-95 group shrink-0 whitespace-nowrap"
                title={t('Exit checkout and return to cart', 'चेकआउट से बाहर निकलें और कार्ट पर वापस जाएं')}
                aria-label="Back to Cart"
              >
                <ArrowLeft className="w-4 h-4 md:w-3.5 md:h-3.5 text-stone-500 group-hover:text-stone-900 group-hover:-translate-x-0.5 transition-all shrink-0" />
                <span className="hidden md:inline">{t('Back to Cart', 'कार्ट पर वापस')}</span>
              </button>

              <div className="h-5 w-px bg-stone-200 hidden sm:block shrink-0" />

              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 md:flex-none">
                <h1 className="font-['Plus_Jakarta_Sans',sans-serif] font-bold md:font-semibold text-[18px] sm:text-[22px] text-[#0F172A] tracking-tight leading-tight truncate">
                  {checkoutStep === 'address' ? t('Select Delivery Address', 'डिलीवरी पता चुनें') : t('Payment & Checkout', 'भुगतान एवं चेकआउट')}
                </h1>
              </div>
            </div>

            {/* Right: Stepper + Divider + Close Button */}
            <div className="flex items-center gap-2 md:gap-3 shrink-0">
              {/* Stepper Pill (Desktop/Tablet) */}
              <div className="hidden md:flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#FFFFFF] border border-[#E7E7EA] shadow-2xs text-[14px] font-semibold">
                {/* Step 1: Address */}
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutStep('address');
                    setIsAddingNewAddress(false);
                  }}
                  className="inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <div className="w-[18px] h-[18px] rounded-full bg-[#087D40] text-white flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                  <span className={checkoutStep === 'payment' ? 'text-[#191923]' : 'text-[#86143E]'}>
                    {t('Address', 'पता')}
                  </span>
                </button>

                <span className="w-5 h-px bg-[#E7E7EA]" />

                {/* Step 2: Payment */}
                <div className="inline-flex items-center gap-2">
                  <div
                    className={`w-[18px] h-[18px] rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                      checkoutStep === 'payment' ? 'bg-[#86143E] text-white' : 'border border-[#E7E7EA] text-[#5E5E69]'
                    }`}
                  >
                    2
                  </div>
                  <span className={checkoutStep === 'payment' ? 'text-[#86143E]' : 'text-[#5E5E69]'}>
                    {t('Payment', 'भुगतान')}
                  </span>
                </div>
              </div>

              {/* Close Button (Desktop/Tablet only) */}
              <button
                type="button"
                onClick={() => {
                  setIsCheckoutModalOpen(false);
                  setCurrentStep(1);
                }}
                className="hidden md:flex w-9 h-9 rounded-full bg-[#FFFFFF] hover:bg-[#F5F5F7] border border-[#E7E7EA] items-center justify-center text-[#5E5E69] hover:text-[#191923] transition-colors shadow-2xs cursor-pointer shrink-0"
                title={t('Close', 'बंद करें')}
              >
                <X className="w-4 h-4 stroke-[2]" />
              </button>
            </div>
          </header>

          {/* Mobile Compact Stepper Strip */}
          <div className="flex md:hidden items-center justify-center gap-2.5 px-4 py-2 bg-white border-b border-[#E7E7EA] text-[12px] font-semibold shrink-0">
            <button
              type="button"
              onClick={() => {
                setCheckoutStep('address');
                setIsAddingNewAddress(false);
              }}
              className="inline-flex items-center gap-1.5 cursor-pointer"
            >
              <div className="w-5 h-5 rounded-full bg-[#087D40] text-white flex items-center justify-center shrink-0">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className={checkoutStep === 'payment' ? 'text-[#191923]' : 'text-[#86143E]'}>
                {t('Address', 'पता')}
              </span>
            </button>
            <span className="w-6 h-px bg-[#E7E7EA]" />
            <div className="inline-flex items-center gap-1.5">
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                  checkoutStep === 'payment' ? 'bg-[#86143E] text-white' : 'border border-[#E7E7EA] text-[#5E5E69]'
                }`}
              >
                2
              </div>
              <span className={checkoutStep === 'payment' ? 'text-[#86143E]' : 'text-[#5E5E69]'}>
                {t('Payment', 'भुगतान')}
              </span>
            </div>
          </div>

          {/* Main Body: Either Address Selection OR Payment & Confirmed Address */}
          {checkoutStep === 'address' ? (
            <div 
              className="flex-1 overflow-y-auto overscroll-contain py-6 sm:py-10 px-4 sm:px-6 bg-[#FAF7F2]"
              onWheel={(e) => e.stopPropagation()}
            >
              <div className="max-w-3xl mx-auto bg-white rounded-2xl sm:rounded-3xl border border-[#E5DAC8] shadow-sm overflow-hidden flex flex-col">
                <div 
                  className="overflow-y-auto p-5 sm:p-7 space-y-4 flex-1 min-h-0 overscroll-contain"
                  onWheel={(e) => e.stopPropagation()}
                >
                  {!isAddingNewAddress ? (
                    <>
                      <div className="flex items-center justify-between mb-1">
                        <div>
                          <span className="font-semibold text-xs sm:text-sm text-[#2A1810]">
                            Recommended / Saved Addresses
                          </span>
                          <p className="text-[11px] text-[#786C60] mt-0.5">
                            Select an address to proceed directly to payment without re-filling details.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsAddingNewAddress(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D5C7B5] bg-stone-50 hover:bg-[#FAF7F2] text-xs font-semibold text-[#701344] hover:text-[#5B0D15] transition-colors shadow-2xs cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add New</span>
                        </button>
                      </div>

                      <div className="space-y-3">
                        {savedAddresses.map((addr) => {
                          const isSelected = selectedAddressId === addr.id;
                          return (
                            <div
                              key={addr.id}
                              onClick={() => setSelectedAddressId(addr.id)}
                              className={`p-4 rounded-xl border text-xs sm:text-sm cursor-pointer transition-all flex items-start justify-between gap-3 ${
                                isSelected
                                  ? 'border-[#701344] bg-[#FFF5F7] shadow-xs'
                                  : 'border-[#E5DAC8] bg-white hover:border-[#C4B29E]'
                              }`}
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-[#1E1614]">{addr.fullName}</span>
                                  <span className="text-[10px] font-bold text-[#701344] bg-[#FDF2F4] border border-[#FADCE2] px-1.5 py-0.5 rounded">
                                    {addr.label}
                                  </span>
                                  {addr.isDefault && (
                                    <span className="text-[10px] text-[#706A6A] bg-stone-100 px-1.5 py-0.5 rounded">
                                      Default
                                    </span>
                                  )}
                                </div>
                                <p className="text-stone-600 leading-relaxed text-xs">
                                  {addr.address}, {addr.city}, {addr.state} - {addr.pincode}
                                </p>
                                <p className="text-stone-500 text-xs">Phone: {addr.phone}</p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStartEditAddress(addr);
                                  }}
                                  className="p-1.5 text-stone-400 hover:text-[#701344] transition-colors rounded hover:bg-stone-100"
                                  title="Edit Address"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <div
                                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                    isSelected
                                      ? 'border-[#701344] bg-[#701344] text-white'
                                      : 'border-stone-300'
                                  }`}
                                >
                                  {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    /* Add New Address Form */
                    <div className="space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b border-[#E5DAC8]">
                        <h4 className="font-bold text-sm text-[#2A1810]">Add New Delivery Address</h4>
                        <button
                          type="button"
                          onClick={() => setIsAddingNewAddress(false)}
                          className="text-xs text-stone-500 hover:text-stone-800"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-[#706A6A] mb-1 font-medium">Full Name *</label>
                          <input
                            type="text"
                            value={newAddressForm.fullName}
                            onChange={(e) => setNewAddressForm({ ...newAddressForm, fullName: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[#D5C7B5] bg-stone-50 focus:bg-white focus:outline-none focus:border-[#701344]"
                            placeholder="John Doe"
                          />
                        </div>
                        <div>
                          <label className="block text-[#706A6A] mb-1 font-medium">Phone Number *</label>
                          <input
                            type="tel"
                            value={newAddressForm.phone}
                            onChange={(e) => setNewAddressForm({ ...newAddressForm, phone: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[#D5C7B5] bg-stone-50 focus:bg-white focus:outline-none focus:border-[#701344]"
                            placeholder="9876543210"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[#706A6A] mb-1 font-medium">Address (House No, Building, Street) *</label>
                          <textarea
                            rows={2}
                            value={newAddressForm.address}
                            onChange={(e) => setNewAddressForm({ ...newAddressForm, address: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[#D5C7B5] bg-stone-50 focus:bg-white focus:outline-none focus:border-[#701344]"
                            placeholder="Flat / House No, Landmark, Area"
                          />
                        </div>
                        <div>
                          <label className="block text-[#706A6A] mb-1 font-medium">City *</label>
                          <input
                            type="text"
                            value={newAddressForm.city}
                            onChange={(e) => setNewAddressForm({ ...newAddressForm, city: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[#D5C7B5] bg-stone-50 focus:bg-white focus:outline-none focus:border-[#701344]"
                            placeholder="City"
                          />
                        </div>
                        <div>
                          <label className="block text-[#706A6A] mb-1 font-medium">State *</label>
                          <input
                            type="text"
                            value={newAddressForm.state}
                            onChange={(e) => setNewAddressForm({ ...newAddressForm, state: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[#D5C7B5] bg-stone-50 focus:bg-white focus:outline-none focus:border-[#701344]"
                            placeholder="State"
                          />
                        </div>
                        <div>
                          <label className="block text-[#706A6A] mb-1 font-medium">PIN Code *</label>
                          <input
                            type="text"
                            value={newAddressForm.pincode}
                            onChange={(e) => setNewAddressForm({ ...newAddressForm, pincode: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-[#D5C7B5] bg-stone-50 focus:bg-white focus:outline-none focus:border-[#701344]"
                            placeholder="458553"
                          />
                        </div>
                        <div>
                          <label className="block text-[#706A6A] mb-1 font-medium">Address Type</label>
                          <select
                            value={newAddressForm.label}
                            onChange={(e) => setNewAddressForm({ ...newAddressForm, label: e.target.value as 'Home' | 'Work' | 'Other' })}
                            className="w-full px-3 py-2 rounded-lg border border-[#D5C7B5] bg-stone-50 focus:bg-white focus:outline-none focus:border-[#701344]"
                          >
                            <option value="Home">Home</option>
                            <option value="Work">Work</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleSaveNewAddress(e as unknown as React.FormEvent)}
                        className="shine shine-lg w-full py-2.5 rounded-xl bg-[#701344] hover:bg-[#5B0D15] text-white font-semibold text-xs transition-colors shadow-2xs mt-2 cursor-pointer"
                      >
                        Save & Select Address
                      </button>
                    </div>
                  )}
                </div>

                {!isAddingNewAddress && (
                  <div className="p-4 sm:p-5 bg-stone-50 border-t border-[#E5DAC8] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCheckoutModalOpen(false);
                        setCurrentStep(1);
                      }}
                      className="text-xs font-semibold text-[#706A6A] hover:text-[#1E1614] transition-colors cursor-pointer"
                    >
                      Return to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('payment')}
                      className="shine shine-md px-6 py-2.5 rounded-xl bg-[#701344] hover:bg-[#5B0D15] text-white font-semibold text-xs sm:text-sm flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                    >
                      <span>Proceed to Payment</span>
                      <ArrowRight className="w-4 h-4 text-amber-300" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* WHOLE PAGE VIEW FOR PAYMENT & CHECKOUT - Compact & Balanced Width */
            <div 
              className="w-full flex-1 min-h-0 bg-[#FAF9F7] font-['Inter',sans-serif] px-4 sm:px-6 lg:px-8 py-3 pb-24 lg:py-4 lg:pb-4 flex flex-col overflow-y-auto lg:overflow-hidden"
            >
              {/* TWO-COLUMN LAYOUT: Compact max-width 1040-1080px, Centered */}
              <div className="w-full max-w-[1040px] xl:max-w-[1080px] mx-auto flex flex-col lg:flex-row gap-3 lg:gap-[24px] items-stretch lg:items-start justify-start lg:justify-center h-auto lg:h-full min-h-0 box-border">
                
                {/* ========================================================= */}
                {/* LEFT COLUMN: ~560-580px Compact - Independently scrollable */}
                {/* 1. Delivery Address Container                             */}
                {/* 2. Order Summary Container                                 */}
                {/* 3. Shopping Cart Section                                  */}
                {/* ========================================================= */}
                <div className="contents lg:flex lg:w-[560px] xl:w-[580px] lg:flex-col lg:gap-[18px] box-border lg:overflow-y-auto lg:h-[calc(100vh-90px)] lg:pr-2.5 [scrollbar-width:thin] lg:pb-8 shrink-0">
                  
                  {/* 1. Delivery Address Container */}
                  <div className="order-1 md:order-none shrink-0 rounded-[16px] bg-[#FFFFFF] border border-[#EAEAEA] p-3.5 sm:p-4.5 shadow-[0_4px_16px_rgba(0,0,0,0.035)] font-['Plus_Jakarta_Sans',sans-serif]">
                    {/* Top Row: Label + Change Button */}
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11.5px] font-semibold text-[#64748B] uppercase tracking-wider">
                        {t('Deliver to', 'डिलीवरी पता')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCheckoutStep('address')}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[8px] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] text-[12px] font-semibold text-[#334155] hover:text-[#0F172A] transition-all cursor-pointer shadow-2xs"
                      >
                        <Edit3 className="w-3 h-3 text-[#64748B]" />
                        <span>{t('Change', 'बदलें')}</span>
                      </button>
                    </div>

                    {/* Middle Row: Name + Home Badge */}
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[15px] font-semibold text-[#0F172A]">
                        {activeAddress?.fullName || 'Yash Patidar'}
                      </span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] text-[#475569] text-[11px] font-medium tracking-wide">
                        {activeAddress?.label ? (activeAddress.label.charAt(0).toUpperCase() + activeAddress.label.slice(1).toLowerCase()) : 'Home'}
                      </span>
                    </div>

                    {/* Bottom Row: Clean Address */}
                    <p className="text-[13px] font-normal text-[#64748B] leading-relaxed">
                      {formatFullAddress(activeAddress)}
                    </p>
                  </div>

                  {/* 1.5 Mantra Siddhi (Vedic Energization) Add-On Section */}
                  <div
                    onClick={() => setMantraSiddhi((prev) => !prev)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setMantraSiddhi((prev) => !prev);
                      }
                    }}
                    className={`shrink-0 shine shine-loop-3s rounded-[16px] p-4 sm:p-5 border transition-all cursor-pointer font-['Plus_Jakarta_Sans',sans-serif] select-none ${
                      mantraSiddhi
                        ? 'bg-[#FFF9EC] border-[#D49B2A] shadow-[0_4px_16px_rgba(212,155,42,0.12)]'
                        : 'bg-[#FFFDF9] border-[#E7D8C4] hover:border-[#D49B2A]/70 shadow-[0_4px_16px_rgba(0,0,0,0.035)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            mantraSiddhi
                              ? 'bg-[#79243b] border-[#79243b] text-[#F5C252]'
                              : 'bg-white border-[#CBD5E1] text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[14.5px] font-semibold text-[#111827]">
                              {t('Mantra Siddhi (Vedic Energization)', 'मंत्र सिद्धि (वैदिक प्राण-प्रतिष्ठा)')}
                            </span>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#79243b] border border-[#F5C252] shadow-[0_0_8px_rgba(245,194,82,0.3)] text-[10.5px] font-bold tracking-wide uppercase">
                              <span className="text-shiny-gold">{t('Sacred Add-on', 'विशेष अनुष्ठान')}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 font-bold text-[14px] text-[#79243b] tabular-nums">
                        +₹{MANTRA_SIDDHI_FEE}
                      </span>
                    </div>
                  </div>

                  {/* 2. Order Summary Container */}
                  <div className="order-3 md:order-none shrink-0 rounded-[16px] bg-[#FFFFFF] border border-[#EAEAEA] p-3.5 sm:p-5 shadow-[0_4px_16px_rgba(0,0,0,0.035)] font-['Plus_Jakarta_Sans',sans-serif] w-full">
                    {/* Heading: Order Summary */}
                    <div className="flex items-center justify-between mb-3.5">
                      <h2 className="text-[17px] sm:text-[18px] font-semibold text-[#111827] tracking-tight leading-tight">
                        {t('Order Summary', 'ऑर्डर सारांश')}
                      </h2>
                      <span className="text-[12px] font-medium text-[#64748B]">
                        {items.length > 0 ? items.length : 1} {items.length === 1 ? t('item', 'सामग्री') : t('items', 'सामग्रियां')}
                      </span>
                    </div>

                    {/* Pricing rows */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-[13.5px]">
                        <span className="font-normal text-[#64748B]">{t('Item Subtotal', 'सामग्री मूल्य')}</span>
                        <span className="font-semibold text-[#0F172A] tabular-nums">₹{subtotal.toLocaleString('en-IN')}</span>
                      </div>

                      <div className="flex items-center justify-between text-[13.5px]">
                        <span className="font-normal text-[#64748B]">{t('Express Shipping', 'एक्सप्रेस डिलीवरी')}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] text-[#94A3B8] line-through font-normal tabular-nums">
                            ₹99
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#ECFDF5] text-[#059669] text-[11px] font-bold tracking-wide uppercase border border-[#A7F3D0]">
                            {t('FREE', 'निःशुल्क')}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[13.5px]">
                        <span className="font-normal text-[#64748B]">{t('Estimated Taxes', 'अनुमानित कर')}</span>
                        <span className="font-semibold text-[#0F172A] tabular-nums">₹0.00</span>
                      </div>

                      {appliedCoupon && (
                        <div className="flex items-center justify-between text-[13.5px]">
                          <span className="font-medium text-[#059669]">{t('Coupon Discount', 'कूपन छूट')}</span>
                          <span className="font-bold text-[#059669] tabular-nums">-₹{appliedCoupon.discount.toLocaleString('en-IN')}</span>
                        </div>
                      )}

                      {mantraSiddhi && (
                        <div className="flex items-center justify-between text-[13.5px]">
                          <span className="font-medium text-[#79243b]">
                            {t('Mantra Siddhi (Vedic Energization)', 'मंत्र सिद्धि शुल्क')}
                          </span>
                          <span className="font-semibold text-[#79243b] tabular-nums">
                            +₹{MANTRA_SIDDHI_FEE.toLocaleString('en-IN')}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Total Payable Row */}
                    <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] flex items-center justify-between">
                      <div>
                        <span className="text-[15px] sm:text-[16px] font-semibold text-[#111827] block leading-tight">
                          {t('Total Payable', 'कुल देय राशि')}
                        </span>
                        <span className="text-[11px] font-normal text-[#64748B] mt-0.5 block">
                          {t('Inclusive of all taxes', 'सभी कर सहित')}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[21px] sm:text-[22px] font-bold text-[#111827] tracking-tight tabular-nums leading-none">
                          ₹{orderTotal.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    {/* Vertical Trust Information */}
                    <div className="mt-3.5 pt-3.5 border-t border-[#F1F5F9] space-y-2">
                      <div className="flex items-center gap-[9px]">
                        <Lock className="w-4 h-4 text-[#5B5B65] stroke-[1.8] shrink-0" />
                        <span className="text-[13px] font-normal text-[#5B5B65] leading-[18px]">
                          {t('Tamper-Proof Sanctum Seal', 'सुरक्षित वैदिक सील')}
                        </span>
                      </div>
                      <div className="flex items-center gap-[9px]">
                        <CheckCircle2 className="w-4 h-4 text-[#008A45] stroke-[1.8] shrink-0" />
                        <span className="text-[13px] font-normal text-[#5B5B65] leading-[18px]">
                          {t('Transit Damage 100% Insured', 'पूर्ण ट्रांजिट बीमा सुरक्षा')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 3. Shopping Cart Section */}
                  <div className="order-4 md:order-none shrink-0 space-y-2.5 font-['Plus_Jakarta_Sans',sans-serif]">
                    {/* Heading: Shopping Cart (count) (sign removed) */}
                    <div>
                      <h2 className="text-[17px] sm:text-[18px] font-semibold text-[#111827] tracking-tight leading-tight">
                        {t('Shopping Cart', 'शॉपिंग कार्ट')}{' '}
                        <span className="text-[#86143E] font-medium">({items.length > 0 ? items.length : 1})</span>
                      </h2>
                    </div>

                    {/* Product Container */}
                    <div className="rounded-[16px] bg-[#FFFFFF] border border-[#EAEAEA] p-4 sm:p-4.5 shadow-[0_4px_16px_rgba(0,0,0,0.035)] divide-y divide-[#F1F5F9]">
                      {(items.length > 0 ? items : [{
                        id: 'demo-item',
                        name: 'Black Tourmaline Bracelet',
                        price: 1499,
                        quantity: 1,
                        image: '/services/consultation.jpg'
                      }]).map((item, idx) => (
                        <div key={item.id || idx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3.5">
                          {/* Left: Product Image & Details */}
                          <div className="flex items-center gap-3.5 min-w-0">
                            {/* Product Image: 80px x 80px framed nicely */}
                            <div className="w-[76px] h-[76px] sm:w-[80px] sm:h-[80px] rounded-[12px] bg-stone-50 border border-stone-200/70 p-1 overflow-hidden shrink-0 shadow-2xs">
                              <img
                                src={item.image || '/services/consultation.jpg'}
                                alt={item.name || 'Sacred Item'}
                                className="w-full h-full object-cover rounded-[8px]"
                              />
                            </div>

                            {/* Middle: Name, consecration tagline, quantity */}
                            <div className="min-w-0 space-y-1">
                              <h3 className="text-[15px] font-semibold text-[#0F172A] leading-snug truncate">
                                {item.name ? formatTitleCase(item.name) : 'Sulemani Hakik Bracelet'}
                              </h3>
                              
                              <div className="flex items-center gap-1.5 text-[12px] font-normal text-[#64748B]">
                                <span className="truncate">{t('Authentic Sanctum Consecrated', 'वैदिक प्रतिष्ठा द्वारा अभिमंत्रित')}</span>
                              </div>

                              <div className="pt-0.5">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#F1F5F9] border border-[#E2E8F0] text-[11.5px] font-medium text-[#475569]">
                                  Qty: {item.quantity || 1}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Right: Price */}
                          <div className="text-right shrink-0">
                            <div className="text-[16px] sm:text-[17px] font-bold text-[#0F172A] tabular-nums tracking-tight">
                              ₹{(item.price * (item.quantity || 1)).toLocaleString('en-IN')}
                            </div>
                            {(item.quantity || 1) > 1 && (
                              <div className="text-[11.5px] text-[#64748B] font-normal tabular-nums mt-0.5">
                                ₹{item.price.toLocaleString('en-IN')} each
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* ========================================================= */}
                {/* RIGHT COLUMN: ~380-400px - Static Paytm UPI Payment Container */}
                {/* Fits 100% in first viewport, Confirm button always visible*/}
                {/* ========================================================= */}
                <div id="checkout-qr-section" className="order-2 md:order-none scroll-mt-[72px] w-full lg:w-[350px] xl:w-[360px] shrink-0 box-border">
                  <div className="rounded-[16px] bg-[#FFFFFF] border border-[#EAEAEA] p-3.5 sm:p-4 shadow-[0_4px_16px_rgba(0,0,0,0.035)] text-center flex flex-col items-center font-['Plus_Jakarta_Sans',sans-serif] w-full">
                  
                    {/* Submission Error Banner */}
                    {checkoutError && (
                      <div className="w-full p-2.5 rounded-[10px] bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-2 shadow-2xs text-left mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                          <span className="truncate"><strong>Submission Error:</strong> {checkoutError}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCheckoutError(null)}
                          className="text-rose-500 hover:text-rose-700 text-xs font-bold px-1"
                        >
                          ✕
                        </button>
                      </div>
                    )}

                    {/* Heading: Scan QR and Pay (Exact font matching image) */}
                    <h3 className="text-[17px] sm:text-[18px] font-bold text-[#0F172A] tracking-[-0.01em] text-center mb-2 leading-tight">
                      {t('Scan QR and Pay', 'QR स्कैन करें और भुगतान करें')}
                    </h3>

                    {/* Card Container (Light blue border, soft gradient, rounded 18px matching image) */}
                    <div className="w-full rounded-[18px] bg-gradient-to-b from-[#FFFFFF] to-[#F8FBFF] border border-[#DCE8FA] p-3 sm:p-3.5 flex flex-col items-center shadow-xs">
                      {/* AMOUNT label */}
                      <span className="text-[10px] font-semibold text-[#64748B] tracking-[0.1em] uppercase mb-0.5">
                        {t('AMOUNT', 'राशि')}
                      </span>

                      {/* Amount */}
                      <div className="text-[20px] sm:text-[21px] font-bold text-[#0F172A] tracking-tight mb-2.5 leading-none">
                        ₹{(orderTotal > 0 ? orderTotal : 1499).toLocaleString('en-IN')}
                      </div>

                      {/* QR Code Container - Compact & crisp */}
                      <div className="w-[130px] h-[130px] sm:w-[135px] sm:h-[135px] p-1.5 bg-white rounded-lg shadow-2xs flex items-center justify-center overflow-hidden mb-2.5">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=6&data=${encodeURIComponent(
                            `upi://pay?pa=astrovd@okhdfcbank&pn=AstroVD%20Sacred%20Vedic&am=${orderTotal > 0 ? orderTotal : 1499}&cu=INR&tn=Order%20${encodeURIComponent(
                              items[0]?.name ? formatTitleCase(items[0].name) : 'Vedic'
                            )}`
                          )}`}
                          alt="Scan QR and Pay"
                          width={130}
                          height={130}
                          className="w-full h-full object-contain select-none pointer-events-none"
                        />
                      </div>

                      {/* 4 UPI App Icons Row with Generous Spacing and Realistic Brand Badges */}
                      <div className="flex items-center justify-center gap-3.5 mb-2">
                        {/* 1. Google Pay: Crisp white tile with official 4-color emblem */}
                        <div className="w-7 h-7 rounded-[7px] bg-white border border-[#E2E8F0] shadow-2xs flex items-center justify-center p-1 shrink-0 select-none hover:shadow-xs transition-shadow" title="Google Pay">
                          <img src="/images/payments/gpay.svg" alt="Google Pay" width={22} height={22} className="w-full h-full object-contain" />
                        </div>

                        {/* 2. PhonePe: Official purple circle with vector 'पे' */}
                        <div className="w-7 h-7 rounded-full bg-[#5F259F] shadow-2xs flex items-center justify-center shrink-0 select-none overflow-hidden hover:shadow-xs transition-shadow" title="PhonePe">
                          <img src="/images/payments/phonepe.svg" alt="PhonePe" width={28} height={28} className="w-full h-full object-contain" />
                        </div>

                        {/* 3. Paytm: Crisp white tile with official Paytm vector mark */}
                        <div className="w-7 h-7 rounded-[7px] bg-white border border-[#E2E8F0] shadow-2xs flex items-center justify-center p-1 shrink-0 select-none hover:shadow-xs transition-shadow" title="Paytm">
                          <img src="/images/payments/paytm.svg" alt="Paytm" width={24} height={12} className="w-full h-full object-contain" />
                        </div>

                        {/* 4. BHIM / UPI: Crisp white tile with official NPCI UPI vector */}
                        <div className="w-7 h-7 rounded-[7px] bg-white border border-[#E2E8F0] shadow-2xs flex items-center justify-center p-1 shrink-0 select-none hover:shadow-xs transition-shadow" title="BHIM UPI">
                          <img src="/images/payments/upi.svg" alt="BHIM UPI" width={24} height={12} className="w-full h-full object-contain" />
                        </div>
                      </div>
                      {/* or any other UPI app text */}
                      <p className="text-[11px] sm:text-[11.5px] font-normal text-[#64748B] text-center">
                        {t('or any other UPI app', 'या कोई भी अन्य UPI ऐप')}
                      </p>
                    </div>

                    {/* UPI ID Row with Copy */}
                    <div className="w-full rounded-[8px] bg-[#EFF7FD] border border-[#D3E7F5] px-2.5 py-1.5 flex items-center justify-between mt-2.5 mb-2">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="text-[11px] sm:text-[11.5px] font-normal text-[#747480] shrink-0">
                          UPI ID:
                        </span>
                        <span className="text-[11px] sm:text-[11.5px] font-semibold text-[#123B79] select-all truncate">
                          astrovd@okhdfcbank
                        </span>
                      </div>

                      <div className="h-3 w-px bg-[#D3E7F5] shrink-0 mx-1.5" />

                      <button
                        type="button"
                        onClick={() => {
                          if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
                            navigator.clipboard.writeText('astrovd@okhdfcbank');
                            setCopiedUpi(true);
                            setTimeout(() => setCopiedUpi(false), 2000);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[11px] sm:text-[11.5px] font-medium text-[#009FCE] hover:text-[#0087b0] transition-colors cursor-pointer shrink-0"
                        title={t('Copy UPI ID', 'UPI आईडी कॉपी करें')}
                      >
                        {copiedUpi ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600 stroke-[2]" />
                            <span className="text-emerald-600 font-medium">{t('Copied!', 'कॉपी हुआ!')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-[#009FCE] stroke-[1.8]" />
                            <span>{t('Copy', 'कॉपी')}</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Confirm Button */}
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => {
                        setCheckoutError(null);
                        setIsPaymentConfirmModalOpen(true);
                      }}
                      className="w-full h-[38px] sm:h-[40px] px-4 rounded-[8px] bg-[#069ECA] hover:bg-[#0589af] active:bg-[#047798] text-white font-semibold text-[14px] flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mb-1.5"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-white" />
                          <span>{t('Processing...', 'प्रक्रिया जारी है...')}</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4 text-white stroke-[2.2]" />
                          <span>{t('Confirm', 'पुष्टि करें')}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-white stroke-[2.2]" />
                        </>
                      )}
                    </button>

                    {/* Footer: Secure UPI payment */}
                    <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-[#747480]">
                      <ShieldCheck className="w-3 h-3 text-[#747480] stroke-[1.8]" />
                      <span>{t('Secure UPI payment', 'सुरक्षित UPI भुगतान')}</span>
                    </div>

                  </div>
                </div>

              </div>
            </div>
          )}
        </div>
      )}

      {/* Payment Confirmation Modal (Matches Service Booking Flow) */}
      {isPaymentConfirmModalOpen && (
        <div
          onWheel={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          onTouchMove={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4 bg-stone-900/65 backdrop-blur-xs overflow-hidden overscroll-none select-none pointer-events-auto"
        >
          <div className="relative w-full max-w-[92vw] sm:max-w-[460px] m-auto rounded-[22px] bg-[#FCFAF8] border border-[#E7DFDA] shadow-2xl p-5 sm:p-6 font-['Inter',sans-serif] text-center overflow-hidden transition-all pointer-events-auto">
            {/* Close Button */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsPaymentConfirmModalOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Close"
              title={t('Close', 'बंद करें')}
            >
              <X className="w-4.5 h-4.5 text-stone-600" />
            </button>

            {/* Warning Icon (Clean Soft Plum) */}
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#FDF2F4] border border-[#FADCE2] flex items-center justify-center mx-auto mb-2.5 shadow-2xs">
              <AlertTriangle className="w-5.5 h-5.5 text-[#64143B] stroke-[2]" />
            </div>

            {/* Heading & Subtitle */}
            <h3 className="text-[19px] sm:text-[21px] font-bold text-[#64143B] leading-snug tracking-tight">
              {t('Confirm Your Payment & Order', 'भुगतान एवं ऑर्डर की पुष्टि करें')}
            </h3>
            <p className="text-[12.5px] sm:text-[13px] font-medium text-[#77727A] mt-1">
              {t(
                'Please verify your UPI payment before placing your order.',
                'कृपया अपना ऑर्डर कन्फर्म करने से पहले अपना UPI भुगतान सत्यापित करें।'
              )}
            </p>

            {/* Clean Payment Verification Notice (No golden border) */}
            <div className="my-3.5 p-3.5 rounded-xl bg-[#F8F6F4] border border-[#E6DFDA] text-left">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#64143B] shrink-0 mt-0.5" />
                <p className="text-[12px] sm:text-[12.5px] text-[#4A4448] font-medium leading-relaxed">
                  {t(
                    'Please confirm only after completing your UPI payment. Your order is confirmed once payment is verified.',
                    'कृपया अपना UPI भुगतान पूर्ण करने के बाद ही पुष्टि करें। भुगतान सत्यापित होने पर आपका ऑर्डर कन्फर्म हो जाएगा।'
                  )}
                </p>
              </div>
            </div>

            {/* Dynamic Order Summary Panel */}
            <div className="rounded-xl bg-white border border-[#EBE3DE] p-3.5 sm:p-4 my-3.5 space-y-2 text-left shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[12.5px] sm:text-[13px] font-medium text-[#77727A] shrink-0">
                  {t('Items', 'सामग्री')}
                </span>
                {(() => {
                  const fullItemsText =
                    items.length > 0
                      ? items.map((it) => `${formatTitleCase(it.name)} (×${it.quantity || 1})`).join(', ')
                      : 'Sacred Consecrated Product';
                  const words = fullItemsText.trim().split(/\s+/);
                  const displayItemsText = words.length > 4 ? `${words.slice(0, 4).join(' ')}...` : fullItemsText;
                  return (
                    <span
                      className="text-[13px] sm:text-[13.5px] font-semibold text-[#29252A] text-right"
                      title={fullItemsText}
                    >
                      {displayItemsText}
                    </span>
                  );
                })()}
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] sm:text-[13px] font-medium text-[#77727A] shrink-0">
                  {t('Deliver To', 'डिलीवरी पता')}
                </span>
                <span className="text-[13px] sm:text-[13.5px] font-semibold text-[#64143B] text-right truncate max-w-[230px]">
                  {activeAddress?.fullName || 'Yash Patidar'} • {activeAddress?.city || 'Narayangarh'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] sm:text-[13px] font-medium text-[#77727A] shrink-0">
                  {t('Payment Method', 'भुगतान माध्यम')}
                </span>
                <span className="text-[13px] sm:text-[13.5px] font-medium text-[#29252A] text-right">
                  Paytm UPI
                </span>
              </div>

              <div className="border-t border-[#F0EAE6] my-1" />

              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] sm:text-[13.5px] font-medium text-[#77727A] shrink-0">
                  {t('Total Payable', 'कुल देय राशि')}
                </span>
                <span className="text-[16px] sm:text-[17px] font-bold text-[#002970] text-right">
                  ₹{(orderTotal > 0 ? orderTotal : 4999).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Error Banner inside Modal */}
            {checkoutError && (
              <div className="p-2.5 mb-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-[13px] flex items-start gap-2 text-left">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span>{checkoutError}</span>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsPaymentConfirmModalOpen(false)}
                className="w-full sm:w-1/2 py-2.5 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-semibold text-xs sm:text-sm transition-all disabled:opacity-50 cursor-pointer"
              >
                {t('No, Cancel', 'नहीं, रद्द करें')}
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleCompleteOrder}
                className={`shine shine-md shine-light w-full sm:w-1/2 py-2.5 px-3 rounded-xl bg-[#05B8E5] hover:bg-[#04A3CB] active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer ${isSubmitting ? 'shine--loading' : ''}`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    <span>{t('Confirming...', 'पुष्टि हो रही है...')}</span>
                  </>
                ) : (
                  <span>{t('Yes, I Have Paid & Confirm', 'हाँ, भुगतान हो गया है')}</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

{/* Floating Order Confirmation Notification */}
      {orderNotification?.show && (
        <aside
          aria-label="Order Confirmation Notification"
          className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-[100] max-w-md w-[calc(100vw-3rem)] animate-in fade-in slide-in-from-bottom-5 duration-300 shadow-2xl rounded-2xl overflow-hidden border border-amber-500/40 bg-[#2A1810] text-[#FAF7F2]"
        >
          <div className="relative p-4 sm:p-5 flex items-start gap-3.5">
            <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-gradient-to-b from-amber-400 via-amber-500 to-amber-700" />
            
            <div className="w-10 h-10 rounded-full bg-emerald-950/90 border border-emerald-500/60 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
              <CheckCircle2 className="w-5 h-5" />
            </div>

            <div className="flex-1 pr-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-800/80">
                  Order Confirmed
                </span>
                <span className="text-xs font-mono text-amber-200 font-bold">
                  {orderNotification.orderNumber.startsWith('#') ? orderNotification.orderNumber : `#${orderNotification.orderNumber}`}
                </span>
              </div>
              <h4 className="font-serif font-bold text-sm sm:text-base text-white mt-1">
                Order Saved to Dashboard!
              </h4>
              <p className="text-xs text-[#D8CEBF] mt-0.5 leading-relaxed">
                Consecration rites initiated for {orderNotification.itemsCount} sacred {orderNotification.itemsCount === 1 ? 'item' : 'items'} (₹ {orderNotification.amount.toLocaleString('en-IN')}).
              </p>

              <div className="mt-3 flex items-center gap-3">
                <Link
                  href="/dashboard?tab=orders"
                  className="shine shine-sm shine-light px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-[#2A1810] font-bold text-xs shadow-sm transition-all flex items-center gap-1.5"
                >
                  <span>Open Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setOrderNotification(null)}
                  className="text-xs text-stone-300 hover:text-white transition-colors cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOrderNotification(null)}
              className="text-stone-400 hover:text-white transition-colors p-1 -mr-1 -mt-1 cursor-pointer"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </aside>
      )}

      {/* Mobile Sticky Checkout Bar (hidden when Order Summary is in view or cart is empty) */}
      {currentStep === 1 && items.length > 0 && !isOrderSummaryInView && (
        <div
          className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white border-t border-[#ECE5DC] shadow-[0_-4px_20px_rgba(42,24,16,0.08)] px-4 flex items-center justify-between gap-3"
          style={{
            height: 'calc(64px + env(safe-area-inset-bottom))',
            paddingBottom: 'env(safe-area-inset-bottom)',
          }}
        >
          <div className="min-w-0">
            <span className="text-[11px] text-[#786C60] block leading-tight">
              {t('Total payable', 'कुल देय राशि')}
            </span>
            <span className="text-[17px] font-bold text-[#2A1810] tabular-nums">
              ₹{orderTotal.toLocaleString('en-IN')}
            </span>
          </div>
          <button
            type="button"
            onClick={handleProceedToPayment}
            className="shine shine-md h-11 px-5 rounded-full bg-[#79243b] border-[1.5px] border-[#F5C252] text-[#F5C252] font-bold text-sm shadow-[0_0_10px_rgba(245,194,82,0.35)] flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
          >
            <span className="text-shiny-gold">{t('Checkout', 'चेकआउट')}</span>
          </button>
        </div>
      )}

      {currentStep !== 3 ? (
        <Footer />
      ) : (
        <footer className="w-full py-2.5 border-t border-[#ECE5DC] text-center text-[11px] text-[#8C8075] bg-[#FAF7F2] shrink-0">
          © {new Date().getFullYear()} AstroVD. Consecrated Vedic Sanctum. All sacred rights reserved.
        </footer>
      )}
    </div>
  );
}
