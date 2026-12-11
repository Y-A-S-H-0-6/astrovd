'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  ShoppingCart,
  Bell,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Compass,
  BookOpen,
  Image as ImageIcon,
  Phone,
  ShoppingBag,
  LogOut,
  User as UserIcon,
  ShieldCheck,
  Globe,
  Heart,
  Calendar,
  CalendarCheck,
  Video,
} from 'lucide-react';
import { AuthModal } from './AuthModal';
import { CompleteProfileModal } from './CompleteProfileModal';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { performLogout } from '../lib/auth';
import { PRODUCTS_CATALOG } from '../data/products';
import { SERVICES_CATALOGUE } from '../data/servicesData';

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { language, toggleLanguage, t } = useLanguage();
  
  // Cart state - accurately reflects 0 items when empty or logged out
  let liveCartCount = 0;
  try {
    const cart = useCart();
    liveCartCount = cart?.totalCount || 0;
  } catch {
    liveCartCount = 0;
  }

  // Wishlist state - synchronized with central WishlistContext & localStorage
  let liveWishlistCount = 0;
  try {
    const wishlist = useWishlist();
    liveWishlistCount = wishlist?.wishlistCount || 0;
  } catch {
    liveWishlistCount = 0;
  }

  const [scrolled, setScrolled] = useState(false);
  const [cartPopping, setCartPopping] = useState(false);
  const [wishlistPopping, setWishlistPopping] = useState(false);
  const prevWishlistCountRef = useRef(liveWishlistCount);

  // Trigger heart bounce animation on navbar wishlist button whenever an item is added
  useEffect(() => {
    if (liveWishlistCount > prevWishlistCountRef.current) {
      setWishlistPopping(true);
      const timer = setTimeout(() => setWishlistPopping(false), 700);
      return () => clearTimeout(timer);
    }
    prevWishlistCountRef.current = liveWishlistCount;
  }, [liveWishlistCount]);
  const [navVisible, setNavVisible] = useState(true);
  const lastScrollY = useRef(0);
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; opacity: number }>({ left: 0, width: 0, opacity: 0 });
  const navLinksContainerRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<{ [key: string]: HTMLElement | null }>({});
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchQuery, setMobileSearchQuery] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [debouncedMobileQuery, setDebouncedMobileQuery] = useState('');
  const [mobileBellOpen, setMobileBellOpen] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [mobileAboutOpen, setMobileAboutOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [aboutDropdownOpen, setAboutDropdownOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationsList, setNotificationsList] = useState<{
    id: string;
    title: string;
    description: string;
    time?: string;
    rawDate?: string;
    read: boolean;
    actionTab?: string;
    type?: 'booking' | 'order' | 'system';
  }[]>([]);
  const [user, setUser] = useState<any>(null);
  const [userBookings, setUserBookings] = useState<any[]>([]);
  const [userOrders, setUserOrders] = useState<any[]>([]);
  const [userWalletBalance, setUserWalletBalance] = useState<number | null>(null);
  const [adminPendingBookings, setAdminPendingBookings] = useState<any[]>([]);
  const [mounted, setMounted] = useState(false);

  // Profile completion reminders and ribbons are strictly reserved for normal seekers (USER) - never ADMIN or SUPERADMIN
  const isNormalSeeker = user && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN';
  const checkIsProfileComplete = (u: any) => {
    if (!u) return true;
    if (u.role === 'ADMIN' || u.role === 'SUPERADMIN') return true;
    if (u.isProfileComplete === true) return true;
    if (u.dateOfBirth && u.placeOfBirth && u.timeOfBirth) return true;
    if (typeof window !== 'undefined') {
      const userKey = u.id || u.email;
      if (userKey && localStorage.getItem(`profile_completed_${userKey}`) === 'true') {
        return true;
      }
    }
    return false;
  };
  const isProfileIncomplete = isNormalSeeker && !checkIsProfileComplete(user);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close mobile menu/overlays on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
    setMobileBellOpen(false);
  }, [pathname]);

  // 150ms debounce for mobile services search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedMobileQuery(mobileSearchQuery);
    }, 150);
    return () => clearTimeout(timer);
  }, [mobileSearchQuery]);

  // Hide bottom tab bar when on-screen keyboard is open
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialHeight = window.visualViewport?.height || window.innerHeight;
    const handleFocusIn = (e: FocusEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        setIsKeyboardOpen(true);
      }
    };
    const handleFocusOut = () => {
      setIsKeyboardOpen(false);
    };
    const handleViewportResize = () => {
      const currentHeight = window.visualViewport?.height || window.innerHeight;
      if (initialHeight - currentHeight > 150) {
        setIsKeyboardOpen(true);
      } else {
        setIsKeyboardOpen(false);
      }
    };
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    window.visualViewport?.addEventListener('resize', handleViewportResize);
    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      window.visualViewport?.removeEventListener('resize', handleViewportResize);
    };
  }, []);

  // Body scroll lock, Escape key, and focus trap for mobile menu drawer
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const drawerEl = mobileDrawerRef.current;
    const focusTimer = setTimeout(() => {
      if (drawerEl) {
        const firstFocusable = drawerEl.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        firstFocusable?.focus();
      }
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        mobileMenuButtonRef.current?.focus();
        return;
      }
      if (e.key === 'Tab' && drawerEl) {
        const focusables = Array.from(
          drawerEl.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const aboutDropdownRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const aboutTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Scroll glassmorphic state - navbar stays permanently visible at the top during scroll
  useEffect(() => {
    let ticking = false;
    let prevScrolled = typeof window !== 'undefined' ? window.scrollY > 20 : false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          const nextScrolled = currentScrollY > 30;

          if (nextScrolled !== prevScrolled) {
            prevScrolled = nextScrolled;
            setScrolled(nextScrolled);
          }

          // Top of page: always show navbar
          if (currentScrollY <= 50) {
            setNavVisible(true);
          } else {
            const diff = currentScrollY - lastScrollY.current;
            // Scroll down: hide navbar
            if (diff > 6) {
              setNavVisible(false);
              setAboutDropdownOpen(false);
              setProfileDropdownOpen(false);
              setNotificationOpen(false);
            }
            // Scroll up: reveal navbar immediately on slight scroll up
            else if (diff < -4) {
              setNavVisible(true);
            }
          }

          lastScrollY.current = Math.max(0, currentScrollY);

          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Listen for animated Add-to-Cart fly-and-pop effects
  useEffect(() => {
    const handleCartPop = () => {
      setCartPopping(true);
      setTimeout(() => setCartPopping(false), 600);
    };
    window.addEventListener('astro-cart-pop', handleCartPop);
    return () => window.removeEventListener('astro-cart-pop', handleCartPop);
  }, []);


  // Sync logged in user profile
  useEffect(() => {
    const syncUser = () => {
      const saved = localStorage.getItem('astro_user');
      const token = localStorage.getItem('astro_token');

      let parsedUser: any = null;
      if (saved) {
        try {
          parsedUser = JSON.parse(saved);
          setUser(parsedUser);
          if (typeof parsedUser?.walletBalance === 'number') {
            setUserWalletBalance(parsedUser.walletBalance);
          }
        } catch (e) {
          setUser(null);
        }
      } else {
        setUser(null);
      }

      try {
        const rawOrders = localStorage.getItem('astro_placed_orders');
        if (rawOrders) {
          const parsedOrders = JSON.parse(rawOrders);
          if (Array.isArray(parsedOrders) && parsedOrders.length > 0) {
            setUserOrders(parsedOrders);
          }
        }
      } catch {}

      try {
        const rawBookings =
          localStorage.getItem('astro_confirmed_appointments') ||
          localStorage.getItem('astro_consultations_saved');
        if (rawBookings) {
          const parsedBookings = JSON.parse(rawBookings);
          if (Array.isArray(parsedBookings) && parsedBookings.length > 0) {
            setUserBookings(parsedBookings);
          }
        }
      } catch {}

      if (token) {
        const backendBase = (
          process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api'
        ).replace(/\/api\/?$/, '');

        // 1. Fresh user profile
        fetch(`${backendBase}/api/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => {
            if (res.ok) return res.json();
            if (res.status === 401) {
              performLogout({ notifyServer: false });
            }
            return null;
          })
          .then((freshUser) => {
            if (freshUser) {
              let existingUser: any = null;
              try {
                existingUser = JSON.parse(localStorage.getItem('astro_user') || 'null');
              } catch {}
              const merged = {
                ...(existingUser || {}),
                ...freshUser,
              };
              if (existingUser?.isProfileComplete) {
                merged.isProfileComplete = true;
              }
              setUser(merged);
              localStorage.setItem('astro_user', JSON.stringify(merged));
              if (typeof merged.walletBalance === 'number') {
                setUserWalletBalance(merged.walletBalance);
              }
            }
          })
          .catch(() => {});

        // 2. Live wallet balance
        fetch(`${backendBase}/api/users/me/wallet`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((wData) => {
            if (wData && typeof wData.balance === 'number') {
              setUserWalletBalance(wData.balance);
            }
          })
          .catch(() => {});


        // 5. Admin: fetch pending consultation reservations awaiting approval
        const isAdmin = parsedUser?.role === 'ADMIN' || parsedUser?.role === 'SUPERADMIN';
        if (isAdmin) {
          fetch(`${backendBase}/api/admin/bookings?status=PENDING&limit=10`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((res) => (res.ok ? res.json() : null))
            .then((admData) => {
              const list = Array.isArray(admData) ? admData : (admData?.bookings || []);
              setAdminPendingBookings(list);
            })
            .catch(() => {});
        }
      } else {
        setUserWalletBalance(null);
        setUserBookings([]);
        setUserOrders([]);
        setAdminPendingBookings([]);
      }
    };

    const handleAuthEvent = (e: any) => {
      syncUser();
      const eventUser = e?.detail?.user || JSON.parse(localStorage.getItem('astro_user') || 'null');
      const isSeeker = eventUser && eventUser.role !== 'ADMIN' && eventUser.role !== 'SUPERADMIN';
      const isDismissed = typeof window !== 'undefined' && sessionStorage.getItem('profile_prompt_dismissed') === 'true';
      if (
        isSeeker &&
        !checkIsProfileComplete(eventUser) &&
        !isDismissed
      ) {
        setTimeout(() => setProfileModalOpen(true), 400);
      }
    };

    syncUser();

    // Check on mount if normal seeker is logged in with incomplete profile (never for admin)
    const savedUser = localStorage.getItem('astro_user');
    if (savedUser) {
      try {
        const u = JSON.parse(savedUser);
        const isSeeker = u && u.role !== 'ADMIN' && u.role !== 'SUPERADMIN';
        const isDismissed = typeof window !== 'undefined' && sessionStorage.getItem('profile_prompt_dismissed') === 'true';
        if (isSeeker && !checkIsProfileComplete(u) && !isDismissed) {
          // Open reminder popup on session start only for normal seekers
          setTimeout(() => setProfileModalOpen(true), 1200);
        }
      } catch (err) {}
    }
    window.addEventListener('astro-auth-change', handleAuthEvent);
    window.addEventListener('astro-booking-created', syncUser);
    window.addEventListener('storage', syncUser);

    return () => {
      window.removeEventListener('astro-auth-change', handleAuthEvent);
      window.removeEventListener('astro-booking-created', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  // Fetch live notifications scoped strictly to the signed-in user (none when signed out)
  const fetchNavbarNotifications = useCallback(async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null;
    let currentUser: any = null;
    try {
      const rawUser = typeof window !== 'undefined' ? localStorage.getItem('astro_user') : null;
      if (rawUser) currentUser = JSON.parse(rawUser);
    } catch {}

    if (!token || !currentUser) {
      setNotificationsList([]);
      setNotificationOpen(false);
      return;
    }

    const isAdmin = currentUser.role === 'ADMIN' || currentUser.role === 'SUPERADMIN';
    const readStorageKey = isAdmin
      ? 'astrovd_admin_read_notifs'
      : `astrovd_read_notifs_${currentUser.id || currentUser.email || 'user'}`;

    const backendBase = (
      process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api'
    ).replace(/\/api\/?$/, '');

    let readSet = new Set<string>();
    try {
      const stored = typeof window !== 'undefined' ? localStorage.getItem(readStorageKey) : null;
      if (stored) {
        readSet = new Set(JSON.parse(stored));
      }
    } catch {}

    const getRelativeTime = (dateStr?: string): string => {
      if (!dateStr) return 'Recently';
      try {
        const diffMs = Date.now() - new Date(dateStr).getTime();
        if (isNaN(diffMs) || diffMs < 0) return 'Just now';
        const diffSec = Math.floor(diffMs / 1000);
        if (diffSec < 60) return 'Just now';
        const diffMin = Math.floor(diffSec / 60);
        if (diffMin < 60) return `${diffMin}m ago`;
        const diffHr = Math.floor(diffMin / 60);
        if (diffHr < 24) return `${diffHr}h ago`;
        const diffDays = Math.floor(diffHr / 24);
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays}d ago`;
        return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      } catch {
        return 'Recently';
      }
    };

    const dynamicNotifs: {
      id: string;
      title: string;
      description: string;
      time?: string;
      rawDate?: string;
      read: boolean;
      actionTab?: string;
      type: 'booking' | 'order' | 'system';
    }[] = [];

    if (isAdmin) {
      let hasAdminData = false;
      try {
        const [bookingsRes, ordersRes] = await Promise.all([
          fetch(`${backendBase}/api/admin/bookings?limit=10&page=1`, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null),
          fetch(`${backendBase}/api/admin/orders?limit=10&page=1`, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null),
        ]);

        if (bookingsRes && bookingsRes.ok) {
          hasAdminData = true;
          const bData = await bookingsRes.json();
          const bList = bData.bookings || [];
          bList.forEach((b: any) => {
            const custName = b.customer?.name || b.user?.name || b.customerName || 'Customer';
            const serviceName = b.serviceTitle || b.serviceType || 'Consultation';
            const costStr = b.totalCost === 0 ? 'FREE' : `₹${Number(b.totalCost).toLocaleString('en-IN')}`;
            const notifId = `booking-${b.id}`;

            dynamicNotifs.push({
              id: notifId,
              title: `🗓️ New Booking: ${serviceName}`,
              description: `${custName} booked ${serviceName} on ${b.scheduledDate || 'Upcoming'} at ${b.scheduledTime || 'Slot'} (${costStr})`,
              time: getRelativeTime(b.createdAt),
              rawDate: b.createdAt,
              read: readSet.has(notifId),
              actionTab: 'appointments',
              type: 'booking',
            });
          });
        }

        if (ordersRes && ordersRes.ok) {
          hasAdminData = true;
          const oData = await ordersRes.json();
          const oList = oData.orders || [];
          oList.forEach((o: any) => {
            const custName = o.customer?.name || o.shippingAddress?.recipient || o.user?.name || 'Customer';
            const orderRef = o.orderReference || `#ORD-${String(o.id).slice(0, 8).toUpperCase()}`;
            const totalStr = `₹${Number(o.totalAmount || 1499).toLocaleString('en-IN')}`;
            const itemCount = o.itemCount || o.items?.length || 1;
            const notifId = `order-${o.id}`;

            dynamicNotifs.push({
              id: notifId,
              title: `📦 New Product Order ${orderRef}`,
              description: `${custName} ordered ${itemCount} items (${totalStr}) • ${o.shippingAddress?.city || 'India'}`,
              time: getRelativeTime(o.createdAt),
              rawDate: o.createdAt,
              read: readSet.has(notifId),
              actionTab: 'orders',
              type: 'order',
            });
          });
        }
      } catch {}

      if (!hasAdminData || dynamicNotifs.length === 0) {
        try {
          const cachedStr = typeof window !== 'undefined' ? localStorage.getItem('astrovd_cached_admin_notifs') : null;
          if (cachedStr) {
            const parsed = JSON.parse(cachedStr);
            if (Array.isArray(parsed) && parsed.length > 0) {
              parsed.forEach((n: any) => {
                if (!dynamicNotifs.some((ex) => ex.id === n.id)) {
                  dynamicNotifs.push({
                    ...n,
                    read: readSet.has(n.id) || n.read,
                  });
                }
              });
            }
          }
        } catch {}
      }
    } else {
      // Normal signed-in seeker: fetch only their own bookings & orders
      try {
        const [myBookingsRes, myOrdersRes] = await Promise.all([
          fetch(`${backendBase}/api/appointments/my-bookings?page=1&limit=5`, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null),
          fetch(`${backendBase}/api/orders/my-orders?page=1&limit=5`, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null),
        ]);

        if (myBookingsRes && myBookingsRes.ok) {
          const bData = await myBookingsRes.json();
          const bList = Array.isArray(bData) ? bData : (bData?.bookings || []);
          if (bList.length > 0) setUserBookings(bList);
          bList.forEach((b: any) => {
            const serviceName = b.serviceTitle || b.serviceName || 'Vedic Consultation';
            const dateStr = b.scheduledDate || b.date || b.appointmentDate || 'Upcoming';
            const timeSlot = b.scheduledTime || b.timeSlot || b.slot || '';
            const status = String(b.status || 'PENDING').toUpperCase();
            const notifId = `user-booking-${b.id}-${status}`;

            let title = `⏳ ${serviceName} — Awaiting Approval`;
            if (status === 'CONFIRMED') title = `🗓️ ${serviceName} — Confirmed`;
            else if (status === 'APPROVED' || status === 'PENDING_PAYMENT') title = `🎉 ${serviceName} — Approved (Pay Dakshina)`;
            else if (status === 'CANCELLED' || status === 'REJECTED') title = `⚠️ ${serviceName} — Reschedule Needed`;
            else if (status === 'COMPLETED') title = `✅ ${serviceName} — Completed`;

            dynamicNotifs.push({
              id: notifId,
              title,
              description: `${dateStr}${timeSlot ? ` • ${timeSlot}` : ''}`,
              time: getRelativeTime(b.updatedAt || b.createdAt),
              rawDate: b.updatedAt || b.createdAt,
              read: readSet.has(notifId),
              actionTab: 'consultations',
              type: 'booking',
            });
          });
        }

        if (myOrdersRes && myOrdersRes.ok) {
          const oData = await myOrdersRes.json();
          const oList = Array.isArray(oData) ? oData : (oData?.orders || []);
          if (oList.length > 0) setUserOrders(oList);
          oList.forEach((o: any) => {
            const orderRef = o.orderNumber || o.orderReference || `#ORD-${String(o.id).slice(-6).toUpperCase()}`;
            const status = String(o.status || 'PROCESSING').toUpperCase();
            const firstItem = o.items?.[0]?.product?.name || o.items?.[0]?.name || o.items?.[0]?.title || 'Sacred item';
            const moreCount = (o.items?.length || 1) - 1;
            const notifId = `user-order-${o.id}-${status}`;

            dynamicNotifs.push({
              id: notifId,
              title: `📦 Order ${orderRef} — ${status}`,
              description: `${firstItem}${moreCount > 0 ? ` +${moreCount} more` : ''}`,
              time: getRelativeTime(o.updatedAt || o.createdAt),
              rawDate: o.updatedAt || o.createdAt,
              read: readSet.has(notifId),
              actionTab: 'orders',
              type: 'order',
            });
          });
        }
      } catch {}
    }

    // Sort newest date first
    dynamicNotifs.sort((a, b) => {
      const tA = a.rawDate ? new Date(a.rawDate).getTime() : 0;
      const tB = b.rawDate ? new Date(b.rawDate).getTime() : 0;
      return tB - tA;
    });

    setNotificationsList(dynamicNotifs);
  }, []);

  useEffect(() => {
    fetchNavbarNotifications();
    const handleNotifUpdate = () => {
      fetchNavbarNotifications();
    };
    window.addEventListener('astrovd_notifs_updated', handleNotifUpdate);
    window.addEventListener('astro-auth-change', handleNotifUpdate);
    window.addEventListener('astro-booking-created', handleNotifUpdate);
    window.addEventListener('storage', handleNotifUpdate);
    return () => {
      window.removeEventListener('astrovd_notifs_updated', handleNotifUpdate);
      window.removeEventListener('astro-auth-change', handleNotifUpdate);
      window.removeEventListener('astro-booking-created', handleNotifUpdate);
      window.removeEventListener('storage', handleNotifUpdate);
    };
  }, [fetchNavbarNotifications]);

  const handleNavbarNotificationClick = (item: {
    id: string;
    actionTab?: string;
    type?: string;
  }) => {
    setNotificationsList((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
    );

    let isAdmin = false;
    let readStorageKey = 'astrovd_admin_read_notifs';
    try {
      const u = JSON.parse(localStorage.getItem('astro_user') || 'null');
      isAdmin = Boolean(u && (u.role === 'ADMIN' || u.role === 'SUPERADMIN'));
      if (u && !isAdmin) {
        readStorageKey = `astrovd_read_notifs_${u.id || u.email || 'user'}`;
      }
      const stored = localStorage.getItem(readStorageKey);
      const set = stored ? new Set(JSON.parse(stored)) : new Set<string>();
      set.add(item.id);
      localStorage.setItem(readStorageKey, JSON.stringify(Array.from(set)));
      window.dispatchEvent(new CustomEvent('astrovd_notifs_updated'));
    } catch {}

    setNotificationOpen(false);

    if (isAdmin) {
      if (item.actionTab === 'appointments') {
        router.push('/admin?tab=appointments');
      } else if (item.actionTab === 'orders') {
        router.push('/admin?tab=orders');
      } else {
        router.push('/admin');
      }
    } else {
      if (item.type === 'order' || item.actionTab === 'orders') {
        router.push('/dashboard?tab=orders');
      } else if (item.type === 'booking' || item.actionTab === 'appointments' || item.actionTab === 'consultations') {
        router.push('/dashboard?tab=consultations');
      } else {
        router.push('/dashboard');
      }
    }
  };

  const unreadNotificationsCount = notificationsList.filter((n) => !n.read).length;

  // Close dropdowns on outside click or route change
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(target)
      ) {
        setProfileDropdownOpen(false);
      }
      if (
        aboutDropdownRef.current &&
        !aboutDropdownRef.current.contains(target)
      ) {
        setAboutDropdownOpen(false);
      }
      if (
        notificationRef.current &&
        !notificationRef.current.contains(target)
      ) {
        setNotificationOpen(false);
      }
      if (
        searchRef.current &&
        !searchRef.current.contains(target)
      ) {
        setSearchOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotificationOpen(false);
        setProfileDropdownOpen(false);
        setAboutDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setAboutDropdownOpen(false);
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
    setSearchOpen(false);
    setNotificationOpen(false);
  }, [pathname]);

  const handleAboutMouseEnter = () => {
    if (aboutTimeoutRef.current) clearTimeout(aboutTimeoutRef.current);
    setAboutDropdownOpen(true);
  };

  const handleAboutMouseLeave = () => {
    if (aboutTimeoutRef.current) clearTimeout(aboutTimeoutRef.current);
    aboutTimeoutRef.current = setTimeout(() => {
      setAboutDropdownOpen(false);
    }, 280);
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('astro-search-change', { detail: query }));
      }
      router.push(`/products?search=${encodeURIComponent(query)}`);
      setSearchOpen(false);
    }
  };

  // Instant live search matches
  const trimmedSearch = searchQuery.trim().toLowerCase();
  const liveMatchingProducts = trimmedSearch
    ? PRODUCTS_CATALOG.filter((p) => {
        return (
          p.name.toLowerCase().includes(trimmedSearch) ||
          (p.nameHi && p.nameHi.toLowerCase().includes(trimmedSearch)) ||
          p.tag.toLowerCase().includes(trimmedSearch) ||
          p.categoryLabel.toLowerCase().includes(trimmedSearch) ||
          p.planet.toLowerCase().includes(trimmedSearch)
        );
      }).slice(0, 4)
    : [];

  const liveMatchingServices = trimmedSearch
    ? SERVICES_CATALOGUE.filter((s) => {
        return (
          s.title.toLowerCase().includes(trimmedSearch) ||
          s.desc.toLowerCase().includes(trimmedSearch) ||
          s.categoryTag.toLowerCase().includes(trimmedSearch)
        );
      }).slice(0, 2)
    : [];

  const getUserInitials = (u?: any, nameOverride?: string) => {
    const raw = (nameOverride || u?.name || '').trim();
    if (raw) {
      const parts = raw.split(/\s+/).filter(Boolean);
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
      }
      return parts[0][0].toUpperCase();
    }
    if (u?.email) {
      const clean = u.email.split('@')[0].replace(/[0-9]+/g, '');
      const parts = clean.split(/[._-]+/).filter(Boolean);
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
      }
      if (parts.length === 1 && parts[0].length > 0) {
        return parts[0][0].toUpperCase();
      }
    }
    if (u?.role === 'ADMIN' || u?.role === 'SUPERADMIN') return 'A';
    return 'Y';
  };

  const getInitials = (name?: string) => getUserInitials(user, name);

  const getAvatarBackground = (role?: string) => {
    const r = (role || '').toUpperCase();
    if (r === 'ADMIN' || r === 'SUPERADMIN') {
      return 'bg-gradient-to-br from-[#4A044E] via-[#5B0D15] to-[#701A75] border-amber-300 text-amber-200 ring-amber-300/40';
    }
    if (r === 'ASTROLOGER') {
      return 'bg-gradient-to-br from-[#064E3B] via-[#0F766E] to-[#78350F] border-emerald-300 text-emerald-100 ring-emerald-300/40';
    }
    return 'bg-gradient-to-br from-[#5B0D15] via-[#7B121C] to-[#3B1E22] border-amber-300/80 text-amber-200 ring-amber-200/50';
  };

  const handleLogout = async () => {
    setUser(null);
    setProfileDropdownOpen(false);
    await performLogout();
  };

  // Top level navigation links matching reference design (memoized to prevent render loops)
  const topNavLinks = React.useMemo(() => [
    { name: t('Home', 'होम'), href: '/' },
    { name: t('Services', 'सेवाएं'), href: '/services' },
    { name: t('Products', 'उत्पाद'), href: '/products' },
    { name: t('Consultation', 'परामर्श'), href: '/appointment' },
  ], [t]);

  // About Us dropdown items (About Us, Gallery, Blog, Contact Us)
  const aboutDropdownItems = React.useMemo(() => [
    {
      name: t('About Us', 'हमारे बारे में'),
      description: t('Our Story, Lineage & Mission', 'हमारी कहानी, परंपरा एवं उद्देश्य'),
      href: '/about',
      icon: Compass,
      color: '#E03E6B', // lotus pink
    },
    {
      name: t('Gallery', 'गैलरी'),
      description: t('Sacred Moments & Glimpses', 'पवित्र अनुष्ठान एवं दर्शन'),
      href: '/gallery',
      icon: ImageIcon,
      color: '#D97706', // marigold amber
    },
    {
      name: t('Blog', 'ब्लॉग'),
      description: t('Vedic Wisdom & Insights', 'वैदिक ज्ञान एवं ज्योतिषीय लेख'),
      href: '/blog',
      icon: BookOpen,
      color: '#0F766E', // peacock teal
    },
    {
      name: t('Contact Us', 'संपर्क करें'),
      description: t('Consultation & Devotee Support', 'परामर्श एवं भक्त सहायता'),
      href: '/contact',
      icon: Phone,
      color: '#2563EB', // royal sapphire blue
    },
  ], [t]);

  const isAboutActive =
    pathname === '/about' ||
    pathname?.startsWith('/about#') ||
    pathname === '/blog' ||
    pathname?.startsWith('/blog/') ||
    pathname === '/gallery' ||
    pathname === '/contact';

  // Smooth sliding pill indicator calculation (with state equality guard)
  const updatePill = useCallback((targetHref?: string) => {
    const container = navLinksContainerRef.current;
    if (!container) return;
    const currentKey = targetHref || (
      topNavLinks.find((l) => pathname === l.href || (l.href !== '/' && pathname?.startsWith(l.href)))?.href ||
      (isAboutActive ? '/about' : '')
    );
    const el = currentKey ? linkRefs.current[currentKey] : null;
    if (el) {
      const cRect = container.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      const newLeft = Math.round(eRect.left - cRect.left);
      const newWidth = Math.round(eRect.width);
      setPillStyle((prev) => {
        if (prev.left === newLeft && prev.width === newWidth && prev.opacity === 1) {
          return prev;
        }
        return {
          left: newLeft,
          width: newWidth,
          opacity: 1,
        };
      });
    } else {
      setPillStyle((prev) => {
        if (prev.opacity === 0) return prev;
        return { ...prev, opacity: 0 };
      });
    }
  }, [pathname, isAboutActive, topNavLinks]);

  useEffect(() => {
    updatePill();
    setNavVisible(true);
  }, [pathname, isAboutActive, updatePill]);

  // Dynamic, user-specific notifications
  const notifications = React.useMemo(() => {
    const items: Array<{
      id: string;
      icon: string;
      title: string;
      badge?: string;
      badgeColor?: string;
      desc: string;
      time?: string;
      onClick: () => void;
    }> = [];

    if (user) {
      if (isNormalSeeker) {
        // 1. Profile Completion (Action Needed - only when incomplete)
        if (isProfileIncomplete) {
          items.push({
            id: 'profile-incomplete',
            icon: '🪷',
            title: t('Complete Your Vedic Profile', 'वैदिक प्रोफ़ाइल पूर्ण करें'),
            badge: t('Action Needed', 'अनिवार्य'),
            badgeColor: 'text-rose-700 bg-rose-100 border-rose-200',
            desc: t(
              'Add your Date, Time, and Place of birth for personalized astrological consultations and remedies.',
              'सटीक फलादेश व उपायों हेतु जन्म समय, तिथि व स्थान दर्ज करें।'
            ),
            time: t('Important', 'महत्वपूर्ण'),
            onClick: () => {
              setNotificationOpen(false);
              setProfileModalOpen(true);
            },
          });
        }

        // 2. Real Consultation Bookings (Active / Upcoming)
        if (userBookings && userBookings.length > 0) {
          userBookings.slice(0, 3).forEach((b: any, idx: number) => {
            const serviceName = b.serviceTitle || b.serviceName || t('Vedic Consultation', 'वैदिक परामर्श');
            const dateStr = b.date || b.scheduledDate || b.appointmentDate || t('Upcoming', 'आगामी');
            const timeSlot = b.timeSlot || b.scheduledTime || b.slot || '';
            const isBookingConfirmed = b.status === 'CONFIRMED';

            if (isBookingConfirmed) {
              items.push({
                id: `booking-${b.id || idx}`,
                icon: '🗓️',
                title: `${serviceName} - ${t('Consultation Confirmed', 'परामर्श पुष्ट')}`,
                badge: t('Confirmed', 'पुष्ट'),
                badgeColor: 'text-emerald-700 bg-emerald-100 border-emerald-200',
                desc: `${dateStr}${timeSlot ? ` • ${timeSlot}` : ''} ${t('with Dr. Pandit Vishal Dubey. Meeting room unlocks 5m before session.', 'डॉ. पंडित विशाल दुबे के साथ। सत्र से 5 मिनट पूर्व लिंक सक्रिय होगा।')}`,
                time: t('Confirmed', 'पुष्ट'),
                onClick: () => {
                  setNotificationOpen(false);
                  router.push('/dashboard');
                },
              });
            } else if (b.status === 'APPROVED' || b.status === 'PENDING_PAYMENT') {
              items.push({
                id: `booking-${b.id || idx}`,
                icon: '🎉',
                title: `${serviceName} - ${t('Approved! Pay Dakshina to Confirm', 'स्वीकृत! दक्षिणा भुगतान करें')}`,
                badge: t('Pay Now', 'भुगतान करें'),
                badgeColor: 'text-amber-900 bg-amber-100 border-amber-300 animate-pulse',
                desc: `${dateStr}${timeSlot ? ` • ${timeSlot}` : ''} • ${t('Approved by Dr. Pandit Vishal Dubey. Please proceed to payment to confirm booking and access meeting room.', 'पूज्य गुरुजी द्वारा स्वीकृत। कृपया दक्षिणा का भुगतान कर परामर्श पुष्ट करें।')}`,
                time: t('Action Needed', 'अनिवार्य'),
                onClick: () => {
                  setNotificationOpen(false);
                  router.push('/dashboard');
                },
              });
            } else if (b.status === 'CANCELLED' || b.status === 'REJECTED') {
              items.push({
                id: `booking-${b.id || idx}`,
                icon: '⚠️',
                title: `${serviceName} - ${t('Guruji Unavailable (Please Reschedule)', 'गुरुजी अनुपलब्ध (पुनर्निर्धारित करें)')}`,
                badge: t('Reschedule', 'पुनर्निर्धारित'),
                badgeColor: 'text-rose-700 bg-rose-100 border-rose-300',
                desc: `${t('Dr. Pandit Vishal Dubey is unavailable for this slot due to sacred rituals. Please reschedule for another suitable slot.', 'पूज्य गुरुजी धार्मिक अनुष्ठान के कारण अनुपलब्ध हैं। कृपया नया समय चुनें।')}`,
                time: t('Action Needed', 'अनिवार्य'),
                onClick: () => {
                  setNotificationOpen(false);
                  router.push('/dashboard');
                },
              });
            } else {
              items.push({
                id: `booking-${b.id || idx}`,
                icon: '⏳',
                title: `${serviceName} - ${t('Waiting for Admin Approval', 'स्वीकृति प्रतीक्षारत')}`,
                badge: t('Waiting', 'प्रतीक्षारत'),
                badgeColor: 'text-amber-800 bg-amber-100 border-amber-300',
                desc: `${dateStr}${timeSlot ? ` • ${timeSlot}` : ''} • ${t('Consultation request awaiting Admin confirmation. You will be notified upon approval.', 'परामर्श अनुरोध व्यवस्थापक स्वीकृति हेतु प्रतीक्षारत है।')}`,
                time: t('Awaiting Approval', 'प्रतीक्षारत'),
                onClick: () => {
                  setNotificationOpen(false);
                  router.push('/dashboard');
                },
              });
            }
          });
        }

        // 3. Real Orders (Recent order updates)
        if (userOrders && userOrders.length > 0) {
          userOrders.slice(0, 2).forEach((o: any, idx: number) => {
            const orderIdShort = o.orderNumber || (o.id ? o.id.slice(-6).toUpperCase() : `${idx + 1}`);
            const firstItem =
              o.items?.[0]?.product?.name ||
              o.items?.[0]?.name ||
              o.items?.[0]?.title ||
              t('Vedic item', 'वैदिक उत्पाद');
            const moreCount = (o.items?.length || 1) - 1;
            const status = (o.status || 'PROCESSING').toUpperCase();
            items.push({
              id: `order-${o.id || idx}`,
              icon: '📦',
              title: `${t('Order', 'ऑर्डर')} #${orderIdShort}`,
              badge: status,
              badgeColor: 'text-amber-800 bg-amber-100 border-amber-200',
              desc: `${firstItem}${moreCount > 0 ? ` +${moreCount} more` : ''} • ${status === 'DELIVERED' ? t('Delivered', 'डिलीवर') : t('In Progress', 'प्रगति पर')}`,
              time: o.createdAt ? new Date(o.createdAt).toLocaleDateString() : t('Recent', 'हाल ही में'),
              onClick: () => {
                setNotificationOpen(false);
                router.push('/dashboard');
              },
            });
          });
        }

        // 5. If user has no active bookings & orders, provide personalized user actions
        if (items.length === (isProfileIncomplete ? 1 : 0)) {
          items.push({
            id: 'user-welcome-consult',
            icon: '🗓️',
            title: t('Book a Consultation', 'परामर्श बुक करें'),
            badge: t('1-on-1', 'व्यक्तिगत'),
            badgeColor: 'text-indigo-700 bg-indigo-100 border-indigo-200',
            desc: t(
              'Connect directly with Dr. Pandit Vishal Dubey for guidance on career, marriage & life path.',
              'करियर, विवाह और जीवन मार्गदर्शन हेतु डॉ. पंडित विशाल दुबे से सीधा परामर्श लें।'
            ),
            time: t('Recommended', 'अनुशंसित'),
            onClick: () => {
              setNotificationOpen(false);
              router.push('/appointment');
            },
          });
          items.push({
            id: 'user-welcome-store',
            icon: '📿',
            title: t('Explore Consecrated Store', 'सिद्ध वैदिक स्टोर'),
            badge: t('Certified', 'प्रमाणित'),
            badgeColor: 'text-amber-800 bg-amber-100 border-amber-200',
            desc: t(
              'Explore authentic energized Gemstones, Rudraksha malas, and Yantras consecrated in Varanasi.',
              'वाराणसी में विधि-विधान से सिद्ध किए गए प्रामाणिक रत्न, रुद्राक्ष एवं यंत्र देखें।'
            ),
            time: t('Guide', 'मार्गदर्शन'),
            onClick: () => {
              setNotificationOpen(false);
              router.push('/products');
            },
          });
        }
      } else {
        // ADMIN or SUPERADMIN Role: Show pending consultation requests requiring approval
        if (adminPendingBookings && adminPendingBookings.length > 0) {
          adminPendingBookings.forEach((b: any, idx: number) => {
            const customer = b.customerName || b.user?.name || t('Seeker', 'साधक');
            const serviceName = b.serviceTitle || t('Vedic Consultation', 'वैदिक परामर्श');
            const dateStr = b.scheduledDate || t('Scheduled Date', 'निर्धारित तिथि');
            const timeSlot = b.scheduledTime ? ` (${b.scheduledTime})` : '';
            items.push({
              id: `admin-pending-${b.id || idx}`,
              icon: '🗓️',
              title: `${t('New Consultation Request', 'नया परामर्श अनुरोध')}: ${customer}`,
              badge: t('Needs Approval', 'स्वीकृति आवश्यक'),
              badgeColor: 'text-amber-800 bg-amber-100 border-amber-300',
              desc: `${serviceName} • ${dateStr}${timeSlot}. ${t('Customer is waiting for your approval.', 'ग्राहक आपकी स्वीकृति की प्रतीक्षा कर रहा है।')}`,
              time: t('Pending Approval', 'प्रतीक्षारत'),
              onClick: () => {
                setNotificationOpen(false);
                router.push('/admin');
              },
            });
          });
        }

        items.push({
          id: 'admin-portal',
          icon: '🛡️',
          title: t('Admin Control Panel', 'व्यवस्थापक नियंत्रण'),
          badge: user.role,
          badgeColor: 'text-purple-700 bg-purple-100 border-purple-200',
          desc: t(
            'Manage all seeker consultations, order fulfillments, and content updates.',
            'परामर्श, ऑर्डर और वेबसाइट सामग्री का प्रबंधन करें।'
          ),
          time: t('Active', 'सक्रिय'),
          onClick: () => {
            setNotificationOpen(false);
            router.push('/admin');
          },
        });
      }
    } else {
      // Guest (Not Logged In) - Relevant, actionable guidance
      items.push({
        id: 'guest-login',
        icon: '🔐',
        title: t('Sign In to Your Account', 'अपने खाते में साइन इन करें'),
        badge: t('Quick Access', 'त्वरित पहुंच'),
        badgeColor: 'text-amber-800 bg-amber-100 border-amber-200',
        desc: t(
          'Access your personalized consultations and order shipments.',
          'अपने परामर्श और ऑर्डर शिपमेंट देखने के लिए साइन इन करें।'
        ),
        time: t('Account', 'खाता'),
        onClick: () => {
          setNotificationOpen(false);
          setAuthMode('login');
          setAuthModalOpen(true);
        },
      });
      items.push({
        id: 'guest-consultation',
        icon: '🗓️',
        title: t('1-on-1 Astrological Consultation', '1-ऑन-1 ज्योतिषीय परामर्श'),
        badge: t('Book Now', 'बुक करें'),
        badgeColor: 'text-indigo-700 bg-indigo-100 border-indigo-200',
        desc: t(
          'Direct confidential video or phone session with Dr. Pandit Vishal Dubey.',
          'डॉ. पंडित विशाल दुबे के साथ व्यक्तिगत और गोपनीय परामर्श सत्र।'
        ),
        time: t('Available', 'उपलब्ध'),
        onClick: () => {
          setNotificationOpen(false);
          router.push('/appointment');
        },
      });
      items.push({
        id: 'guest-store',
        icon: '📿',
        title: t('Vedic Consecrated Store', 'सिद्ध वैदिक स्टोर'),
        badge: t('100% Authentic', 'प्रामाणिक'),
        badgeColor: 'text-emerald-700 bg-emerald-100 border-emerald-200',
        desc: t(
          'Lab-certified gemstones, original Nepal Rudraksha & energised Yantras.',
          'प्रमाणित रत्न, सिद्ध नेपाल रुद्राक्ष एवं वैदिक यंत्र।'
        ),
        time: t('Store', 'स्टोर'),
        onClick: () => {
          setNotificationOpen(false);
          router.push('/products');
        },
      });
    }

    return items;
  }, [user, isNormalSeeker, isProfileIncomplete, userBookings, userOrders, userWalletBalance, adminPendingBookings, t, router]);

  return (
    <>
      <header
        className={`fixed ${mounted && isProfileIncomplete ? 'top-11 lg:top-12' : 'top-2 lg:top-5'} left-0 right-0 z-50 flex justify-center px-3 lg:px-8 pointer-events-none transition-transform duration-300 ease-out ${
          navVisible ? 'translate-y-0' : '-translate-y-[135%]'
        }`}
      >
        <div className="relative w-full max-w-[calc(100vw-24px)] lg:max-w-6xl pointer-events-auto">
          {/* Solid White Nav Bar Capsule (overflow: visible so dropdowns never clip) */}
          <nav
            className={`relative w-full rounded-full bg-white border border-[#EAE0D0] shadow-[0_8px_30px_rgb(0,0,0,0.08)] h-[56px] lg:h-auto px-3 py-0 ${
              scrolled
                ? 'lg:py-2 lg:px-6 shadow-md'
                : 'lg:py-3 lg:px-8 shadow-lg'
            } flex items-center justify-between transition-all duration-300 z-10`}
          >
            {/* Left: Maroon AstroVD Logo with hover wiggle */}
            <div className="relative z-10 flex items-center gap-2 shrink-0">
              <Link href="/" prefetch={true} className="flex items-center group/logo">
                <div className="hover-logo-wiggle inline-flex items-center">
                  <Image
                    src="/astro-vd-logo.png"
                    alt="AstroVD"
                    width={150}
                    height={38}
                    priority
                    className="h-[30px] max-[339px]:h-[26px] lg:h-9 w-auto object-contain transition-transform"
                  />
                </div>
              </Link>
            </div>

            {/* Center: Navigation Links with Soft Sliding Pill Indicator & Plum/Lotus Colours */}
            {!searchOpen && (
              <div
                ref={navLinksContainerRef}
                onMouseLeave={() => updatePill()}
                className="relative z-10 hidden lg:flex items-center gap-1 xl:gap-2 text-stone-700 font-medium text-sm animate-fadeIn"
              >
                {/* Soft marigold-to-peach sliding pill behind active/hovered link */}
                <div
                  className="absolute top-1 bottom-1 rounded-full bg-gradient-to-r from-[#FFF0DB] to-[#FFE3D1] shadow-2xs pointer-events-none transition-all duration-300 ease-out -z-10"
                  style={{
                    transform: `translateX(${pillStyle.left}px)`,
                    width: `${pillStyle.width}px`,
                    opacity: pillStyle.opacity,
                  }}
                />

                {topNavLinks.map((link) => {
                  const isActive =
                    pathname === link.href ||
                    (link.href !== '/' && pathname?.startsWith(link.href));
                  return (
                    <Link
                      key={link.name}
                      ref={(el) => {
                        linkRefs.current[link.href] = el;
                      }}
                      href={link.href}
                      prefetch={true}
                      onClick={() => {
                        if (link.href === '/appointment') {
                          if (typeof window !== 'undefined') {
                            window.dispatchEvent(new CustomEvent('astro_reset_booking'));
                          }
                        }
                      }}
                      onMouseEnter={() => {
                        updatePill(link.href);
                      }}
                      className={`relative px-3.5 py-1.5 rounded-full transition-colors duration-200 ${
                        isActive
                          ? 'text-[#B8224E] font-bold'
                          : 'text-stone-700 hover:text-[#B8224E] font-medium'
                      }`}
                    >
                      <span>{link.name}</span>
                    </Link>
                  );
                })}

                {/* About Us with Interactive Dropdown (About Us, Gallery, Blog, Contact Us) */}
                <div
                  ref={(el) => {
                    linkRefs.current['/about'] = el;
                    (aboutDropdownRef as any).current = el;
                  }}
                  className="relative"
                  onMouseEnter={() => {
                    updatePill('/about');
                    handleAboutMouseEnter();
                  }}
                  onMouseLeave={handleAboutMouseLeave}
                >
                  <Link
                    href="/about"
                    prefetch={true}
                    onClick={() => {
                      setAboutDropdownOpen(false);
                    }}
                    className={`relative px-3.5 py-1.5 rounded-full flex items-center gap-1.5 transition-colors duration-200 hover:text-[#B8224E] cursor-pointer ${
                      isAboutActive || aboutDropdownOpen
                        ? 'text-[#B8224E] font-bold'
                        : 'text-stone-700 font-medium'
                    }`}
                  >
                    <span>{t('About Us', 'हमारे बारे में')}</span>
                    <span
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setAboutDropdownOpen((prev) => !prev);
                      }}
                      className="p-0.5 hover:text-[#D6246E] transition-colors"
                      title={t('Toggle dropdown', 'ड्रॉपडाउन खोलें')}
                    >
                      {aboutDropdownOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-[#D6246E] transition-transform duration-200" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#D6246E] transition-transform duration-200" />
                      )}
                    </span>
                  </Link>

                  {/* Animated About Us dropdown card (Fades & slides down with coloured icons) */}
                  {aboutDropdownOpen && (
                    <div
                      className="absolute top-full -left-4 pt-2 z-50 animate-dropdown-slide"
                      onMouseEnter={handleAboutMouseEnter}
                      onMouseLeave={handleAboutMouseLeave}
                    >
                      <div
                        className="w-64 rounded-2xl bg-[#FFFDF9]/98 backdrop-blur-2xl border border-amber-300/70 p-2.5 space-y-1"
                        style={{
                          boxShadow:
                            '0 16px 36px -4px rgba(255, 138, 31, 0.18), 0 6px 18px -2px rgba(0, 0, 0, 0.06)',
                        }}
                      >
                        {aboutDropdownItems.map((item) => {
                          const Icon = item.icon;
                          const isSubActive =
                            pathname === item.href ||
                            (item.href !== '/' && pathname?.startsWith(item.href));
                          return (
                            <Link
                              key={item.name}
                              href={item.href}
                              prefetch={true}
                              onClick={() => setAboutDropdownOpen(false)}
                              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group/item ${
                                isSubActive
                                  ? 'bg-gradient-to-r from-[#FFF0DB] to-[#FFE3D1] text-[#D6246E] font-semibold'
                                  : 'text-[#6B4A55] hover:text-[#D6246E] hover:bg-[#FFF3E8]'
                              }`}
                            >
                              <div
                                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 group-hover/item:scale-110 shadow-2xs"
                                style={{
                                  backgroundColor: `${item.color}18`,
                                  color: item.color,
                                }}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs sm:text-sm font-semibold truncate leading-tight">
                                  {item.name}
                                </div>
                                <div className="text-[10px] text-stone-500 truncate mt-0.5">
                                  {item.description}
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Right: Mobile (Search, Globe EN/हिन्दी, Bell) | Desktop/Tablet (md+: full icon set) */}
            <div className="relative z-10 flex items-center gap-1.5 md:gap-2.5 lg:gap-3 shrink-0">
              {/* Mobile Search Icon Button */}
              <button
                type="button"
                onClick={() => {
                  setMobileSearchOpen(true);
                  setTimeout(() => mobileSearchInputRef.current?.focus(), 50);
                }}
                className="relative md:hidden w-10 h-10 rounded-full bg-[#FFF3E8] text-[#6B4A55] flex items-center justify-center cursor-pointer before:content-[''] before:absolute before:-inset-0.5"
                aria-label={t('Search', 'खोजें')}
              >
                <Search className="w-4 h-4 stroke-[2]" />
              </button>

              {/* Mobile Compact Language Switch (text-only: EN or हिन्दी) */}
              <button
                type="button"
                onClick={toggleLanguage}
                className="md:hidden h-8 px-3 rounded-full bg-[#FFF3E8] border border-[#FDBA74]/50 flex items-center justify-center text-[13px] font-semibold text-[#2A1810] whitespace-nowrap cursor-pointer shrink-0"
                aria-label={
                  language === 'en'
                    ? t('Switch language to Hindi', 'भाषा को हिन्दी में बदलें')
                    : t('Switch language to English', 'भाषा को अंग्रेज़ी में बदलें')
                }
              >
                <span>{language === 'en' ? 'EN' : 'हिन्दी'}</span>
              </button>

              {/* Mobile Notification Bell (between Language and Hamburger) */}
              <button
                type="button"
                onClick={() => setMobileBellOpen(true)}
                className="relative md:hidden w-9 h-9 rounded-full bg-[#FFF3E8] text-[#6B4A55] flex items-center justify-center cursor-pointer before:content-[''] before:absolute before:-inset-1"
                aria-label={t('Notifications', 'सूचनाएं')}
              >
                <Bell className="w-4 h-4 stroke-[2]" />
                {mounted && notificationsList.some((n) => !n.read) && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#94170F] border border-white" />
                )}
              </button>

              {/* Mobile Menu Hamburger */}
              <button
                ref={mobileMenuButtonRef}
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                className={`relative md:hidden w-9 h-9 rounded-full flex items-center justify-center cursor-pointer before:content-[''] before:absolute before:-inset-1 ${
                  mobileMenuOpen ? 'bg-[#FFE3D1] text-[#7A1F3D]' : 'bg-[#FFF3E8] text-[#6B4A55]'
                }`}
                aria-label={mobileMenuOpen ? t('Close menu', 'मेनू बंद करें') : t('Open menu', 'मेनू खोलें')}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                {mounted && (liveCartCount > 0 || liveWishlistCount > 0) && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#7A1F3D] border border-white" />
                )}
              </button>

              {/* Search Icon in Soft Peach Circle (Desktop/Tablet only) */}
              <div className="relative shrink-0 hidden md:flex items-center" ref={searchRef}>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen((prev) => !prev);
                    setNotificationOpen(false);
                    setProfileDropdownOpen(false);
                    setAboutDropdownOpen(false);
                  }}
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer shadow-2xs ${
                    searchOpen
                      ? 'bg-[#FFE3D1] text-[#D6246E]'
                      : 'bg-[#FFF3E8] hover:bg-[#FFE3D1] text-[#6B4A55] hover:text-[#D6246E]'
                  }`}
                  aria-label="Search"
                  title={t('Search', 'खोजें')}
                >
                  <Search className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[1.8]" />
                </button>

                {searchOpen && (
                  <form
                    onSubmit={handleSearchSubmit}
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-40 flex items-center bg-white/98 backdrop-blur-xl border border-amber-300 rounded-full px-3.5 py-1.5 shadow-2xl animate-fadeIn w-72 sm:w-80 md:w-96 text-[#3B1E22]"
                    style={{
                      boxShadow: '0 12px 36px -4px rgba(91, 13, 21, 0.2), 0 4px 12px -2px rgba(0, 0, 0, 0.08)',
                    }}
                  >
                    <button
                      type="submit"
                      title={t('Search', 'खोजें')}
                      className="text-[#4A262B] hover:text-[#5B0D15] mr-2 cursor-pointer focus:outline-none shrink-0"
                    >
                      <Search className="w-4 h-4 shrink-0" />
                    </button>
                    <input
                      type="text"
                      autoFocus
                      placeholder={t('Search crystals, services, poojas...', 'क्रिस्टल, सेवाएं या पूजा खोजें...')}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-transparent text-xs sm:text-sm text-[#3B1E22] placeholder-stone-400 focus:outline-none flex-1 min-w-0"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="text-stone-400 hover:text-stone-700 p-0.5 ml-1 cursor-pointer shrink-0"
                        title={t('Clear', 'साफ़ करें')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="text-xs text-stone-500 hover:text-[#5B0D15] font-medium ml-2 px-2.5 py-1 rounded-full hover:bg-stone-100 cursor-pointer shrink-0"
                    >
                      {t('Cancel', 'रद्द करें')}
                    </button>
                  </form>
                )}

                {/* Instant Live Search Results Popover */}
                {searchOpen && trimmedSearch.length > 0 && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute top-full right-0 mt-5 w-80 sm:w-96 rounded-2xl bg-white/98 backdrop-blur-2xl border border-amber-300/80 shadow-2xl p-3 z-50 animate-fadeIn text-[#3B1E22]"
                    style={{
                      boxShadow: '0 16px 40px -4px rgba(91, 13, 21, 0.16), 0 4px 16px -2px rgba(0, 0, 0, 0.08)',
                    }}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between pb-2 border-b border-amber-200/70 text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                      <span>{t('Instant Suggestions', 'त्वरित सुझाव')}</span>
                      <span className="text-[#5B0D15] font-semibold lowercase">
                        "{searchQuery}"
                      </span>
                    </div>

                    {/* Products Suggestions */}
                    {liveMatchingProducts.length > 0 && (
                      <div className="py-2 space-y-1">
                        <div className="text-[10px] uppercase font-bold text-amber-800 tracking-wider px-1">
                          {t('Products', 'सिद्ध उत्पाद')}
                        </div>
                        {liveMatchingProducts.map((prod) => (
                          <Link
                            key={prod.id}
                            href={`/products/${prod.id}`}
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="flex items-center gap-3 p-2 rounded-xl hover:bg-amber-50/80 transition-colors group"
                          >
                            <div className="w-10 h-10 rounded-lg overflow-hidden border border-amber-200/80 shrink-0 bg-stone-100 relative">
                              <img
                                src={prod.image}
                                alt={prod.name}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-[#3B1E22] group-hover:text-[#5B0D15] truncate">
                                {prod.name}
                              </div>
                              <div className="text-[10px] text-stone-500 truncate">
                                {prod.categoryLabel}
                              </div>
                            </div>
                            <div className="text-xs font-extrabold text-[#5B0D15] shrink-0">
                              {prod.price}
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Services Suggestions */}
                    {liveMatchingServices.length > 0 && (
                      <div className="py-2 border-t border-amber-200/70 space-y-1">
                        <div className="text-[10px] uppercase font-bold text-amber-800 tracking-wider px-1">
                          {t('Vedic Consultations & Services', 'परामर्श एवं सेवाएं')}
                        </div>
                        {liveMatchingServices.map((srv) => (
                          <Link
                            key={srv.id}
                            href="/services"
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="flex items-center gap-3 p-2 rounded-xl hover:bg-amber-50/80 transition-colors group"
                          >
                            <div className="w-8 h-8 rounded-lg bg-amber-100/80 text-amber-900 flex items-center justify-center shrink-0">
                              
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-[#3B1E22] group-hover:text-[#5B0D15] truncate">
                                {srv.title}
                              </div>
                              <div className="text-[10px] text-stone-500 truncate">
                                {srv.categoryTag}
                              </div>
                            </div>
                            <div className="text-xs font-bold text-[#5B0D15] shrink-0">
                              {srv.price}
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* No matches state */}
                    {liveMatchingProducts.length === 0 && liveMatchingServices.length === 0 && (
                      <div className="py-4 text-center text-xs text-stone-500">
                        {t('No instant matches found.', 'कोई त्वरित परिणाम नहीं मिला।')}
                      </div>
                    )}

                    {/* View all search results button */}
                    <div className="pt-2 border-t border-amber-200/70">
                      <button
                        type="button"
                        onClick={() => handleSearchSubmit()}
                        className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-50 to-rose-50 hover:from-amber-100 hover:to-rose-100 text-center text-xs font-bold text-[#5B0D15] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <span>{t('Search all store results for', 'सभी उत्पादों में खोजें')} "{searchQuery}"</span>
                        <span>→</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Two-Segment Language Toggle (Desktop/Tablet md+ only) */}
              <div className="hidden md:flex items-center p-0.5 rounded-full bg-[#FFF3E8] border border-[#FDBA74]/50 shadow-2xs shrink-0 select-none">
                <button
                  type="button"
                  onClick={() => {
                    if (language !== 'en') toggleLanguage();
                  }}
                  className={`flex-1 lg:flex-none px-1.5 py-0.5 lg:px-2.5 lg:py-1 rounded-full text-[11px] lg:text-xs font-semibold transition-all duration-200 cursor-pointer ${
                    language === 'en'
                      ? 'bg-gradient-to-r from-[#FF7A18] to-[#F59E0B] text-white shadow-xs'
                      : 'text-[#6B4A55] hover:text-[#D6246E]'
                  }`}
                  aria-label="English language"
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (language !== 'hi') toggleLanguage();
                  }}
                  className={`flex-1 lg:flex-none px-1.5 py-0.5 lg:px-2.5 lg:py-1 rounded-full text-[11px] lg:text-xs font-semibold transition-all duration-200 cursor-pointer ${
                    language === 'hi'
                      ? 'bg-gradient-to-r from-[#FF7A18] to-[#F59E0B] text-white shadow-xs'
                      : 'text-[#6B4A55] hover:text-[#D6246E]'
                  }`}
                  aria-label="Hindi language"
                >
                  HI
                </button>
              </div>

              {/* Notification Bell in Top Right Corner (Desktop only when signed in) */}
              {mounted && user && (
              <div className="relative shrink-0 hidden lg:block" ref={notificationRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotificationOpen((prev) => !prev);
                    setProfileDropdownOpen(false);
                    setSearchOpen(false);
                  }}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-700 hover:text-[#5B0D15] transition-colors relative cursor-pointer"
                  aria-label="Notifications"
                  title={t('Notifications', 'सूचनाएं')}
                >
                  <Bell className="w-5 h-5 stroke-[1.8]" />
{mounted && unreadNotificationsCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-[#E11D48] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>

                {/* Notifications Popover Dropdown (Exact Same as Admin Dashboard) */}
                {notificationOpen && (
                  <>
                    {/* Backdrop overlay for closing on click outside / blank space */}
                    <div
                      className="fixed inset-0 z-40 cursor-default"
                      onClick={() => setNotificationOpen(false)}
                      aria-hidden="true"
                    />
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-full right-0 mt-3 w-80 sm:w-88 rounded-2xl bg-white shadow-xl border border-stone-200 p-4 z-50 animate-fadeIn space-y-3"
                    >
                    <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-stone-900">
                          {t('Notifications', 'सूचनाएं')}
                        </span>
{unreadNotificationsCount > 0 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                            {unreadNotificationsCount} {t('new', 'नई')}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {t('Live Updates', 'सक्रिय')}
                      </span>
                    </div>

<div className="space-y-1.5 text-xs max-h-72 overflow-y-auto">
                      {/* Actionable Profile Incomplete Notification Card for normal seekers if applicable */}
                      {isProfileIncomplete && (
                        <div
                          onClick={() => {
                            setNotificationOpen(false);
                            setProfileModalOpen(true);
                          }}
                          className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs cursor-pointer hover:shadow-xs transition-all flex items-start gap-2.5"
                        >
                          <span className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-[#E11D48]" />
                          <div className="flex-1 min-w-0">
                            <div className="font-bold text-[#800000] truncate">
                              {t('Complete Your Kundli Profile', 'जन्म विवरण पूर्ण करें')}
                            </div>
                            <div className="text-[11px] text-stone-600 truncate mt-0.5">
                              {t('Add birth details for accurate predictions • Action Needed', 'सटीक फल हेतु जन्म विवरण दर्ज करें')}
                            </div>
                          </div>
                        </div>
                      )}

                      {notificationsList.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => handleNavbarNotificationClick(item)}
                          className="p-2.5 rounded-xl cursor-pointer border border-transparent hover:bg-stone-50 transition-all flex items-start gap-2.5 group"
                        >
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                              item.read ? 'bg-stone-300' : 'bg-[#E11D48]'
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="font-bold text-stone-900 truncate group-hover:text-[#5B0D15] transition-colors">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-stone-500 truncate mt-0.5">
                              {item.description} {item.time ? `• ${item.time}` : ''}
                            </div>
                          </div>
                        </div>
                      ))}

                      {notificationsList.length === 0 && !isProfileIncomplete && (
                        <p className="text-stone-400 text-center py-4 text-xs">
                          {t('No new notifications', 'कोई नई सूचना नहीं है')}
                        </p>
                      )}
                    </div>
                    <div className="pt-2 border-t border-stone-200/80 text-center">
                      <Link
                        href={user ? (user.role === 'ADMIN' || user.role === 'SUPERADMIN' ? '/admin' : '/dashboard') : '/appointment'}
                        prefetch={true}
                        onClick={() => setNotificationOpen(false)}
                        className="text-[11px] font-bold text-[#5B0D15] hover:text-[#3B1E22] hover:underline"
                      >
                        {user
                          ? t('View All in Dashboard →', 'डैशबोर्ड में सभी देखें →')
                          : t('Explore Consultations & Store →', 'परामर्श एवं स्टोर देखें →')}
                      </Link>
                    </div>
                  </div>
                </>
                )}
              </div>
              )}

              {/* Wishlist in Soft Peach Circle (Desktop/Tablet md+ only) */}
              <Link
                href="/wishlist"
                prefetch={true}
                id="nav-wishlist-btn"
                className={`hidden md:flex shrink-0 w-10 h-10 rounded-full items-center justify-center transition-all duration-200 relative cursor-pointer shadow-2xs ${
                  pathname === '/wishlist' || (mounted && liveWishlistCount > 0)
                    ? 'bg-[#FFE3D1] text-[#94170F]'
                    : 'bg-[#FFF3E8] hover:bg-[#FFE3D1] text-[#6B4A55] hover:text-[#94170F]'
                }`}
                aria-label="Wishlist"
                title={t('Wishlist', 'विशलिस्ट')}
              >
                <Heart
                  className={`w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[1.8] transition-all duration-300 ${
                    mounted && (pathname === '/wishlist' || liveWishlistCount > 0)
                      ? 'fill-[#94170F] text-[#94170F]'
                      : 'text-[#6B4A55]'
                  } ${wishlistPopping ? 'animate-heart-pop' : ''}`}
                />
                {mounted && liveWishlistCount > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#94170F] text-white text-[10px] font-bold flex items-center justify-center shadow-xs border-2 border-white ${
                      wishlistPopping ? 'animate-heart-pop' : ''
                    }`}
                  >
                    {liveWishlistCount}
                  </span>
                )}
              </Link>

              {/* Shopping Cart in Soft Peach Circle (Desktop/Tablet md+ only) */}
              <Link
                href="/cart"
                prefetch={true}
                id="nav-cart-btn"
                data-nav-cart="true"
                className="hidden md:flex shrink-0 w-10 h-10 rounded-full bg-[#FFF3E8] hover:bg-[#FFE3D1] text-[#6B4A55] hover:text-[#D6246E] items-center justify-center transition-all duration-200 relative cursor-pointer shadow-2xs"
                aria-label="Shopping Cart"
                title={t('Cart', 'कार्ट')}
              >
                <ShoppingCart className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[1.8]" />
                {mounted && liveCartCount > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D6246E] text-white text-[10px] font-bold flex items-center justify-center shadow-xs ${
                      cartPopping ? 'animate-badge-pop' : ''
                    }`}
                  >
                    {liveCartCount}
                  </span>
                )}
              </Link>

              {/* User Avatar Menu OR Dedicated "Sign Up" Pill Button (Desktop only; in menu on mobile) */}
              {mounted && user ? (
                <div className="relative shrink-0 hidden lg:block" ref={profileDropdownRef}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setProfileDropdownOpen((prev) => !prev);
                      setSearchOpen(false);
                    }}
                    className="flex items-center justify-center p-0.5 rounded-full border border-amber-300/80 bg-white/85 hover:bg-white text-[#3B1E22] shadow-xs hover:shadow-md transition-all cursor-pointer group active:scale-95"
                    aria-label="User account menu"
                    aria-expanded={profileDropdownOpen}
                    title={user.name || user.email || 'Account'}
                  >
                    <div
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full ${getAvatarBackground(
                        user.role
                      )} font-bold flex items-center justify-center shadow-inner border ring-2 ring-amber-100/60 shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                        getInitials(user.name).length > 1
                          ? 'text-[11px] sm:text-xs tracking-tight'
                          : 'text-xs sm:text-sm font-extrabold'
                      }`}
                    >
                      {getInitials(user.name)}
                    </div>
                  </button>

                  {/* Profile Menu Dropdown */}
                  {profileDropdownOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-full right-0 mt-5 w-72 rounded-2xl bg-white/98 backdrop-blur-2xl border border-amber-200/90 shadow-2xl p-3 z-50 animate-fadeIn text-[#3B1E22]"
                      style={{
                        boxShadow: '0 20px 45px -4px rgba(91, 13, 21, 0.16), 0 8px 24px -2px rgba(0, 0, 0, 0.08)',
                      }}
                    >
                      {/* Identity Card */}
                      <div className="flex items-center gap-3 p-3 bg-stone-50/80 rounded-xl border border-stone-200/80 mb-2">
                        <div
                          className={`w-10 h-10 rounded-full ${getAvatarBackground(
                            user.role
                          )} font-semibold flex items-center justify-center shadow-2xs border border-white/80 ring-1 ring-stone-200 shrink-0 ${
                            getInitials(user.name).length > 1
                              ? 'text-xs tracking-tight'
                              : 'text-sm font-bold'
                          }`}
                        >
                          {getInitials(user.name)}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-semibold text-stone-900 truncate tracking-tight">{user.name}</span>
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-amber-50 text-amber-900 border border-amber-200/80 uppercase tracking-wider shrink-0">
                              {user.role === 'ADMIN' ? 'Admin' : user.role === 'SUPERADMIN' ? 'Superadmin' : (user.role || 'Member')}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-500 font-normal truncate">{user.email}</p>
                        </div>
                      </div>


                      {/* Quick Navigation Items */}
                      <div className="space-y-0.5 text-xs text-stone-700">
                        {(user.role === 'ADMIN' || user.role === 'SUPERADMIN') && (
                          <Link
                            href="/admin"
                            prefetch={true}
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#5B0D15]/5 hover:bg-[#5B0D15]/10 text-[#5B0D15] border border-[#5B0D15]/15 font-semibold text-xs transition-colors mb-1.5"
                          >
                            <ShieldCheck className="w-4 h-4 text-[#5B0D15] shrink-0" />
                            <span>Admin Control Panel</span>
                          </Link>
                        )}
                        {user.role === 'ADMIN' || user.role === 'SUPERADMIN' ? (
                          <>
                            <Link
                              href="/admin?tab=bookings"
                              prefetch={true}
                              onClick={() => {
                                setProfileDropdownOpen(false);
                                if (typeof window !== 'undefined') {
                                  localStorage.setItem('astrovd_admin_active_tab', 'bookings');
                                  window.dispatchEvent(
                                    new CustomEvent('astro-admin-tab-change', { detail: 'bookings' })
                                  );
                                }
                              }}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-stone-100/80 transition-colors"
                            >
                              <Calendar className="w-4 h-4 text-[#5B0D15]" />
                              <span>{t('Booking', 'बुकिंग')}</span>
                            </Link>
                            <Link
                              href="/admin?tab=orders"
                              prefetch={true}
                              onClick={() => {
                                setProfileDropdownOpen(false);
                                if (typeof window !== 'undefined') {
                                  localStorage.setItem('astrovd_admin_active_tab', 'orders');
                                  window.dispatchEvent(
                                    new CustomEvent('astro-admin-tab-change', { detail: 'orders' })
                                  );
                                }
                              }}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-stone-100/80 transition-colors"
                            >
                              <ShoppingCart className="w-4 h-4 text-stone-600" />
                              <span>{t('Orders', 'ऑर्डर्स')}</span>
                            </Link>
                            <Link
                              href="/admin?tab=availability"
                              prefetch={true}
                              onClick={() => {
                                setProfileDropdownOpen(false);
                                if (typeof window !== 'undefined') {
                                  localStorage.setItem('astrovd_admin_active_tab', 'availability');
                                  window.dispatchEvent(
                                    new CustomEvent('astro-admin-tab-change', { detail: 'availability' })
                                  );
                                }
                              }}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-stone-100/80 transition-colors"
                            >
                              <Video className="w-4 h-4 text-[#5B0D15]" />
                              <span>{t('Meeting', 'मीटिंग')}</span>
                            </Link>
                          </>
                        ) : (
                          <>
                            <Link
                              href="/dashboard"
                              prefetch={true}
                              onClick={() => {
                                setProfileDropdownOpen(false);
                                if (typeof window !== 'undefined') {
                                  window.dispatchEvent(new CustomEvent('astro-auth-change'));
                                  window.dispatchEvent(new CustomEvent('astro-tab-change', { detail: 'overview' }));
                                }
                              }}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-amber-500/10 text-[#5B0D15] font-bold hover:bg-amber-500/20 transition-colors"
                            >
                              <UserIcon className="w-4 h-4 text-[#5B0D15]" />
                              <span>Customer Dashboard</span>
                            </Link>
                            <Link
                              href="/dashboard?tab=consultations"
                              prefetch={true}
                              onClick={() => {
                                setProfileDropdownOpen(false);
                                if (typeof window !== 'undefined') {
                                  window.dispatchEvent(new CustomEvent('astro-tab-change', { detail: 'consultations' }));
                                }
                              }}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-stone-100/80 transition-colors"
                            >
                              <Compass className="w-4 h-4 text-[#5B0D15]" />
                              <span>{t('My Consultations', 'मेरे परामर्श')}</span>
                            </Link>
                            <Link
                              href="/dashboard?tab=orders"
                              prefetch={true}
                              onClick={() => {
                                setProfileDropdownOpen(false);
                                if (typeof window !== 'undefined') {
                                  window.dispatchEvent(new CustomEvent('astro-tab-change', { detail: 'orders' }));
                                }
                              }}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-stone-100/80 transition-colors"
                            >
                              <ShoppingCart className="w-4 h-4 text-stone-600" />
                              <span>{t('My Orders', 'मेरे ऑर्डर्स')}</span>
                            </Link>
                            <Link
                              href="/wishlist"
                              prefetch={true}
                              onClick={() => setProfileDropdownOpen(false)}
                              className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-stone-100/80 transition-colors"
                            >
                              <div className="flex items-center gap-2.5">
                                <Heart className={`w-4 h-4 text-[#94170F] ${liveWishlistCount > 0 ? 'fill-[#94170F]' : ''}`} />
                                <span>{t('My Wishlist', 'मेरी विशलिस्ट')}</span>
                              </div>
                              {mounted && liveWishlistCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#94170F]/10 text-[#94170F]">
                                  {liveWishlistCount}
                                </span>
                              )}
                            </Link>
                          </>
                        )}
                      </div>

                        

                      {/* Divider */}
                      <div className="border-t border-stone-200/80 my-2" />

                      {/* Logout Action */}
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 text-rose-600" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden lg:flex items-center shrink-0">
                  <button
                    onClick={() => {
                      setAuthMode('register');
                      setAuthModalOpen(true);
                    }}
                    className="shine shine-sm px-4 sm:px-5 py-2 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] tracking-wide shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] transition-all transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-[#F5C252] shrink-0" />
                    <span className="text-shiny-gold font-bold">{t('Sign Up', 'साइन अप')}</span>
                  </button>
                </div>
              )}

              {/* Mobile Menu Hamburger (hidden on <md since Menu is in Bottom Tab Bar; shown on md:..lg: tablet) */}
              <button
                ref={mobileMenuButtonRef}
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="relative shrink-0 hidden md:flex lg:hidden w-9 h-9 rounded-full bg-[#FFF3E8] text-[#6B4A55] hover:text-[#D6246E] items-center justify-center focus:outline-none cursor-pointer before:content-[''] before:absolute before:-inset-1"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </nav>

          {/* Mobile Bottom Tab Bar (< 768px only) */}
          {mounted && !isKeyboardOpen && !['/cart', '/booking', '/checkout'].some((p) => pathname?.startsWith(p)) && createPortal(
            <nav
              aria-label={t('Mobile navigation', 'मोबाइल नेविगेशन')}
              className="md:hidden fixed bottom-0 left-0 right-0 z-[950] bg-white border-t border-black/[0.06] shadow-[0_-4px_16px_rgba(60,20,10,0.08)] grid grid-cols-5 items-center"
              style={{
                height: 'calc(64px + env(safe-area-inset-bottom))',
                paddingBottom: 'env(safe-area-inset-bottom)',
              }}
            >
              {/* 1. Home */}
              {(() => {
                const isHomeActive = pathname === '/';
                return (
                  <Link
                    href="/"
                    prefetch={true}
                    aria-current={isHomeActive ? 'page' : undefined}
                    className={`relative flex flex-col items-center justify-center min-h-[48px] gap-0.5 ${
                      isHomeActive ? 'text-[#7A1F3D] font-bold' : 'text-[#6B5B53] font-medium'
                    }`}
                  >
                    <span
                      className={`absolute top-0 w-5 h-[3px] rounded-full bg-[#7A1F3D] transition-all duration-150 motion-reduce:transition-none ${
                        isHomeActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                      }`}
                    />
                    <Compass className="w-6 h-6 stroke-[1.9]" fill={isHomeActive ? 'currentColor' : 'none'} />
                    <span className="text-[11px] leading-none">{t('Home', 'होम')}</span>
                  </Link>
                );
              })()}

              {/* 2. Services (no count badge) */}
              {(() => {
                const isServicesActive = Boolean(pathname?.startsWith('/services'));
                return (
                  <Link
                    href="/services"
                    prefetch={true}
                    aria-current={isServicesActive ? 'page' : undefined}
                    className={`relative flex flex-col items-center justify-center min-h-[48px] gap-0.5 ${
                      isServicesActive ? 'text-[#7A1F3D] font-bold' : 'text-[#6B5B53] font-medium'
                    }`}
                  >
                    <span
                      className={`absolute top-0 w-5 h-[3px] rounded-full bg-[#7A1F3D] transition-all duration-150 motion-reduce:transition-none ${
                        isServicesActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                      }`}
                    />
                    <Sparkles className="w-6 h-6 stroke-[1.9]" fill={isServicesActive ? 'currentColor' : 'none'} />
                    <span className="text-[11px] leading-none">{t('Services', 'सेवाएं')}</span>
                  </Link>
                );
              })()}

              {/* 3. Consult (Raised Center Button with CalendarCheck) */}
              {(() => {
                const isConsultActive = ['/appointment', '/consultation', '/booking'].some((p) => pathname?.startsWith(p));
                return (
                  <Link
                    href="/appointment"
                    prefetch={true}
                    aria-current={isConsultActive ? 'page' : undefined}
                    aria-label={t('Book a consultation', 'परामर्श बुक करें')}
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        window.dispatchEvent(new CustomEvent('astro_reset_booking'));
                      }
                    }}
                    className={`flex flex-col items-center justify-center min-h-[48px] text-[#7A1F3D] ${
                      isConsultActive ? 'font-bold' : 'font-semibold'
                    }`}
                  >
                    <div
                      className={`shine shine-sm -mt-[18px] w-14 h-14 rounded-full bg-gradient-to-b from-[#79243b] to-[#5B0D15] border-[3px] border-[#E0A83C] flex items-center justify-center text-[#FFF8EE] transition-shadow ${
                        isConsultActive
                          ? 'shadow-[0_0_0_4px_rgba(224,168,60,0.28),0_6px_16px_rgba(121,36,59,0.35)]'
                          : 'shadow-[0_6px_16px_rgba(121,36,59,0.35)]'
                      }`}
                    >
                      <CalendarCheck className="w-[26px] h-[26px] stroke-[2]" />
                    </div>
                    <span className="text-[11px] leading-none mt-1">{t('Consult', 'परामर्श')}</span>
                  </Link>
                );
              })()}

              {/* 4. Products */}
              {(() => {
                const isProductsActive = ['/products', '/shop', '/cart', '/wishlist'].some((p) => pathname?.startsWith(p));
                return (
                  <Link
                    href="/products"
                    prefetch={true}
                    aria-current={isProductsActive ? 'page' : undefined}
                    className={`relative flex flex-col items-center justify-center min-h-[48px] gap-0.5 ${
                      isProductsActive ? 'text-[#7A1F3D] font-bold' : 'text-[#6B5B53] font-medium'
                    }`}
                  >
                    <span
                      className={`absolute top-0 w-5 h-[3px] rounded-full bg-[#7A1F3D] transition-all duration-150 motion-reduce:transition-none ${
                        isProductsActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                      }`}
                    />
                    <ShoppingBag className="w-6 h-6 stroke-[1.9]" fill={isProductsActive ? 'currentColor' : 'none'} />
                    <span className="text-[11px] leading-none">{t('Products', 'उत्पाद')}</span>
                  </Link>
                );
              })()}

              {/* 5. Profile / Login */}
              {(() => {
                const isProfileActive = ['/profile', '/dashboard', '/admin', '/login', '/signup'].some((p) => pathname?.startsWith(p));
                if (mounted && user) {
                  return (
                    <Link
                      href={user.role === 'ADMIN' || user.role === 'SUPERADMIN' ? '/admin' : '/dashboard'}
                      prefetch={true}
                      aria-current={isProfileActive ? 'page' : undefined}
                      className={`relative flex flex-col items-center justify-center min-h-[48px] gap-0.5 ${
                        isProfileActive ? 'text-[#7A1F3D] font-bold' : 'text-[#6B5B53] font-medium'
                      }`}
                    >
                      <span
                        className={`absolute top-0 w-5 h-[3px] rounded-full bg-[#7A1F3D] transition-all duration-150 motion-reduce:transition-none ${
                          isProfileActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                        }`}
                      />
                      <div
                        className={`w-6 h-6 rounded-full bg-[#79243b] text-[#FFF8EE] text-[11px] font-bold flex items-center justify-center ${
                          isProfileActive ? 'ring-2 ring-[#7A1F3D] ring-offset-1' : ''
                        }`}
                      >
                        {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                      </div>
                      <span className="text-[11px] leading-none">{t('Profile', 'प्रोफ़ाइल')}</span>
                    </Link>
                  );
                }
                return (
                  <button
                    type="button"
                    aria-current={isProfileActive ? 'page' : undefined}
                    onClick={() => {
                      setAuthMode('login');
                      setAuthModalOpen(true);
                    }}
                    className={`relative flex flex-col items-center justify-center min-h-[48px] gap-0.5 cursor-pointer ${
                      isProfileActive ? 'text-[#7A1F3D] font-bold' : 'text-[#6B5B53] font-medium'
                    }`}
                  >
                    <span
                      className={`absolute top-0 w-5 h-[3px] rounded-full bg-[#7A1F3D] transition-all duration-150 motion-reduce:transition-none ${
                        isProfileActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                      }`}
                    />
                    <UserIcon className="w-6 h-6 stroke-[1.9]" fill={isProfileActive ? 'currentColor' : 'none'} />
                    <span className="text-[11px] leading-none">{t('Login', 'लॉगिन')}</span>
                  </button>
                );
              })()}
            </nav>,
            document.body
          )}

          {/* Mobile Search Slide-Down Overlay (< 768px) */}
          {mounted && mobileSearchOpen && createPortal(
            (() => {
              const isServicesRoute = pathname?.startsWith('/services');
              const normalizedQ = debouncedMobileQuery.trim().replace(/\s+/g, ' ').toLowerCase();
              const matchingServices = isServicesRoute && normalizedQ
                ? SERVICES_CATALOGUE.filter((s) => {
                    const haystack = [
                      s.title,
                      s.categoryTag,
                      s.desc,
                      s.id,
                    ]
                      .filter(Boolean)
                      .join(' ')
                      .toLowerCase();
                    return haystack.includes(normalizedQ);
                  }).slice(0, 8)
                : [];

              const applyServicesSearch = (q: string) => {
                const cleaned = q.trim().replace(/\s+/g, ' ');
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('astro-services-search', { detail: cleaned }));
                }
                router.replace(cleaned ? `/services?q=${encodeURIComponent(cleaned)}` : '/services');
                setMobileSearchOpen(false);
              };

              return (
                <div className="md:hidden fixed inset-0 z-[1000]">
                  <div
                    className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
                    onClick={() => setMobileSearchOpen(false)}
                  />
                  <div
                    className="relative z-10 w-full bg-white shadow-xl border-b border-[#EAE0D0] p-4 max-h-[85dvh] overflow-y-auto"
                    style={{ paddingTop: 'calc(16px + env(safe-area-inset-top))' }}
                  >
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (isServicesRoute) {
                          applyServicesSearch(mobileSearchQuery);
                          return;
                        }
                        if (mobileSearchQuery.trim()) {
                          if (typeof window !== 'undefined') {
                            window.dispatchEvent(
                              new CustomEvent('astro-search-change', { detail: mobileSearchQuery.trim() })
                            );
                          }
                          router.push(`/products?search=${encodeURIComponent(mobileSearchQuery.trim())}`);
                          setMobileSearchOpen(false);
                          setMobileSearchQuery('');
                        }
                      }}
                      className="flex items-center gap-2"
                    >
                      <div className="flex-1 flex items-center bg-[#FFFDF9] rounded-full border border-amber-300/90 px-3.5 h-12 shadow-xs">
                        <Search className="w-4 h-4 text-[#4A262B] mr-2 shrink-0" />
                        <input
                          ref={mobileSearchInputRef}
                          type="text"
                          placeholder={
                            isServicesRoute
                              ? t('Search services (e.g. Kundli)', 'सेवाएं खोजें (उदा. कुंडली)')
                              : t('Search crystals, bracelets, pooja...', 'क्रिस्टल, ब्रेसलेट, पूजा खोजें...')
                          }
                          value={mobileSearchQuery}
                          onChange={(e) => setMobileSearchQuery(e.target.value)}
                          className="bg-transparent text-[16px] text-[#3B1E22] placeholder-stone-400 focus:outline-none w-full"
                        />
                        {mobileSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setMobileSearchQuery('')}
                            className="text-stone-400 hover:text-stone-700 ml-1 cursor-pointer"
                            aria-label="Clear search"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setMobileSearchOpen(false)}
                        className="h-11 px-3 text-sm font-semibold text-[#7A1F3D] cursor-pointer shrink-0"
                      >
                        {t('Cancel', 'रद्द करें')}
                      </button>
                    </form>

                    {/* Route-aware live Services results */}
                    {isServicesRoute && normalizedQ && (
                      <div className="mt-3 divide-y divide-stone-100">
                        {matchingServices.length === 0 ? (
                          <p className="py-4 text-center text-xs text-stone-500">
                            {t(`No services found for "${debouncedMobileQuery.trim()}"`, `"${debouncedMobileQuery.trim()}" के लिए कोई सेवा नहीं मिली`)}
                          </p>
                        ) : (
                          <>
                            {matchingServices.map((srv) => (
                              <Link
                                key={srv.id}
                                href={`/services/${srv.id}`}
                                onClick={() => setMobileSearchOpen(false)}
                                className="flex items-center gap-3 py-2.5 px-1 hover:bg-[#FFF8EE] rounded-xl transition-colors"
                              >
                                <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-stone-100 shrink-0">
                                  <Image
                                    src={srv.image || '/services/consultation.jpg'}
                                    alt={srv.title}
                                    fill
                                    unoptimized
                                    className="object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-[#2A1810] truncate">{srv.title}</p>
                                  <p className="text-xs text-stone-500 truncate">{srv.categoryTag}</p>
                                </div>
                                <span className="text-xs font-bold text-[#7A1F3D] shrink-0">
                                  {srv.price}
                                </span>
                              </Link>
                            ))}
                            <button
                              type="button"
                              onClick={() => applyServicesSearch(mobileSearchQuery)}
                              className="w-full py-3 text-center text-xs font-bold text-[#7A1F3D] cursor-pointer"
                            >
                              {t('Show all results →', 'सभी परिणाम देखें →')}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })(),
            document.body
          )}

          {/* Mobile Notifications Bottom Sheet (< 768px) */}
          {mounted && mobileBellOpen && createPortal(
            <div className="md:hidden fixed inset-0 z-[1000] flex items-end justify-center">
              <div
                className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
                onClick={() => setMobileBellOpen(false)}
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-label={t('Notifications', 'सूचनाएं')}
                className="relative z-10 w-full bg-[#FFFDF9] rounded-t-[24px] shadow-2xl border-t border-[#EAE0D0] max-h-[80dvh] overflow-y-auto overscroll-contain p-4"
                style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
              >
                <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3" />
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-serif font-bold text-lg text-[#2A1810]">
                    {t('Notifications', 'सूचनाएं')}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setMobileBellOpen(false)}
                    className="w-11 h-11 rounded-full bg-[#FFF3E8] text-[#6B4A55] flex items-center justify-center cursor-pointer"
                    aria-label={t('Close', 'बंद करें')}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {notificationsList.length === 0 ? (
                  <p className="text-sm text-stone-500 py-8 text-center">
                    {t('No notifications yet.', 'अभी कोई सूचना नहीं है।')}
                  </p>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {notificationsList.map((n) => (
                      <div key={n.id} className="py-3 space-y-1">
                        <p className="text-sm font-semibold text-[#2A1810]">{n.title}</p>
                        <p className="text-xs text-stone-600">{n.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>,
            document.body
          )}

          {/* Mobile Menu Bottom Sheet (88dvh, rendered via portal to document.body) */}
          {mounted && createPortal(
            <div
              className={`lg:hidden fixed inset-0 z-[1000] flex items-end justify-center transition-opacity duration-200 ease-out motion-reduce:transition-none ${
                mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
              }`}
              aria-hidden={!mobileMenuOpen}
            >
              {/* Dark Translucent Backdrop */}
              <div
                className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
                onClick={() => {
                  setMobileMenuOpen(false);
                  mobileMenuButtonRef.current?.focus();
                }}
              />

              {/* Bottom Sheet */}
              <div
                ref={mobileDrawerRef}
                id="mobile-nav-drawer"
                role="dialog"
                aria-modal="true"
                aria-label={t('Menu', 'मेनू')}
                className={`relative z-10 w-full h-[88dvh] bg-[#FFFDF9] rounded-t-[24px] shadow-2xl border-t border-[#EAE0D0] flex flex-col overflow-y-auto overscroll-contain transition-transform duration-200 ease-out motion-reduce:transition-none ${
                  mobileMenuOpen ? 'translate-y-0' : 'translate-y-full'
                }`}
                style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
              >
                <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mt-3 mb-1 shrink-0" />
                {/* 1. Header Row: Title "Menu" + Close X */}
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#EAE0D0]/80 shrink-0">
                  <span className="font-serif font-bold text-lg text-[#2A1810]">
                    {t('Menu', 'मेनू')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      mobileMenuButtonRef.current?.focus();
                    }}
                    className="w-11 h-11 rounded-full bg-[#FFF3E8] text-[#6B4A55] hover:text-[#D6246E] flex items-center justify-center cursor-pointer"
                    aria-label={t('Close menu', 'मेनू बंद करें')}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-4 space-y-4 flex-1">
                  {/* 2. Search Field */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (mobileSearchQuery.trim()) {
                        if (typeof window !== 'undefined') {
                          window.dispatchEvent(
                            new CustomEvent('astro-search-change', { detail: mobileSearchQuery.trim() })
                          );
                        }
                        router.push(`/products?search=${encodeURIComponent(mobileSearchQuery.trim())}`);
                        setMobileMenuOpen(false);
                        setMobileSearchQuery('');
                      }
                    }}
                    className="flex items-center bg-white rounded-full border border-amber-300/90 px-3.5 py-2.5 shadow-sm"
                  >
                    <Search className="w-4 h-4 text-[#4A262B] mr-2 shrink-0" />
                    <input
                      type="text"
                      placeholder={t('Search crystals, bracelets, pooja...', 'क्रिस्टल, ब्रेसलेट, पूजा खोजें...')}
                      value={mobileSearchQuery}
                      onChange={(e) => setMobileSearchQuery(e.target.value)}
                      className="bg-transparent text-sm text-[#3B1E22] placeholder-stone-400 focus:outline-none w-full"
                    />
                    {mobileSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setMobileSearchQuery('')}
                        className="text-stone-400 hover:text-stone-700 ml-1 cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </form>

                  {/* 3. Primary Links (52px tall, 17px text) */}
                  <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
                    {topNavLinks.map((link) => {
                      const isActive = pathname === link.href;
                      return (
                        <Link
                          key={link.name}
                          href={link.href}
                          prefetch={true}
                          onClick={() => {
                            setMobileMenuOpen(false);
                            if (link.href === '/appointment' && typeof window !== 'undefined') {
                              window.dispatchEvent(new CustomEvent('astro_reset_booking'));
                            }
                          }}
                          className={`min-h-[52px] px-4 rounded-xl text-[17px] font-semibold flex items-center transition-colors ${
                            isActive
                              ? 'bg-gradient-to-r from-[#FFF0DB] to-[#FFE3D1] text-[#D6246E]'
                              : 'text-[#6B4A55] hover:bg-[#FFF3E8]'
                          }`}
                        >
                          {link.name}
                        </Link>
                      );
                    })}

                    {/* About Us Sub-links (flat list on mobile, no dropdown or icons) */}
                    {aboutDropdownItems.map((item) => {
                      const isSubActive = pathname === item.href;
                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          prefetch={true}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`min-h-[52px] px-4 rounded-xl text-[17px] font-semibold flex items-center transition-colors ${
                            isSubActive
                              ? 'bg-gradient-to-r from-[#FFF0DB] to-[#FFE3D1] text-[#D6246E]'
                              : 'text-[#6B4A55] hover:bg-[#FFF3E8]'
                          }`}
                        >
                          <span>{item.name}</span>
                        </Link>
                      );
                    })}
                  </nav>

                  {/* 4. Quick Actions Row: Wishlist & Cart */}
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/wishlist"
                      prefetch={true}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`min-h-[44px] flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        pathname === '/wishlist'
                          ? 'bg-gradient-to-r from-[#FFF0DB] to-[#FFE3D1] text-[#94170F]'
                          : 'bg-[#FFF3E8]/70 text-[#6B4A55] hover:bg-[#FFF3E8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Heart className={`w-4 h-4 ${liveWishlistCount > 0 ? 'fill-[#94170F] text-[#94170F]' : 'text-[#94170F]'}`} />
                        <span>{t('Wishlist', 'विशलिस्ट')}</span>
                      </div>
                      {liveWishlistCount > 0 && (
                        <span className="min-w-[20px] h-[20px] px-1 rounded-full bg-[#94170F] text-white text-[10px] font-bold flex items-center justify-center">
                          {liveWishlistCount}
                        </span>
                      )}
                    </Link>
                    <Link
                      href="/cart"
                      prefetch={true}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`min-h-[44px] flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        pathname === '/cart'
                          ? 'bg-gradient-to-r from-[#FFF0DB] to-[#FFE3D1] text-[#D6246E]'
                          : 'bg-[#FFF3E8]/70 text-[#6B4A55] hover:bg-[#FFF3E8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <ShoppingCart className="w-4 h-4 text-[#D6246E]" />
                        <span>{t('Cart', 'कार्ट')}</span>
                      </div>
                      {liveCartCount > 0 && (
                        <span className="min-w-[20px] h-[20px] px-1 rounded-full bg-[#D6246E] text-white text-[10px] font-bold flex items-center justify-center">
                          {liveCartCount}
                        </span>
                      )}
                    </Link>
                  </div>

                  {/* 5. Language Toggle EN / HI */}
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFF3E8]/60 border border-[#FDBA74]/40">
                    <span className="text-xs font-semibold text-[#6B4A55]">{t('Language', 'भाषा')}</span>
                    <div className="flex items-center p-0.5 rounded-full bg-[#FFF3E8] border border-[#FDBA74]/50 select-none">
                      <button
                        type="button"
                        onClick={() => {
                          if (language !== 'en') toggleLanguage();
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          language === 'en'
                            ? 'bg-gradient-to-r from-[#FF7A18] to-[#F59E0B] text-white shadow-xs'
                            : 'text-[#6B4A55]'
                        }`}
                      >
                        EN
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (language !== 'hi') toggleLanguage();
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          language === 'hi'
                            ? 'bg-gradient-to-r from-[#FF7A18] to-[#F59E0B] text-white shadow-xs'
                            : 'text-[#6B4A55]'
                        }`}
                      >
                        HI
                      </button>
                    </div>
                  </div>

                  {/* 6. Divider + Profile Row (if logged in) OR Full-Width Sign Up Button */}
                  <div className="border-t border-amber-200/70 pt-3">
                    {user ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[#FFF3E8]/70 border border-amber-200/60">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#79243b] to-[#5B0D15] text-[#F5C252] flex items-center justify-center font-bold text-sm shrink-0">
                            {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-[#3B1E22] truncate">
                              {user.name || user.email}
                            </p>
                            <p className="text-xs text-stone-500 truncate">{user.email}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Link
                            href={user.role === 'ADMIN' || user.role === 'SUPERADMIN' ? '/admin' : '/dashboard'}
                            prefetch={true}
                            onClick={() => setMobileMenuOpen(false)}
                            className="min-h-[44px] px-3 rounded-xl bg-white border border-amber-200 text-xs font-semibold text-[#5B0D15] flex items-center justify-center gap-1.5"
                          >
                            <UserIcon className="w-4 h-4" />
                            <span>{t('Dashboard', 'डैशबोर्ड')}</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setMobileMenuOpen(false);
                              performLogout();
                            }}
                            className="min-h-[44px] px-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>{t('Sign Out', 'साइन आउट')}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setAuthMode('register');
                          setAuthModalOpen(true);
                        }}
                        className="shine shine-sm w-full min-h-[48px] px-5 py-3 rounded-full bg-[#79243b] border-[1.5px] border-[#F5C252] tracking-wide shadow-[0_0_12px_rgba(245,194,82,0.35)] cursor-pointer inline-flex items-center justify-center gap-2"
                      >
                        <UserIcon className="w-4 h-4 text-[#F5C252] shrink-0" />
                        <span className="text-shiny-gold font-bold text-sm">{t('Sign Up', 'साइन अप')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )}

          {false && (
            <div
              className="lg:hidden mt-2 rounded-3xl bg-white border border-[#EAE0D0] shadow-xl p-4 animate-fadeIn space-y-3"
            >
              {/* Mobile Search Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (mobileSearchQuery.trim()) {
                    if (typeof window !== 'undefined') {
                      window.dispatchEvent(
                        new CustomEvent('astro-search-change', { detail: mobileSearchQuery.trim() })
                      );
                    }
                    router.push(`/products?search=${encodeURIComponent(mobileSearchQuery.trim())}`);
                    setMobileMenuOpen(false);
                    setMobileSearchQuery('');
                  }
                }}
                className="flex items-center bg-white/95 rounded-full border border-amber-300/90 px-3.5 py-2 shadow-sm"
              >
                <Search className="w-4 h-4 text-[#4A262B] mr-2 shrink-0" />
                <input
                  type="text"
                  placeholder={t('Search crystals, bracelets, pooja...', 'क्रिस्टल, ब्रेसलेट, पूजा खोजें...')}
                  value={mobileSearchQuery}
                  onChange={(e) => setMobileSearchQuery(e.target.value)}
                  className="bg-transparent text-xs text-[#3B1E22] placeholder-stone-400 focus:outline-none w-full"
                />
                {mobileSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setMobileSearchQuery('')}
                    className="text-stone-400 hover:text-stone-700 ml-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>

              {/* Primary Links */}
              <div className="grid grid-cols-2 gap-2">
                {topNavLinks.map((link) => (
                  <Link
                    key={link.name}
                    href={link.href}
                    prefetch={true}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (link.href === '/appointment') {
                        if (typeof window !== 'undefined') {
                          window.dispatchEvent(new CustomEvent('astro_reset_booking'));
                        }
                      }
                    }}
                    className={`p-2.5 rounded-xl text-xs font-semibold transition-colors ${
                      pathname === link.href
                        ? 'bg-gradient-to-r from-[#FFF0DB] to-[#FFE3D1] text-[#D6246E]'
                        : 'text-[#6B4A55] hover:bg-[#FFF3E8]'
                    }`}
                  >
                    {link.name}
                  </Link>
                ))}
              </div>

              {/* Quick Wishlist & Cart Access on Mobile */}
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/wishlist"
                  prefetch={true}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    pathname === '/wishlist'
                      ? 'bg-gradient-to-r from-[#FFF0DB] to-[#FFE3D1] text-[#94170F]'
                      : 'text-[#6B4A55] hover:bg-[#FFF3E8]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Heart className={`w-3.5 h-3.5 ${liveWishlistCount > 0 ? 'fill-[#94170F] text-[#94170F]' : 'text-[#94170F]'}`} />
                    <span>{t('Wishlist', 'विशलिस्ट')}</span>
                  </div>
                  {mounted && liveWishlistCount > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#94170F] text-white text-[10px] font-bold flex items-center justify-center">
                      {liveWishlistCount}
                    </span>
                  )}
                </Link>
                <Link
                  href="/cart"
                  prefetch={true}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    pathname === '/cart'
                      ? 'bg-gradient-to-r from-[#FFF0DB] to-[#FFE3D1] text-[#D6246E]'
                      : 'text-[#6B4A55] hover:bg-[#FFF3E8]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="w-3.5 h-3.5 text-[#D6246E]" />
                    <span>{t('Cart', 'कार्ट')}</span>
                  </div>
                  {mounted && liveCartCount > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#D6246E] text-white text-[10px] font-bold flex items-center justify-center">
                      {liveCartCount}
                    </span>
                  )}
                </Link>
              </div>

              {/* About Us Sub-sections in Mobile with Coloured Icons */}
              <div className="pt-2 border-t border-amber-200/60 space-y-1">
                <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block px-2">
                  {t('About Us', 'हमारे बारे में')}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {aboutDropdownItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        prefetch={true}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-2 p-2 rounded-xl text-xs font-medium transition-colors ${
                          pathname === item.href
                            ? 'bg-gradient-to-r from-[#FFF0DB] to-[#FFE3D1] text-[#D6246E] font-semibold'
                            : 'text-[#6B4A55] hover:bg-[#FFF3E8]'
                        }`}
                      >
                        <div
                          className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: `${item.color}18`,
                            color: item.color,
                          }}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Language Toggle */}
              <div className="pt-2 flex items-center justify-between border-t border-amber-200/60">
                <span className="text-xs font-bold text-stone-600">{t('Select Language', 'भाषा चुनें')}:</span>
                <button
                  onClick={toggleLanguage}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-amber-300 text-xs font-bold text-[#5B0D15] shadow-xs cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-amber-700" />
                  <span>{language === 'en' ? 'हिन्दी में बदलें' : 'Switch to English'}</span>
                </button>
              </div>

              {mounted && user ? (
                <div className="pt-2 border-t border-stone-200 space-y-2">
                  <div className="flex items-center gap-3 p-3 bg-stone-50/80 rounded-xl border border-stone-200/80">
                    <div
                      className={`w-9 h-9 rounded-full ${getAvatarBackground(
                        user.role
                      )} font-semibold flex items-center justify-center shrink-0 border border-white/80 ring-1 ring-stone-200 ${
                        getInitials(user.name).length > 1
                          ? 'text-[10px] tracking-tight'
                          : 'text-xs font-bold'
                      }`}
                    >
                      {getInitials(user.name)}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-semibold text-stone-900 truncate tracking-tight">{user.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold bg-amber-50 text-amber-900 border border-amber-200/80 uppercase tracking-wider shrink-0">
                          {user.role === 'ADMIN' ? 'Admin' : user.role === 'SUPERADMIN' ? 'Superadmin' : (user.role || 'Member')}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-500 font-normal truncate">{user.email || 'Verified Seeker'}</div>
                    </div>
                  </div>
                  {user.role === 'ADMIN' || user.role === 'SUPERADMIN' ? (
                    <Link
                      href="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#5B0D15]/5 text-[#5B0D15] border border-[#5B0D15]/15 font-semibold text-xs flex items-center justify-center gap-2 shadow-2xs"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#5B0D15]" />
                      <span>Admin Control Panel</span>
                    </Link>
                  ) : (
                    <Link
                      href="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-500/10 text-[#5B0D15] border border-amber-500/20 font-semibold text-xs flex items-center justify-center gap-2 shadow-2xs"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-[#5B0D15]" />
                      <span>{t('Customer Dashboard', 'ग्राहक डैशबोर्ड')}</span>
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full py-2.5 rounded-full border border-rose-200 bg-rose-50 text-rose-700 font-semibold text-xs shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="pt-2 border-t border-stone-200">
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthMode('register');
                      setAuthModalOpen(true);
                    }}
                    className="shine shine-lg w-full py-2.5 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] cursor-pointer transition-colors"
                  >
                    <span className="text-shiny-gold font-bold text-xs">{t('Sign Up', 'साइन अप')}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Top Persistent Reminder Ribbon when profile is incomplete (Normal Seekers only - never ADMIN) */}
      {mounted && isProfileIncomplete && (
        <div className="fixed top-0 left-0 right-0 z-[60] bg-gradient-to-r from-[#5B0D15] via-[#851622] to-[#5B0D15] text-white text-xs py-2 px-4 shadow-md border-b border-amber-400/40">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 w-full">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
              <span className="font-semibold text-amber-300">
                {t('Action Required:', 'आवश्यक सूचना:')}
              </span>
              <span className="hidden sm:inline text-amber-100">
                {t(
                  'Your Vedic profile is incomplete! Add your Date, Time & Place of birth for personalized astrological consultations and remedies.',
                  'आपकी वैदिक प्रोफाइल अधूरी है! सटीक फलादेश व उपायों हेतु जन्म समय, तिथि व स्थान दर्ज करें।'
                )}
              </span>
              <span className="sm:hidden text-amber-100 truncate">
                {t('Complete your birth details', 'जन्म विवरण पूर्ण करें')}
              </span>
            </div>

            <button
              onClick={() => setProfileModalOpen(true)}
              className="shine shine-sm shine-light px-3.5 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-[#5B0D15] font-extrabold text-[11px] shadow-sm hover:scale-105 transition-all cursor-pointer shrink-0"
            >
              {t('Complete Profile Now', 'अभी पूर्ण करें')} →
            </button>
          </div>
        </div>
      )}

      {/* Auth Modal for Sign Up / Login */}
      {authModalOpen && (
        <AuthModal
          isOpen={authModalOpen}
          initialMode={authMode}
          onClose={() => setAuthModalOpen(false)}
          onLoginSuccess={(userData) => {
            setUser(userData);
            const isSeeker = userData && userData.role !== 'ADMIN' && userData.role !== 'SUPERADMIN';
            const isDismissed = typeof window !== 'undefined' && sessionStorage.getItem('profile_prompt_dismissed') === 'true';
            if (isSeeker && !checkIsProfileComplete(userData) && !isDismissed) {
              setTimeout(() => setProfileModalOpen(true), 400);
            }
          }}
        />
      )}

      {/* Complete Profile Modal */}
      {profileModalOpen && (
        <CompleteProfileModal
          isOpen={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          user={user}
          onSuccess={(updatedUser) => {
            setUser(updatedUser);
            setProfileModalOpen(false);
          }}
        />
      )}
    </>
  );
};
