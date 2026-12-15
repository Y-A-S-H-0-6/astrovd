'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useLanguage } from '../../context/LanguageContext';
import { useSocketEvent } from '../../context/SocketContext';
import { getAuthToken, getStoredUser, performLogout } from '../../lib/auth';
import { AuthModal } from '../../components/AuthModal';
import { useScrollLock } from '../../lib/scrollLock';
import {
  Home,
  ArrowLeft,
  Calendar,
  Package,
  Compass,
  Settings,
  Search,
  Bell,
  Menu,
  X,
  LogOut,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  Lock,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';

import { UserProfile, WalletData, Transaction, DashboardTab, getUserInitials } from './types';
import { formatGoogleMeetLink, getCombinedOrders, getCombinedBookings } from './utils';

import DashboardOverviewTab from './components/DashboardOverviewTab';
import DashboardBookingsTab from './components/DashboardBookingsTab';
import DashboardOrdersTab from './components/DashboardOrdersTab';
import DashboardSettingsTab from './components/DashboardSettingsTab';

export default function DashboardPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();

  // Tab State
  const [activeTab, setActiveTab] = useState<DashboardTab>(() => {
    if (typeof window !== 'undefined') {
      try {
        const search = new URLSearchParams(window.location.search);
        const tabParam = (search.get('tab') || localStorage.getItem('astrovd_dashboard_active_tab')) as DashboardTab | null;
        if (tabParam && ['overview', 'consultations', 'orders', 'settings'].includes(tabParam)) {
          return tabParam;
        }
      } catch (e) {}
    }
    return 'overview';
  });

  const switchDashboardTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('astrovd_dashboard_active_tab', tab);
        const url = new URL(window.location.href);
        url.searchParams.set('tab', tab);
        window.history.replaceState(window.history.state, '', url.toString());
      } catch (e) {}
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const validTabs: DashboardTab[] = ['overview', 'consultations', 'orders', 'settings'];

    const syncTabFromUrl = () => {
      try {
        const search = new URLSearchParams(window.location.search);
        const tabParam = search.get('tab') as DashboardTab | null;
        if (tabParam && validTabs.includes(tabParam)) {
          setActiveTab(tabParam);
          localStorage.setItem('astrovd_dashboard_active_tab', tabParam);
        }
      } catch {}
    };

    const handleTabEvent = (e: Event) => {
      const targetTab = (e as CustomEvent<string>).detail as DashboardTab | undefined;
      if (targetTab && validTabs.includes(targetTab)) {
        switchDashboardTab(targetTab);
      }
    };

    window.addEventListener('popstate', syncTabFromUrl);
    window.addEventListener('astro-tab-change', handleTabEvent);
    return () => {
      window.removeEventListener('popstate', syncTabFromUrl);
      window.removeEventListener('astro-tab-change', handleTabEvent);
    };
  }, []);

  // Core Data States
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  // Customer Orders Pagination State
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersTotalRecords, setOrdersTotalRecords] = useState(0);
  const [ordersTotalPages, setOrdersTotalPages] = useState(1);
  const [ordersHasNextPage, setOrdersHasNextPage] = useState(false);
  const [ordersHasPrevPage, setOrdersHasPrevPage] = useState(false);

  // Customer Bookings Pagination State
  const [bookingsPage, setBookingsPage] = useState(1);
  const [bookingsTotalRecords, setBookingsTotalRecords] = useState(0);
  const [bookingsTotalPages, setBookingsTotalPages] = useState(1);
  const [bookingsHasNextPage, setBookingsHasNextPage] = useState(false);
  const [bookingsHasPrevPage, setBookingsHasPrevPage] = useState(false);

  // Customer Wallet Transactions Pagination State
  const [txPage, setTxPage] = useState(1);
  const [txTotalRecords, setTxTotalRecords] = useState(0);
  const [txTotalPages, setTxTotalPages] = useState(1);
  const [txHasNextPage, setTxHasNextPage] = useState(false);
  const [txHasPrevPage, setTxHasPrevPage] = useState(false);

  // Loading States
  const [loading, setLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(false);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Modals & UI States
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  // Lock body scroll and prevent background scroll chaining for dashboard overlays
  useScrollLock(mobileSidebarOpen);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobileSidebarOpen) setMobileSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileSidebarOpen]);


  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');
  const abortControllerRef = useRef<AbortController | null>(null);
  const notificationsPopoverRef = useRef<HTMLDivElement>(null);
  const notificationsScrollRef = useRef<HTMLDivElement>(null);

  // Isolate mousewheel scrolling strictly to the notifications scroll container and prevent page scroll
  useEffect(() => {
    if (!notificationsOpen) return;
    const popover = notificationsPopoverRef.current;
    const scrollEl = notificationsScrollRef.current;
    if (!popover || !scrollEl) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      scrollEl.scrollTop += e.deltaY;
    };

    popover.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      popover.removeEventListener('wheel', handleWheel);
    };
  }, [notificationsOpen]);

  const clearDashboardData = () => {
    setProfile(null);
    setWallet(null);
    setTransactions([]);
    setBookings([]);
    setOrders([]);
  };

  const loadDashboardData = useCallback(async (isSilent = false) => {
    const token = getAuthToken();
    const stored = getStoredUser();

    if (!token) {
      // Local fallback for guest order review & saved consultations
      let localOrders: any[] = [];
      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('astro_placed_orders');
          if (raw) localOrders = JSON.parse(raw);
        } catch (e) {}
      }

      setBookings(getCombinedBookings([]));
      setOrders(getCombinedOrders(localOrders));

      if (stored) {
        setProfile(stored);
      } else if (localOrders && localOrders.length > 0) {
        setProfile({
          id: 'guest-seeker',
          name: localOrders[0]?.shippingAddress?.recipient || 'Valued Seeker',
          email: 'seeker@astrovd.com',
          role: 'USER',
          status: 'ACTIVE',
          walletBalance: 0,
          createdAt: new Date().toISOString(),
        });
      }
      setLoading(false);
      setBookingsLoading(false);
      setOrdersLoading(false);
      return;
    }

    // Cancel any previous in-flight dashboard fetch to prevent duplicate requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const ac = new AbortController();
    abortControllerRef.current = ac;

    if (!isSilent) {
      setLoading(true);
      setBookingsLoading(true);
      setOrdersLoading(true);
      setTxLoading(true);
    }

    try {
      const headers = { Authorization: `Bearer ${token}` };

      // Parallel data fetching for instant response across all widgets
      const [userSettled, walletSettled, txSettled, bookingsSettled, ordersSettled] = await Promise.allSettled([
        fetch(`${backendUrl}/api/users/me`, { headers, signal: ac.signal }),
        fetch(`${backendUrl}/api/users/me/wallet`, { headers, signal: ac.signal }),
        fetch(`${backendUrl}/api/users/me/wallet/transactions?page=1&limit=20`, { headers, signal: ac.signal }),
        fetch(`${backendUrl}/api/appointments/my-bookings`, { headers, signal: ac.signal }),
        fetch(`${backendUrl}/api/orders/my-orders`, { headers, signal: ac.signal }),
      ]);

      // 1. User Profile
      if (userSettled.status === 'fulfilled' && userSettled.value.ok) {
        try {
          const uData = await userSettled.value.json();
          const u = uData.user || uData;
          setProfile(u);
        } catch (e) {
          if (stored) setProfile(stored);
        }
      } else if (stored) {
        setProfile(stored);
      }

      // 2. Wallet Balance
      if (walletSettled.status === 'fulfilled' && walletSettled.value.ok) {
        try {
          const wData = await walletSettled.value.json();
          setWallet(wData);
        } catch (e) {}
      }

      // 3. Transactions
      if (txSettled.status === 'fulfilled' && txSettled.value.ok) {
        try {
          const txData = await txSettled.value.json();
          const list = txData.transactions || [];
          setTransactions(list);
          setTxPage(txData.currentPage || txData.page || 1);
          setTxTotalRecords(txData.totalRecords ?? txData.total ?? list.length);
          setTxTotalPages(txData.totalPages ?? 1);
          setTxHasNextPage(Boolean(txData.hasNextPage));
          setTxHasPrevPage(Boolean(txData.hasPreviousPage));
        } catch (e) {}
      }
      setTxLoading(false);

      // 4. Consultation Bookings
      if (bookingsSettled.status === 'fulfilled' && bookingsSettled.value.ok) {
        try {
          const bData = await bookingsSettled.value.json();
          const list = Array.isArray(bData) ? bData : (bData.bookings || []);
          setBookings(getCombinedBookings(list));
          setBookingsPage(bData.currentPage || 1);
          setBookingsTotalRecords(bData.totalRecords ?? (Array.isArray(bData) ? bData.length : (bData.bookings?.length || 0)));
          setBookingsTotalPages(bData.totalPages ?? 1);
          setBookingsHasNextPage(Boolean(bData.hasNextPage));
          setBookingsHasPrevPage(Boolean(bData.hasPreviousPage));
        } catch (e) {
          setBookings(getCombinedBookings([]));
        }
      } else {
        try {
          const altRes = await fetch(`${backendUrl}/api/appointments/my-bookings`, { headers });
          if (altRes.ok) {
            const bData = await altRes.json();
            const list = Array.isArray(bData) ? bData : (bData.bookings || []);
            setBookings(getCombinedBookings(list));
          } else {
            setBookings(getCombinedBookings([]));
          }
        } catch (e) {
          setBookings(getCombinedBookings([]));
        }
      }
      setBookingsLoading(false);

      // 5. Orders
      if (ordersSettled.status === 'fulfilled' && ordersSettled.value.ok) {
        try {
          const oData = await ordersSettled.value.json();
          const backendOrders = Array.isArray(oData) ? oData : (oData.orders || []);
          setOrders(getCombinedOrders(backendOrders));
          setOrdersPage(oData.currentPage || 1);
          setOrdersTotalRecords(oData.totalRecords ?? (Array.isArray(oData) ? oData.length : (oData.orders?.length || 0)));
          setOrdersTotalPages(oData.totalPages ?? 1);
          setOrdersHasNextPage(Boolean(oData.hasNextPage));
          setOrdersHasPrevPage(Boolean(oData.hasPreviousPage));
        } catch (e) {
          setOrders(getCombinedOrders([]));
        }
      } else {
        try {
          const altRes = await fetch(`${backendUrl}/api/orders/my-orders`, { headers });
          if (altRes.ok) {
            const oData = await altRes.json();
            const backendOrders = Array.isArray(oData) ? oData : (oData.orders || []);
            setOrders(getCombinedOrders(backendOrders));
          } else {
            setOrders(getCombinedOrders([]));
          }
        } catch (e) {
          setOrders(getCombinedOrders([]));
        }
      }
      setOrdersLoading(false);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
      setBookingsLoading(false);
      setOrdersLoading(false);
      setTxLoading(false);
    }
  }, [backendUrl]);

  const fetchCustomerOrders = useCallback(async (targetPage = 1) => {
    const token = getAuthToken();
    if (!token) return;
    setOrdersLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const res = await fetch(`${backendUrl}/api/orders/my-orders?page=${targetPage}&limit=10`, { headers });
      if (res.ok) {
        const oData = await res.json();
        const backendOrders = Array.isArray(oData) ? oData : (oData.orders || []);
        setOrders(getCombinedOrders(backendOrders));
        setOrdersPage(oData.currentPage || targetPage);
        setOrdersTotalRecords(oData.totalRecords ?? (Array.isArray(oData) ? oData.length : (oData.orders?.length || 0)));
        setOrdersTotalPages(oData.totalPages ?? 1);
        setOrdersHasNextPage(Boolean(oData.hasNextPage));
        setOrdersHasPrevPage(Boolean(oData.hasPreviousPage));
      }
    } catch (e) {
      console.error('Error fetching customer orders page:', e);
    } finally {
      setOrdersLoading(false);
    }
  }, [backendUrl]);

  const fetchCustomerBookings = useCallback(async (targetPage = 1) => {
    const token = getAuthToken();
    if (!token) return;
    setBookingsLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const res = await fetch(`${backendUrl}/api/appointments/my-bookings?page=${targetPage}&limit=10`, { headers });
      if (res.ok) {
        const bData = await res.json();
        const list = Array.isArray(bData) ? bData : (bData.bookings || []);
        setBookings(getCombinedBookings(list));
        setBookingsPage(bData.currentPage || targetPage);
        setBookingsTotalRecords(bData.totalRecords ?? (Array.isArray(bData) ? bData.length : (bData.bookings?.length || 0)));
        setBookingsTotalPages(bData.totalPages ?? 1);
        setBookingsHasNextPage(Boolean(bData.hasNextPage));
        setBookingsHasPrevPage(Boolean(bData.hasPreviousPage));
      }
    } catch (e) {
      console.error('Error fetching customer bookings page:', e);
    } finally {
      setBookingsLoading(false);
    }
  }, [backendUrl]);

  const fetchCustomerTransactions = useCallback(async (targetPage = 1) => {
    const token = getAuthToken();
    if (!token) return;
    setTxLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const res = await fetch(`${backendUrl}/api/users/me/wallet/transactions?page=${targetPage}&limit=10`, { headers });
      if (res.ok) {
        const txData = await res.json();
        const list = txData.transactions || [];
        setTransactions(list);
        setTxPage(txData.currentPage || txData.page || targetPage);
        setTxTotalRecords(txData.totalRecords ?? txData.total ?? list.length);
        setTxTotalPages(txData.totalPages ?? 1);
        setTxHasNextPage(Boolean(txData.hasNextPage));
        setTxHasPrevPage(Boolean(txData.hasPreviousPage));
      }
    } catch (e) {
      console.error('Error fetching customer wallet transactions page:', e);
    } finally {
      setTxLoading(false);
    }
  }, [backendUrl]);

  useSocketEvent('orders:changed', () => {
    loadDashboardData(true);
  });

  useSocketEvent('bookings:changed', () => {
    loadDashboardData(true);
  });

  useEffect(() => {
    loadDashboardData();

    // Query string tab sync
    if (typeof window !== 'undefined') {
      const search = new URLSearchParams(window.location.search);
      const tabParam = search.get('tab') as DashboardTab | null;
      if (tabParam && ['overview', 'consultations', 'orders', 'settings'].includes(tabParam)) {
        setActiveTab(tabParam);
      }
    }

    let authDebounce: NodeJS.Timeout | null = null;
    const handleAuthChange = () => {
      if (authDebounce) clearTimeout(authDebounce);
      authDebounce = setTimeout(() => {
        const token = getAuthToken();
        if (!token) {
          clearDashboardData();
          router.replace('/login?redirect=/dashboard');
        } else {
          loadDashboardData();
        }
      }, 50);
    };

    window.addEventListener('astro-auth-change', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);

    // Live polling: auto-refresh dashboard data every 10 seconds so customer sees admin stage changes live
    const pollInterval = setInterval(() => {
      const token = getAuthToken();
      if (token) {
        loadDashboardData(true);
      }
    }, 10000);

    return () => {
      if (authDebounce) clearTimeout(authDebounce);
      if (abortControllerRef.current) abortControllerRef.current.abort();
      window.removeEventListener('astro-auth-change', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
      clearInterval(pollInterval);
    };
  }, [loadDashboardData, router]);

  const handleLogout = async () => {
    clearDashboardData();
    await performLogout({ notifyServer: true, redirectUrl: '/login' });
  };

  const handleUpdateProfile = async (updated: Partial<UserProfile>): Promise<boolean> => {
    const token = getAuthToken();
    if (!token) return false;

    try {
      const res = await fetch(`${backendUrl}/api/users/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updated),
      });

      if (res.ok) {
        const data = await res.json();
        setProfile(data.user);
        localStorage.setItem('astro_user', JSON.stringify(data.user));
        return true;
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  };


  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col text-[#3B1E22] selection:bg-amber-400">
      {/* Unauthenticated State */}
      {!loading && !profile && (
        <main className="max-w-xl mx-auto my-auto p-8 sm:p-12 text-center rounded-3xl bg-[#FFFDF9] border border-stone-200/80 shadow-xl space-y-6">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#5B0D15] to-[#7B121C] text-amber-200 flex items-center justify-center mx-auto shadow-md">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3B1E22]">
              {t('Sign In to Your Sanctuary Desk', 'साधक कक्ष में प्रवेश करें')}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed max-w-md mx-auto">
              {t(
                'Please sign in to manage your consultation bookings, access video consultation passes, and track orders.',
                'अपनी जन्म कुंडली देखने एवं परामर्श सत्रों में सम्मिलित होने हेतु लॉगिन करें।'
              )}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => setAuthModalOpen(true)}
              className="px-8 py-3 rounded-full bg-[#5B0D15] hover:bg-[#480a11] text-white font-bold text-xs shadow-lg shadow-rose-950/20 transition-all cursor-pointer"
            >
              {t('Sign In / Register', 'लॉगिन / पंजीकरण')}
            </button>
            <Link
              href="/"
              className="px-6 py-3 rounded-full border border-stone-300 bg-[#FFFDF9] hover:bg-stone-50 text-stone-700 font-semibold text-xs transition-all"
            >
              {t('Return Home', 'मुख्य पृष्ठ')}
            </Link>
          </div>
        </main>
      )}

      {/* Authenticated Dashboard: Sacred Seeker Portal */}
      {profile && (
        <div className="flex-1 flex min-h-screen relative bg-[#F5EFE6]">
          {/* ===================== 1. DESKTOP SIDEBAR (Admin-Styled Aesthetic) ===================== */}
          {/* ===================== 1. DESKTOP SIDEBAR (Unified Dark Plum Aesthetic) ===================== */}
          <aside
            data-lenis-prevent="true"
            onWheel={(e) => e.stopPropagation()}
            className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] hidden md:flex w-64 bg-gradient-to-b from-[#1E0A13] via-[#190810] to-[#13060C] text-stone-200 flex-col shrink-0 border-r border-white/10 select-none fixed top-0 bottom-0 left-0 z-30 h-screen overflow-hidden overscroll-contain"
          >
            {/* Top Logo Container */}
            <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#1B0912]">
              <Link
                href="/"
                title="Return to AstroVD Homepage"
                className="flex items-center gap-3 group transition-all w-full"
              >
                <div className="w-9.5 h-9.5 rounded-xl bg-gradient-to-br from-[#3D1426] to-[#230B16] border border-[#E5C168]/40 shadow-[0_0_16px_rgba(229,193,104,0.15)] flex items-center justify-center shrink-0 group-hover:border-[#E5C168]/70 group-hover:scale-105 transition-all">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="w-5 h-5 text-[#E5C168]"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" />
                  </svg>
                </div>
                <div className="min-w-0 flex flex-col">
                  <span className="font-serif text-[18px] font-bold tracking-wide text-white leading-none">
                    Astro<span className="text-[#E5C168]">VD</span>
                  </span>
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.22em] text-[#F2A88B]/90 mt-1 leading-none">
                    Portal
                  </span>
                </div>
              </Link>
            </div>

            {/* Nav Groups Container - fully scrollable matching Admin */}
            <div
              data-lenis-prevent="true"
              onWheel={(e) => e.stopPropagation()}
              className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6 overscroll-contain select-none admin-sidebar-scrollbar"
            >
              {/* Active Top Navigation: Dashboard */}
              <div>
                <button
                  type="button"
                  onClick={() => switchDashboardTab('overview')}
                  className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                    activeTab === 'overview'
                      ? 'bg-white/12 border-white/15 text-white shadow-sm'
                      : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                  }`}
                >
                  {activeTab === 'overview' && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                  )}
                  <Home className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${activeTab === 'overview' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                  <span>{t('Dashboard', 'डैशबोर्ड')}</span>
                </button>
              </div>

              {/* Group 1: BOOKINGS & ORDERS */}
              <div>
                <div className="px-3.5 mb-2 text-[10px] font-bold tracking-[0.14em] text-stone-500 uppercase">
                  {t('Bookings & Orders', 'बुकिंग्स एवं ऑर्डर्स')}
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => switchDashboardTab('consultations')}
                    className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                      activeTab === 'consultations'
                        ? 'bg-white/12 border-white/15 text-white shadow-sm'
                        : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                    }`}
                  >
                    {activeTab === 'consultations' && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                    )}
                    <Calendar className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${activeTab === 'consultations' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                    <span>{t('My Consultations', 'मेरे परामर्श')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => switchDashboardTab('orders')}
                    className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                      activeTab === 'orders'
                        ? 'bg-white/12 border-white/15 text-white shadow-sm'
                        : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                    }`}
                  >
                    {activeTab === 'orders' && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                    )}
                    <Package className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${activeTab === 'orders' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                    <span>{t('My Orders', 'मेरे ऑर्डर्स')}</span>
                  </button>
                </div>
              </div>

              {/* Group 2: PREFERENCES */}
              <div>
                <div className="px-3.5 mb-2 text-[10px] font-bold tracking-[0.14em] text-stone-500 uppercase">
                  {t('Preferences', 'सेटिंग्स')}
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => switchDashboardTab('settings')}
                    className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                      activeTab === 'settings'
                        ? 'bg-white/12 border-white/15 text-white shadow-sm'
                        : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                    }`}
                  >
                    {activeTab === 'settings' && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                    )}
                    <UserIcon className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${activeTab === 'settings' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                    <span>{t('Profile', 'प्रोफ़ाइल')}</span>
                  </button>
                </div>
              </div>
            </div>
          </aside>

          {/* ===================== 2. MOBILE SIDEBAR DRAWER ===================== */}
          {mobileSidebarOpen && (
            <div
              data-lenis-prevent="true"
              onWheel={(e) => e.stopPropagation()}
              className="font-['Plus_Jakarta_Sans',system-ui,sans-serif] fixed inset-0 z-50 md:hidden flex modal-backdrop-contain overscroll-contain"
            >
              <div
                onClick={() => setMobileSidebarOpen(false)}
                className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs modal-backdrop-contain"
              />
              <div className="relative w-64 max-w-[80vw] bg-white text-[#2C2420] flex flex-col h-full shadow-2xl z-10 modal-scroll-container border-r border-[#EAE4DC]">
                <div className="h-16 px-4 flex items-center justify-between border-b border-[#EAE4DC] bg-white">
                  <Link
                    href="/"
                    onClick={() => setMobileSidebarOpen(false)}
                    title="Return to AstroVD Homepage"
                    className="flex items-center gap-2 group transition-all"
                  >
                    <Image
                      src="/astro-vd-logo.png"
                      alt="AstroVD"
                      width={130}
                      height={32}
                      priority
                      className="h-7.5 w-auto object-contain hover:opacity-95 transition-opacity"
                    />
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#F6F3EE] text-[#5B0D15] border border-[#E5DDD3]">
                      Portal
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(false)}
                    className="p-1 text-[#8A7C75] hover:text-[#1C1513] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div data-lenis-prevent="true" className="flex-1 overflow-y-auto px-3.5 py-5 space-y-5 modal-scroll-container overscroll-contain">
                  <button
                    type="button"
                    onClick={() => {
                      switchDashboardTab('overview');
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[14px] font-semibold transition-all cursor-pointer ${
                      activeTab === 'overview'
                        ? 'bg-[#5B0D15] text-white shadow-sm'
                        : 'text-[#4A3F3A] hover:text-[#1C1513] hover:bg-[#F6F3EE]'
                    }`}
                  >
                    <Home className={`w-[18px] h-[18px] stroke-[1.85] shrink-0 ${activeTab === 'overview' ? 'text-[#F3C969]' : 'text-[#8A7C75]'}`} />
                    <span>{t('Dashboard', 'डैशबोर्ड')}</span>
                  </button>

                  <div>
                    <div className="px-3.5 mb-2 text-[10.5px] font-bold tracking-wider text-[#8A7C75] uppercase">
                      {t('Bookings & Orders', 'बुकिंग्स एवं ऑर्डर्स')}
                    </div>
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          switchDashboardTab('consultations');
                          setMobileSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[14px] font-semibold transition-all cursor-pointer ${
                          activeTab === 'consultations'
                            ? 'bg-[#5B0D15] text-white shadow-sm'
                            : 'text-[#4A3F3A] hover:text-[#1C1513] hover:bg-[#F6F3EE]'
                        }`}
                      >
                        <Calendar className={`w-[18px] h-[18px] stroke-[1.85] shrink-0 ${activeTab === 'consultations' ? 'text-[#F3C969]' : 'text-[#8A7C75]'}`} />
                        <span>{t('My Consultations', 'मेरे परामर्श')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          switchDashboardTab('orders');
                          setMobileSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[14px] font-semibold transition-all cursor-pointer ${
                          activeTab === 'orders'
                            ? 'bg-[#5B0D15] text-white shadow-sm'
                            : 'text-[#4A3F3A] hover:text-[#1C1513] hover:bg-[#F6F3EE]'
                        }`}
                      >
                        <Package className={`w-[18px] h-[18px] stroke-[1.85] shrink-0 ${activeTab === 'orders' ? 'text-[#F3C969]' : 'text-[#8A7C75]'}`} />
                        <span>{t('My Orders', 'मेरे ऑर्डर्स')}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="px-3.5 mb-2 text-[10.5px] font-bold tracking-wider text-[#8A7C75] uppercase">
                      {t('Preferences', 'सेटिंग्स')}
                    </div>
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          switchDashboardTab('settings');
                          setMobileSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[14px] font-semibold transition-all cursor-pointer ${
                          activeTab === 'settings'
                            ? 'bg-[#5B0D15] text-white shadow-sm'
                            : 'text-[#4A3F3A] hover:text-[#1C1513] hover:bg-[#F6F3EE]'
                        }`}
                      >
                        <UserIcon className={`w-[18px] h-[18px] stroke-[1.85] shrink-0 ${activeTab === 'settings' ? 'text-[#F3C969]' : 'text-[#8A7C75]'}`} />
                        <span>{t('Profile', 'प्रोफ़ाइल')}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 border-t border-[#EAE4DC] bg-[#FAF7F2]">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white text-[#7A1F3D] hover:bg-rose-50 border border-[#DFCFD5] font-semibold text-xs transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t('Sign Out', 'लॉगआउट')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ===================== 3. MAIN DASHBOARD CONTENT AREA ===================== */}
          <div className="font-admin flex-1 md:pl-64 flex flex-col min-w-0 bg-[#FFFDF9] md:bg-[#F8F9FA] min-h-screen w-full overflow-x-clip">
            {/* Top Navigation Bar - h-20 & border-[#E7D8C4] matching Sidebar Logo Container */}
            <header className="h-14 md:h-20 px-3 md:px-6 lg:px-8 bg-[#FFFDF9] border-b border-[#E7D8C4] flex items-center justify-between gap-1.5 md:gap-5 sticky top-0 z-20 w-full min-w-0">
              <div className="flex items-center gap-1.5 md:gap-3.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  aria-expanded={mobileSidebarOpen}
                  className="md:hidden min-w-[44px] min-h-[44px] -ml-1.5 flex items-center justify-center text-stone-600 hover:text-stone-900 rounded-lg hover:bg-stone-100 cursor-pointer"
                  aria-label="Open menu"
                >
                  <Menu className="w-5 h-5 stroke-[1.75]" />
                </button>
                <Link
                  href="/"
                  title="Return to AstroVD Homepage"
                  className="md:hidden flex items-center gap-1.5 md:gap-2.5 shrink-0"
                >
                  <Image
                    src="/astro-vd-logo.png"
                    alt="AstroVD"
                    width={130}
                    height={32}
                    priority
                    className="h-7 md:h-8 w-auto object-contain"
                  />
                  <span className="hidden min-[360px]:inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#FAF0EB] text-[#C65A32] border border-[#F5DDD2]">
                    Portal
                  </span>
                </Link>

                {/* Back to Home */}
                <div className="hidden md:flex items-center">
                  <Link
                    href="/"
                    className="group h-8.5 inline-flex items-center gap-1.5 px-3.5 rounded-full bg-stone-100 hover:bg-stone-200/80 text-stone-700 border border-stone-200/80 text-xs font-semibold tracking-normal shadow-2xs active:scale-[0.98] transition-all duration-200 shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-stone-500 group-hover:-translate-x-0.5 transition-transform" />
                    <span>{t('Back to Home', 'होम पर वापस जाएं')}</span>
                  </Link>
                </div>
              </div>

              {/* Global Search Bar (Exact Admin Pill Style - Generous Height) */}
              <div className={`${mobileSearchOpen ? 'fixed inset-x-0 top-0 h-14 px-3 bg-[#FFFDF9] z-30 flex items-center gap-2 border-b border-[#E7D8C4]' : 'hidden md:block flex-1 max-w-xl mx-2 sm:mx-6 relative'}`}>
                <Search className="w-4 h-4 stroke-[1.75] text-stone-400 absolute left-6 md:left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoFocus={mobileSearchOpen}
                  placeholder={t('Search consultations, orders, remedies...', 'परामर्श, ऑर्डर्स खोजें...')}
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && activeTab === 'settings' && globalSearch.trim()) {
                      switchDashboardTab('overview');
                    }
                  }}
                  className="w-full h-11 pl-10 pr-10 text-[13.5px] rounded-full bg-[#F4F5F7] border border-stone-200/80 focus:border-[#7A1F3D]/40 focus:bg-[#FFFDF9] outline-none transition-all placeholder:text-stone-400 font-normal"
                />
                {globalSearch && (
                  <button
                    type="button"
                    onClick={() => setGlobalSearch('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-200/70 transition-colors cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Right Header Items: Search (mobile), Notifications & User Profile */}
              <div className="flex items-center gap-1.5 md:gap-4 shrink-0">
                {/* Mobile Search Toggle */}
                <button
                  type="button"
                  onClick={() => setMobileSearchOpen((prev) => !prev)}
                  className="md:hidden min-w-[44px] min-h-[44px] rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-600 cursor-pointer transition-colors"
                  aria-label="Search portal"
                >
                  <Search className="w-5 h-5" />
                </button>
                {/* Notification Bell */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(!notificationsOpen)}
                    className="w-10 h-10 rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-600 relative cursor-pointer transition-colors"
                    title={t('Notifications', 'सूचनाएं')}
                    aria-label="Notifications"
                  >
                    <Bell className="w-5 h-5" />
                    {bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'UPCOMING').length > 0 && (
                      <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 bg-[#E11D48] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs">
                        {bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'UPCOMING').length}
                      </span>
                    )}
                  </button>

                  {notificationsOpen && (
                    <div
                      ref={notificationsPopoverRef}
                      onClick={(e) => e.stopPropagation()}
                      onWheel={(e) => e.stopPropagation()}
                      data-lenis-prevent="true"
                      className="absolute right-0 top-12 w-80 bg-[#FFFDF9] rounded-2xl shadow-xl border border-stone-200 p-4 z-30 space-y-3 animate-fadeIn select-none"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                        <span className="text-xs font-bold text-stone-900">{t('Notifications', 'सूचनाएं')}</span>
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          {t('Live Updates', 'सक्रिय')}
                        </span>
                      </div>
                      <div
                        ref={notificationsScrollRef}
                        tabIndex={0}
                        data-lenis-prevent="true"
                        style={{ maxHeight: '280px', overflowY: 'auto' }}
                        className="space-y-1.5 text-xs max-h-72 overflow-y-auto overscroll-contain pr-1.5 admin-notif-scrollbar outline-none"
                      >
                        {bookings.slice(0, 3).map((b, idx) => (
                          <div
                            key={b.id || idx}
                            onClick={() => {
                              switchDashboardTab('consultations');
                              setNotificationsOpen(false);
                            }}
                            className="p-2.5 rounded-xl cursor-pointer border border-transparent hover:bg-stone-50 transition-all flex items-start gap-2.5"
                          >
                            <span className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-[#E11D48]" />
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-stone-900 truncate">
                                {b.serviceType || t('Consultation Scheduled', 'परामर्श सत्र')}
                              </div>
                              <div className="text-[11px] text-stone-500 truncate">
                                {b.bookingDate} {b.bookingTime ? `• ${b.bookingTime}` : ''}
                              </div>
                            </div>
                          </div>
                        ))}
                        {bookings.length === 0 && (
                          <p className="text-stone-400 text-center py-4 text-xs">
                            {t('No new notifications', 'कोई नई सूचना नहीं है')}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile Badge (Initials in dark maroon circle, Name, Role 'Seeker / Devotee', ChevronDown) */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center gap-3 pl-2 pr-1 py-1 rounded-full hover:bg-stone-50 transition-all cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#5B0D15] text-white font-bold text-xs flex items-center justify-center shadow-xs shrink-0">
                      {getUserInitials(profile.name)}
                    </div>
                    <div className="text-left hidden sm:block leading-tight">
                      <div className="text-sm font-bold text-stone-900">
                        {(profile.name || 'User').trim().split(' ')[0]}
                      </div>
                      <div className="text-[11px] text-stone-400 font-normal">
                        User
                      </div>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
                  </button>

                  {profileDropdownOpen && (
                    <div className="absolute right-0 top-12 w-52 bg-[#FFFDF9] rounded-2xl shadow-xl border border-stone-200 py-1.5 z-30 text-xs text-stone-700 animate-fadeIn">
                      <div className="px-4 py-2 border-b border-stone-100">
                        <div className="font-bold text-stone-900 truncate">{profile.name}</div>
                        <div className="text-[10px] text-stone-400 truncate">{profile.email || 'seeker@astrovd.com'}</div>
                      </div>



                      <button
                        type="button"
                        onClick={() => {
                          switchDashboardTab('settings');
                          setProfileDropdownOpen(false);
                        }}
                        className="w-full px-4 py-2 hover:bg-stone-50 flex items-center gap-2 text-left cursor-pointer"
                      >
                        <UserIcon className="w-3.5 h-3.5 text-stone-500" />
                        <span>{t('Profile', 'प्रोफ़ाइल')}</span>
                      </button>

                      <div className="my-1 border-t border-stone-100" />

                      <button
                        type="button"
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          handleLogout();
                        }}
                        className="w-full px-4 py-2 hover:bg-rose-50 text-rose-600 flex items-center gap-2 text-left font-medium cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{t('Sign Out', 'लॉगआउट')}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </header>

            {/* Dashboard Inner Canvas Container */}
            <main className="flex-1 p-4 pb-[calc(24px+env(safe-area-inset-bottom))] sm:p-7 lg:p-9 max-w-[1380px] w-full mx-auto min-w-0">
              {activeTab === 'overview' && (
                <DashboardOverviewTab
                  profile={profile}
                  bookings={bookings}
                  orders={orders}
                  onTabChange={(tab) => switchDashboardTab(tab)}
                  formatGoogleMeetLink={formatGoogleMeetLink}
                  globalSearch={globalSearch}
                  onClearGlobalSearch={() => setGlobalSearch('')}
                  t={t}
                />
              )}

              {activeTab === 'consultations' && (
                <DashboardBookingsTab
                  bookings={bookings}
                  bookingsLoading={bookingsLoading}
                  profile={profile}
                  onOpenEditProfile={() => switchDashboardTab('settings')}
                  globalSearch={globalSearch}
                  t={t}
                  currentPage={bookingsPage}
                  totalPages={bookingsTotalPages}
                  totalRecords={bookingsTotalRecords}
                  hasNextPage={bookingsHasNextPage}
                  hasPreviousPage={bookingsHasPrevPage}
                  onPageChange={(p) => fetchCustomerBookings(p)}
                />
              )}

              {activeTab === 'orders' && (
                <DashboardOrdersTab
                  orders={orders}
                  ordersLoading={ordersLoading}
                  globalSearch={globalSearch}
                  t={t}
                  currentPage={ordersPage}
                  totalPages={ordersTotalPages}
                  totalRecords={ordersTotalRecords}
                  hasNextPage={ordersHasNextPage}
                  hasPreviousPage={ordersHasPrevPage}
                  onPageChange={(p) => fetchCustomerOrders(p)}
                />
              )}

              {activeTab === 'settings' && (
                <DashboardSettingsTab
                  profile={profile}
                  onUpdateProfile={handleUpdateProfile}
                  t={t}
                />
              )}
            </main>
          </div>
        </div>
      )}

      {/* Auth Modal if unauthenticated user clicks to login */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLoginSuccess={() => {
          setAuthModalOpen(false);
          loadDashboardData();
        }}
      />
    </div>
  );
}
