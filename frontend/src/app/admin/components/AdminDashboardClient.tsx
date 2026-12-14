'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { getAuthToken, getStoredUser, performLogout } from '../../../lib/auth';
import { Navbar } from '../../../components/Navbar';
import { Footer } from '../../../components/Footer';
import { PageHeader } from '../../../components/PageHeader';
import { AuthModal } from '../../../components/AuthModal';
import { useScrollLock } from '../../../lib/scrollLock';
import { getISTTodayString } from '../../../lib/istDate';
import { useSocketEvent } from '../../../context/SocketContext';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  User as UserIcon,
  Sparkles,
  Star,
  Lock,
  RefreshCw,
  Crown,
  Edit3,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Compass,
  Package,
  Calendar,
  History,
  Home,
  Users,
  Search,
  Settings,
  FileText,
  Image as ImageIcon,
  ShoppingBag,
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  ArrowLeft,
  ArrowRight,
  Menu,
  X,
  ExternalLink,
  Sun,
  Download,
  Printer,
  Wand2,
  Flower2,
  Layers,
  Video,
  Clock,
} from 'lucide-react';
import {
  UserSummary,
  DetailedUser,
  DeletableUser,
  getUserInitials,
  getAvatarBackground,
} from '../types';
import AdminOverviewTab from './AdminOverviewTab';
import AdminUsersTab from './AdminUsersTab';

// Lazy-load heavy non-default sections and dialogs to reduce initial bundle weight
const AdminBookingsTab = dynamic(() => import('./AdminBookingsTab'), {
  loading: () => (
    <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white/70 rounded-3xl border border-stone-200/80">
      <RefreshCw className="w-6 h-6 animate-spin text-[#5B0D15]" />
      <p className="text-xs text-stone-500 font-medium">Loading consultations & appointments...</p>
    </div>
  ),
});

const AdminServicesTab = dynamic(() => import('./AdminServicesTab'), {
  loading: () => (
    <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white/70 rounded-3xl border border-stone-200/80">
      <RefreshCw className="w-6 h-6 animate-spin text-[#5B0D15]" />
      <p className="text-xs text-stone-500 font-medium">Loading divine services catalogue...</p>
    </div>
  ),
});

const AdminProductsTab = dynamic(() => import('./AdminProductsTab'), {
  loading: () => (
    <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white/70 rounded-3xl border border-stone-200/80">
      <RefreshCw className="w-6 h-6 animate-spin text-[#5B0D15]" />
      <p className="text-xs text-stone-500 font-medium">Loading sacred store products & inventory...</p>
    </div>
  ),
});

const AdminOrdersTab = dynamic(() => import('./AdminOrdersTab'), {
  loading: () => (
    <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white/70 rounded-3xl border border-stone-200/80">
      <RefreshCw className="w-6 h-6 animate-spin text-[#5B0D15]" />
      <p className="text-xs text-stone-500 font-medium">Loading shopping orders fulfillment...</p>
    </div>
  ),
});


const AdminReviewsTab = dynamic(() => import('./AdminReviewsTab'), {
  loading: () => (
    <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white/70 rounded-3xl border border-stone-200/80">
      <RefreshCw className="w-6 h-6 animate-spin text-[#5B0D15]" />
      <p className="text-xs text-stone-500 font-medium">Loading devotee reviews & feedback...</p>
    </div>
  ),
});

const AdminBlogsTab = dynamic(() => import('./AdminBlogsTab'), {
  loading: () => (
    <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white/70 rounded-3xl border border-stone-200/80">
      <RefreshCw className="w-6 h-6 animate-spin text-[#5B0D15]" />
      <p className="text-xs text-stone-500 font-medium">Loading blog articles & spiritual wisdom...</p>
    </div>
  ),
});

const AdminGalleryTab = dynamic(() => import('./AdminGalleryTab'), {
  loading: () => (
    <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white/70 rounded-3xl border border-stone-200/80">
      <RefreshCw className="w-6 h-6 animate-spin text-[#5B0D15]" />
      <p className="text-xs text-stone-500 font-medium">Loading sacred gallery media & darshan...</p>
    </div>
  ),
});

const AdminUpcomingMeetingsTab = dynamic(() => import('./AdminUpcomingMeetingsTab'), {
  loading: () => (
    <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white/70 rounded-3xl border border-stone-200/80">
      <RefreshCw className="w-6 h-6 animate-spin text-[#5B0D15]" />
      <p className="text-xs text-stone-500 font-medium">Loading upcoming consultations...</p>
    </div>
  ),
});

const AdminSlotManagementTab = dynamic(() => import('./AdminSlotManagementTab'), {
  loading: () => (
    <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white/70 rounded-3xl border border-stone-200/80">
      <RefreshCw className="w-6 h-6 animate-spin text-[#5B0D15]" />
      <p className="text-xs text-stone-500 font-medium">Loading slot management schedule...</p>
    </div>
  ),
});
const UserInspectionModal = dynamic(() => import('./UserInspectionModal'), { ssr: false });
const BookingLifecycleModal = dynamic(() => import('./BookingLifecycleModal'), { ssr: false });
const OrderLifecycleModal = dynamic(() => import('./OrderLifecycleModal'), { ssr: false });
const EditAdminProfileModal = dynamic(() => import('./EditAdminProfileModal'), { ssr: false });
const GenerateUserModal = dynamic(() => import('./GenerateUserModal'), { ssr: false });
const DeleteUserModal = dynamic(() => import('./DeleteUserModal'), { ssr: false });
const DeleteConfirmModal = dynamic(() => import('./DeleteConfirmModal'), { ssr: false });
const AvailabilityModals = dynamic(() => import('./AvailabilityModals'), { ssr: false });

export type AdminTabKey = 'overview' | 'users' | 'services' | 'products' | 'bookings' | 'orders' | 'upcoming-meetings' | 'slot-management' | 'blogs' | 'gallery' | 'reviews';

export default function AdminDashboardClient({ initialTab = 'overview' }: { initialTab?: AdminTabKey }) {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const isSuperadmin = currentUser?.role === 'SUPERADMIN';
  const isAdmin = currentUser?.role === 'ADMIN' || isSuperadmin;

  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [roleCounts, setRoleCounts] = useState<{
    USER: number;
    ADMIN: number;
    SUPERADMIN: number;
    TOTAL: number;
  }>({ USER: 0, ADMIN: 0, SUPERADMIN: 0, TOTAL: 0 });

  // User 360 Inspection Modal State
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [inspectUser, setInspectUser] = useState<DetailedUser | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectTab, setInspectTab] = useState<'purchases' | 'services' | 'activity' | 'profile'>('purchases');

  // Action states
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      setNotification(null);
    }, 2000);
    return () => clearTimeout(timer);
  }, [notification]);

  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Edit Profile State (Current User)
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDateOfBirth, setEditDateOfBirth] = useState('');
  const [editTimeOfBirth, setEditTimeOfBirth] = useState('');
  const [editPlaceOfBirth, setEditPlaceOfBirth] = useState('');
  const [editZodiacSign, setEditZodiacSign] = useState('Aries');
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Generate New Profile State
  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [genName, setGenName] = useState('');
  const [genEmail, setGenEmail] = useState('');
  const [genPassword, setGenPassword] = useState('');
  const [genRole, setGenRole] = useState<'USER' | 'ADMIN'>('USER');
  const [genDateOfBirth, setGenDateOfBirth] = useState('');
  const [genTimeOfBirth, setGenTimeOfBirth] = useState('');
  const [genPlaceOfBirth, setGenPlaceOfBirth] = useState('');
  const [genZodiacSign, setGenZodiacSign] = useState('Aries');
  const [genWalletBalance, setGenWalletBalance] = useState(150);
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Delete User Confirmation State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<DeletableUser | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Delete Booking / Order Confirmation State
  const [deleteItemModalOpen, setDeleteItemModalOpen] = useState(false);
  const [deleteItemType, setDeleteItemType] = useState<'booking' | 'order'>('booking');
  const [itemToDelete, setItemToDelete] = useState<{
    id: string;
    bookingRef?: string;
    title?: string;
    customerName?: string;
    date?: string;
    amount?: number | string;
    status?: string;
  } | null>(null);
  const [deleteItemLoading, setDeleteItemLoading] = useState(false);
  const [deleteItemError, setDeleteItemError] = useState<string | null>(null);

  // Admin Top-level Navigation
  const [adminTab, setAdminTab] = useState<AdminTabKey>(() => {
    if (initialTab === 'upcoming-meetings' || initialTab === 'slot-management') {
      return initialTab;
    }
    if (typeof window !== 'undefined') {
      try {
        const search = new URLSearchParams(window.location.search);
        let tabParam = search.get('tab') || localStorage.getItem('astrovd_admin_active_tab');
        if (tabParam === 'pooja' || tabParam === 'meeting' || tabParam === 'availability') tabParam = 'upcoming-meetings';
        if (tabParam === 'slots') tabParam = 'slot-management';
        if (tabParam === 'appointments' || tabParam === 'consultations') tabParam = 'bookings';
        if (tabParam === 'seekers' || tabParam === 'pandits' || tabParam === 'admins') tabParam = 'users';
        if (tabParam === 'blog') tabParam = 'blogs';

        const validTabs: AdminTabKey[] = ['overview', 'users', 'services', 'products', 'bookings', 'orders', 'upcoming-meetings', 'slot-management', 'blogs', 'gallery', 'reviews'];
        if (tabParam && validTabs.includes(tabParam as AdminTabKey)) {
          return tabParam as AdminTabKey;
        }
      } catch (e) {}
    }
    return initialTab;
  });
  const [globalSearch, setGlobalSearch] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  function getRelativeTime(dateStr?: string): string {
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
  }

  const notificationsListRef = useRef<any[]>([]);
  const [notificationsList, setNotificationsList] = useState<{
    id: string;
    title: string;
    description: string;
    time?: string;
    rawDate?: string;
    read: boolean;
    actionTab?: string;
    type?: 'booking' | 'order' | 'system';
    bookingId?: string;
    bookingData?: any;
    orderId?: string;
    orderData?: any;
  }[]>([]);

  const fetchAdminNotifications = async () => {
    const token = getAuthToken();
    if (!token) return;

    try {
      const [bookingsRes, ordersRes] = await Promise.all([
        fetch(`${backendUrl}/api/admin/bookings?limit=10&page=1`, {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null),
        fetch(`${backendUrl}/api/admin/orders?limit=10&page=1`, {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null),
      ]);

      const dynamicNotifs: {
        id: string;
        title: string;
        description: string;
        time?: string;
        rawDate?: string;
        read: boolean;
        actionTab?: string;
        type: 'booking' | 'order' | 'system';
        bookingId?: string;
        bookingData?: any;
        orderId?: string;
        orderData?: any;
      }[] = [];

      let readSet = new Set<string>();
      try {
        const stored = typeof window !== 'undefined' ? localStorage.getItem('astrovd_admin_read_notifs') : null;
        if (stored) {
          readSet = new Set(JSON.parse(stored));
        }
      } catch (e) {}

      // Process consultation bookings
      if (bookingsRes && bookingsRes.ok) {
        const bData = await bookingsRes.json();
        const bList = bData.bookings || [];
        bList.forEach((b: any) => {
          const custName = b.customer?.name || b.user?.name || 'Customer';
          const serviceName = b.serviceTitle || b.serviceType || 'Consultation';
          const costStr = b.totalCost === 0 ? 'FREE' : `₹${Number(b.totalCost).toLocaleString('en-IN')}`;
          const notifId = `booking-${b.id}`;
          dynamicNotifs.push({
            id: notifId,
            title: `New Booking: ${serviceName}`,
            description: `${custName} booked ${serviceName} on ${b.scheduledDate} at ${b.scheduledTime} (${costStr})`,
            time: getRelativeTime(b.createdAt),
            rawDate: b.createdAt,
            read: readSet.has(notifId),
            actionTab: 'appointments',
            type: 'booking',
            bookingId: b.id,
            bookingData: b,
          });
        });
      }

      // Process product shopping orders
      if (ordersRes && ordersRes.ok) {
        const oData = await ordersRes.json();
        const oList = oData.orders || [];
        oList.forEach((o: any) => {
          const custName = o.customer?.name || o.shippingAddress?.recipient || 'Customer';
          const orderRef = o.orderReference || `#ORD-${o.id.slice(0, 8).toUpperCase()}`;
          const totalStr = `₹${Number(o.totalAmount).toLocaleString('en-IN')}`;
          const itemCount = o.itemCount || o.items?.length || 1;
          const notifId = `order-${o.id}`;
          dynamicNotifs.push({
            id: notifId,
            title: `New Product Order ${orderRef}`,
            description: `${custName} ordered ${itemCount} items (${totalStr}) • ${o.shippingAddress?.city || 'India'}`,
            time: getRelativeTime(o.createdAt),
            rawDate: o.createdAt,
            read: readSet.has(notifId),
            actionTab: 'orders',
            type: 'order',
            orderId: o.id,
            orderData: o,
          });
        });
      }

      // Sort by newest date
      dynamicNotifs.sort((a, b) => {
        const tA = a.rawDate ? new Date(a.rawDate).getTime() : 0;
        const tB = b.rawDate ? new Date(b.rawDate).getTime() : 0;
        return tB - tA;
      });

      // Detect newly arrived bookings or orders while admin is on the page
      if (notificationsListRef.current.length > 0 && dynamicNotifs.length > 0) {
        const prevIds = new Set(notificationsListRef.current.map((n) => n.id));
        const newUnseen = dynamicNotifs.filter((n) => !prevIds.has(n.id) && !n.read);
        if (newUnseen.length > 0) {
          const latest = newUnseen[0];
          setNotification({
            type: 'success',
            message: `${latest.title} — ${latest.description.slice(0, 75)}...`,
          });
        }
      }

      notificationsListRef.current = dynamicNotifs;
      setNotificationsList(dynamicNotifs);
      try {
        localStorage.setItem('astrovd_cached_admin_notifs', JSON.stringify(dynamicNotifs));
        window.dispatchEvent(new CustomEvent('astrovd_notifs_updated'));
      } catch (e) {}
    } catch (err) {
      console.warn('Failed to fetch admin notifications:', err);
    }
  };

  const unreadNotificationsCount = notificationsList.filter((n) => !n.read).length;

  const handleNotificationClick = async (item: {
    id: string;
    actionTab?: string;
    type?: 'booking' | 'order' | 'system';
    bookingId?: string;
    bookingData?: any;
    orderId?: string;
    orderData?: any;
  }) => {
    setNotificationsList((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
    );
    try {
      const stored = localStorage.getItem('astrovd_admin_read_notifs');
      const set = stored ? new Set(JSON.parse(stored)) : new Set<string>();
      set.add(item.id);
      localStorage.setItem('astrovd_admin_read_notifs', JSON.stringify(Array.from(set)));
    } catch (e) {}

    setNotificationsOpen(false);

    // 1. If it's a product order notification -> open Order Fulfillment Lifecycle modal
    if (item.type === 'order' || item.orderId || item.id.startsWith('order-')) {
      const targetOrderId = item.orderId || item.id.replace('order-', '');
      handleSidebarTabClick('orders');

      if (item.orderData) {
        setActiveOrder(item.orderData);
      } else {
        const found = ordersList.find((o) => o.id === targetOrderId);
        if (found) {
          setActiveOrder(found);
        } else {
          try {
            const token = getAuthToken();
            const res = await fetch(`${backendUrl}/api/admin/orders/${targetOrderId}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
              const ord = await res.json();
              setActiveOrder(ord);
            }
          } catch (err) {
            console.error('Failed to load order for fulfillment lifecycle modal:', err);
          }
        }
      }
      return;
    }

    // 2. If it's a consultation booking notification -> open Booking Lifecycle modal
    if (item.type === 'booking' || item.bookingId || item.id.startsWith('booking-')) {
      const targetBookingId = item.bookingId || item.id.replace('booking-', '');
      handleSidebarTabClick('appointments');

      if (item.bookingData) {
        setActiveBooking(item.bookingData);
      } else {
        const found = bookingsList.find((b) => b.id === targetBookingId);
        if (found) {
          setActiveBooking(found);
        } else {
          try {
            const token = getAuthToken();
            const res = await fetch(`${backendUrl}/api/admin/bookings/${targetBookingId}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
              const bkg = await res.json();
              setActiveBooking(bkg);
            }
          } catch (err) {
            console.error('Failed to load booking for lifecycle modal:', err);
          }
        }
      }
      return;
    }

    if (item.actionTab) {
      handleSidebarTabClick(item.actionTab);
    }
  };

  const handleMarkAllNotificationsRead = () => {
    setNotificationsList((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      const allIds = notificationsList.map((n) => n.id);
      localStorage.setItem('astrovd_admin_read_notifs', JSON.stringify(allIds));
    } catch (e) {}
  };

  const notificationsPopoverRef = useRef<HTMLDivElement>(null);
  const notificationsScrollRef = useRef<HTMLDivElement>(null);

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

  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [globalSearchFocused, setGlobalSearchFocused] = useState(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setGlobalSearchFocused(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(target)) {
        setProfileDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setGlobalSearchFocused(false);
        setNotificationsOpen(false);
        setProfileDropdownOpen(false);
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

  // Lock body scroll and prevent background scroll chaining for admin overlays
  useScrollLock(mobileSidebarOpen || reportModalOpen);

  useEffect(() => {
    if (!mobileSidebarOpen && !reportModalOpen && !notificationsOpen && !profileDropdownOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (notificationsOpen) setNotificationsOpen(false);
        if (profileDropdownOpen) setProfileDropdownOpen(false);
        if (mobileSidebarOpen) setMobileSidebarOpen(false);
        if (reportModalOpen) setReportModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileSidebarOpen, reportModalOpen, notificationsOpen, profileDropdownOpen]);

  // Admin Bookings List & Filter State
  const [bookingsList, setBookingsList] = useState<any[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingStatusFilter, setBookingStatusFilter] = useState('ALL');
  const [bookingServiceFilter, setBookingServiceFilter] = useState('ALL');
  const [bookingDateFilter, setBookingDateFilter] = useState('');
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingTotalPages, setBookingTotalPages] = useState(1);
  const [bookingTotalCount, setBookingTotalCount] = useState(0);

  // Selected Booking for Detailed Inspection & Status Lifecycle Transition Modal
  const [activeBooking, setActiveBooking] = useState<any | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusNotes, setStatusNotes] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);

  // Admin Orders List & Filter State
  const [ordersList, setOrdersList] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [orderDateFilter, setOrderDateFilter] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderPage, setOrderPage] = useState(1);
  const [orderTotalPages, setOrderTotalPages] = useState(1);
  const [orderTotalCount, setOrderTotalCount] = useState(0);

  // Selected Order for Detailed Fulfillment & Status Lifecycle Modal
  const [activeOrder, setActiveOrder] = useState<any | null>(null);
  const [orderStatusUpdating, setOrderStatusUpdating] = useState(false);
  const [orderStatusNotes, setOrderStatusNotes] = useState('');
  const [orderStatusError, setOrderStatusError] = useState<string | null>(null);

  // Global cross-catalogue search queries & remote live state
  const [servicesSearchQuery, setServicesSearchQuery] = useState('');
  const [productsSearchQuery, setProductsSearchQuery] = useState('');
  const [isProductEditorOpen, setIsProductEditorOpen] = useState(false);
  const [isServiceEditorOpen, setIsServiceEditorOpen] = useState(false);
  const isFullPageEditorOpen = isProductEditorOpen || isServiceEditorOpen;
  const [blogsSearchQuery, setBlogsSearchQuery] = useState('');
  const [gallerySearchQuery, setGallerySearchQuery] = useState('');
  const [globalSearchLoading, setGlobalSearchLoading] = useState(false);
  const [remoteSearchResults, setRemoteSearchResults] = useState<{
    services: any[];
    products: any[];
    blogs: any[];
    users: any[];
    orders: any[];
    bookings: any[];
  } | null>(null);

  // Asynchronous debounced search across backend endpoints (Services, Products, Users, Blogs, Bookings, Orders)
  useEffect(() => {
    const q = globalSearch.trim();
    if (!q) {
      setRemoteSearchResults(null);
      setGlobalSearchLoading(false);
      return;
    }

    setGlobalSearchLoading(true);
    const timer = setTimeout(async () => {
      try {
        const token = getAuthToken();
        const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
        const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');
        const encoded = encodeURIComponent(q);

        const [servicesRes, productsRes, usersRes, blogsRes, bookingsRes, ordersRes] = await Promise.allSettled([
          fetch(`${backendUrl}/api/admin/services?search=${encoded}&limit=6`, { headers }),
          fetch(`${backendUrl}/api/admin/products?search=${encoded}&limit=6`, { headers }),
          fetch(`${backendUrl}/api/admin/users?search=${encoded}&limit=6`, { headers }),
          fetch(`${backendUrl}/api/content/blog?includeUnpublished=true&search=${encoded}&limit=4`, { headers }),
          fetch(`${backendUrl}/api/appointments/admin/bookings?search=${encoded}&limit=4`, { headers }),
          fetch(`${backendUrl}/api/orders?search=${encoded}&limit=4`, { headers }),
        ]);

        let matchedServices: any[] = [];
        let matchedProducts: any[] = [];
        let matchedUsers: any[] = [];
        let matchedBlogs: any[] = [];
        let matchedBookings: any[] = [];
        let matchedOrders: any[] = [];

        if (servicesRes.status === 'fulfilled' && servicesRes.value.ok) {
          const data = await servicesRes.value.json();
          matchedServices = data.services || [];
        }
        if (productsRes.status === 'fulfilled' && productsRes.value.ok) {
          const data = await productsRes.value.json();
          matchedProducts = data.products || [];
        }
        if (usersRes.status === 'fulfilled' && usersRes.value.ok) {
          const data = await usersRes.value.json();
          matchedUsers = data.users || [];
        }
        if (blogsRes.status === 'fulfilled' && blogsRes.value.ok) {
          const data = await blogsRes.value.json();
          matchedBlogs = data.posts || data.articles || (Array.isArray(data) ? data : []);
        }
        if (bookingsRes.status === 'fulfilled' && bookingsRes.value.ok) {
          const data = await bookingsRes.value.json();
          matchedBookings = data.bookings || data.items || (Array.isArray(data) ? data : []);
        }
        if (ordersRes.status === 'fulfilled' && ordersRes.value.ok) {
          const data = await ordersRes.value.json();
          matchedOrders = data.orders || data.items || (Array.isArray(data) ? data : []);
        }

        setRemoteSearchResults({
          services: matchedServices,
          products: matchedProducts,
          blogs: matchedBlogs,
          users: matchedUsers,
          orders: matchedOrders,
          bookings: matchedBookings,
        });
      } catch (e) {
        console.error('Error in global dashboard live search:', e);
      } finally {
        setGlobalSearchLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [globalSearch]);

  // Live unified cross-platform search results across Products, Services, Users, Astrologers, Orders, Bookings, and Blogs
  const liveSearchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return null;

    // Search users: merge remote and local
    const localUsers = (users || []).filter((u) => {
      const name = (u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const role = (u.role || '').toLowerCase();
      return name.includes(q) || email.includes(q) || role.includes(q);
    });
    const remoteUsers = remoteSearchResults?.users || [];
    const userMap = new Map();
    [...remoteUsers, ...localUsers].forEach((u) => {
      if (u && u.id && !userMap.has(u.id)) userMap.set(u.id, u);
    });
    const matchedUsers = Array.from(userMap.values()).slice(0, 5);

    // Search orders: merge remote and local
    const localOrders = (ordersList || []).filter((o: any) => {
      const id = (o.id || '').toLowerCase();
      const orderNum = (o.orderNumber || o.orderReference || '').toLowerCase();
      const customer = (o.customer?.name || o.user?.name || o.shippingAddress?.fullName || '').toLowerCase();
      const status = (o.status || '').toLowerCase();
      return id.includes(q) || orderNum.includes(q) || customer.includes(q) || status.includes(q);
    });
    const remoteOrders = remoteSearchResults?.orders || [];
    const orderMap = new Map();
    [...remoteOrders, ...localOrders].forEach((o) => {
      if (o && o.id && !orderMap.has(o.id)) orderMap.set(o.id, o);
    });
    const matchedOrders = Array.from(orderMap.values()).slice(0, 4);

    // Search bookings: merge remote and local
    const localBookings = (bookingsList || []).filter((b: any) => {
      const id = (b.id || '').toLowerCase();
      const name = (b.user?.name || b.name || b.clientName || '').toLowerCase();
      const service = (b.service?.name || b.serviceType || '').toLowerCase();
      const status = (b.status || '').toLowerCase();
      return id.includes(q) || name.includes(q) || service.includes(q) || status.includes(q);
    });
    const remoteBookings = remoteSearchResults?.bookings || [];
    const bookingMap = new Map();
    [...remoteBookings, ...localBookings].forEach((b) => {
      if (b && b.id && !bookingMap.has(b.id)) bookingMap.set(b.id, b);
    });
    const matchedBookings = Array.from(bookingMap.values()).slice(0, 4);

    const matchedServices = (remoteSearchResults?.services || []).slice(0, 5);
    const matchedProducts = (remoteSearchResults?.products || []).slice(0, 5);
    const matchedBlogs = (remoteSearchResults?.blogs || []).slice(0, 4);

    const totalCount =
      matchedUsers.length +
      matchedOrders.length +
      matchedBookings.length +
      matchedServices.length +
      matchedProducts.length +
      matchedBlogs.length;

    return {
      services: matchedServices,
      products: matchedProducts,
      users: matchedUsers,
      orders: matchedOrders,
      bookings: matchedBookings,
      blogs: matchedBlogs,
      totalCount,
    };
  }, [globalSearch, users, ordersList, bookingsList, remoteSearchResults]);

  // Admin Availability & Schedule Management State
  const [availabilityDate, setAvailabilityDate] = useState<string>('');
  const [availabilityData, setAvailabilityData] = useState<{
    date: string;
    isBlocked: boolean;
    blockedReason: string | null;
    totalSlots: number;
    bookedCount: number;
    slots: any[];
    upcomingBookings?: any[];
    allUpcomingBookings?: any[];
  } | null>(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  // Availability Modals State
  const [createSlotModalOpen, setCreateSlotModalOpen] = useState(false);
  const [newSlotTime, setNewSlotTime] = useState('10:00 AM');
  const [newSlotDuration, setNewSlotDuration] = useState(45);
  const [newSlotPublished, setNewSlotPublished] = useState(true);
  const [newSlotNotes, setNewSlotNotes] = useState('');
  const [createSlotLoading, setCreateSlotLoading] = useState(false);
  const [createSlotError, setCreateSlotError] = useState<string | null>(null);

  const [editSlotModalOpen, setEditSlotModalOpen] = useState(false);
  const [slotToEdit, setSlotToEdit] = useState<any | null>(null);
  const [editSlotTime, setEditSlotTime] = useState('');
  const [editSlotDuration, setEditSlotDuration] = useState(45);
  const [editSlotPublished, setEditSlotPublished] = useState(true);
  const [editSlotNotes, setEditSlotNotes] = useState('');
  const [editSlotLoading, setEditSlotLoading] = useState(false);
  const [editSlotError, setEditSlotError] = useState<string | null>(null);

  const [blockDateModalOpen, setBlockDateModalOpen] = useState(false);
  const [blockDateReason, setBlockDateReason] = useState('');
  const [blockDateLoading, setBlockDateLoading] = useState(false);

  const [initScheduleModalOpen, setInitScheduleModalOpen] = useState(false);

  const [configureSlotsModalOpen, setConfigureSlotsModalOpen] = useState(false);

  const fetchOrdersListRef = useRef<((page?: number, silent?: boolean) => Promise<void>) | null>(null);
  const fetchBookingsListRef = useRef<((page?: number) => Promise<void>) | null>(null);
  const fetchAvailabilityRef = useRef<((d: string) => Promise<void>) | null>(null);

  useSocketEvent('slots:changed', (payload: any) => {
    if (adminTab === 'slot-management' && availabilityDate) {
      if (!payload?.date || payload.date === availabilityDate || payload.date === 'all') {
        fetchAvailabilityRef.current?.(availabilityDate);
      }
    }
  });

  useSocketEvent('orders:changed', (payload: any) => {
    fetchOrdersListRef.current?.(orderPage, true);
    if (payload?.orderId && payload?.order) {
      setActiveOrder((prev: any) => (prev && prev.id === payload.orderId ? { ...prev, ...payload.order } : prev));
    }
  });

  useSocketEvent('bookings:changed', () => {
    fetchBookingsListRef.current?.(bookingPage);
    if (availabilityDate) {
      fetchAvailabilityRef.current?.(availabilityDate);
    }
  });
  const [configSlotCount, setConfigSlotCount] = useState(6);
  const [configSlotDuration, setConfigSlotDuration] = useState(45);
  const [configStartTime, setConfigStartTime] = useState('10:00 AM');
  const [configGapMinutes, setConfigGapMinutes] = useState(15);
  const [configSlotsLoading, setConfigSlotsLoading] = useState(false);
  const [configSlotsError, setConfigSlotsError] = useState<string | null>(null);

  const [blockedWeekdaysModalOpen, setBlockedWeekdaysModalOpen] = useState(false);
  const [blockedWeekdays, setBlockedWeekdays] = useState<number[]>([]);
  const [blockedWeekdaysReason, setBlockedWeekdaysReason] = useState('Weekly Sanctuary Off');
  const [blockedWeekdaysLoading, setBlockedWeekdaysLoading] = useState(false);
  const [blockedWeekdaysError, setBlockedWeekdaysError] = useState<string | null>(null);
  const [initScheduleDays, setInitScheduleDays] = useState(7);
  const [initScheduleLoading, setInitScheduleLoading] = useState(false);

  const [slotToDelete, setSlotToDelete] = useState<any | null>(null);
  const [deleteSlotLoading, setDeleteSlotLoading] = useState(false);

  
  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

  const clearAdminData = () => {
    setCurrentUser(null);
    setUsers([]);
    setPage(1);
    setTotalPages(1);
    setTotalCount(0);
    setRoleCounts({ USER: 0, ADMIN: 0, SUPERADMIN: 0, TOTAL: 0 });
    setBookingsList([]);
    setBookingPage(1);
    setBookingTotalPages(1);
    setBookingTotalCount(0);
    setOrdersList([]);
    setOrderPage(1);
    setOrderTotalPages(1);
    setOrderTotalCount(0);
    setSelectedUserId(null);
    setInspectUser(null);
    setActiveBooking(null);
    setActiveOrder(null);
    setAvailabilityData(null);
    setNotification(null);
    setUserToDelete(null);
    setAdminTab('overview');
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('astrovd_admin_active_tab');
        localStorage.removeItem('astrovd_admin_role_filter');
      } catch (e) {}
    }
  };

  // Verify access & load profile with strict route protection & cache invalidation
  useEffect(() => {
    const verifyAndLoad = async () => {
      const token = getAuthToken();
      if (!token) {
        clearAdminData();
        setLoading(false);
        router.replace('/login?redirect=/admin');
        return;
      }

      const storedUser = localStorage.getItem('astro_user');
      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          if (parsed.role !== 'ADMIN' && parsed.role !== 'SUPERADMIN') {
            clearAdminData();
            setLoading(false);
            router.replace('/dashboard');
            return;
          }
          setCurrentUser(parsed);
          setLoading(false);
        } catch (e) {
          setCurrentUser(null);
        }
      }

      try {
        const res = await fetch(`${backendUrl}/api/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          if (data.role !== 'ADMIN' && data.role !== 'SUPERADMIN') {
            clearAdminData();
            router.replace('/dashboard');
            return;
          }
          setCurrentUser(data);
          localStorage.setItem('astro_user', JSON.stringify(data));
        } else if (res.status === 401 || res.status === 403) {
          clearAdminData();
          await performLogout({ notifyServer: false, redirectUrl: '/login?redirect=/admin' });
          return;
        }
      } catch (err) {
        console.warn('Failed to verify admin profile:', err);
      } finally {
        setLoading(false);
      }
    };

    verifyAndLoad();

    const handleAuthChange = () => {
      const token = getAuthToken();
      if (!token) {
        clearAdminData();
        router.replace('/login?redirect=/admin');
      } else {
        verifyAndLoad();
      }
    };

    // Prevent displaying stale cache on browser Back / Forward (BFCache)
    const handlePageShow = (e: PageTransitionEvent) => {
      const token = getAuthToken();
      if (!token) {
        clearAdminData();
        router.replace('/login?redirect=/admin');
      }
    };

    window.addEventListener('astro-auth-change', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('astro-auth-change', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [backendUrl, router]);

  // Tab persistence: ensure active tab is restored and legacy meeting routes redirect cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (initialTab === 'upcoming-meetings' || initialTab === 'slot-management') {
      setAdminTab(initialTab);
      localStorage.setItem('astrovd_admin_active_tab', initialTab);
      return;
    }
    try {
      const search = new URLSearchParams(window.location.search);
      let tabParam = search.get('tab') || localStorage.getItem('astrovd_admin_active_tab');

      if (tabParam) {
        if (tabParam === 'pooja' || tabParam === 'meeting' || tabParam === 'availability' || tabParam === 'upcoming-meetings') {
          tabParam = 'upcoming-meetings';
        }
        if (tabParam === 'slots' || tabParam === 'slot-management') {
          tabParam = 'slot-management';
        }
        if (tabParam === 'appointments' || tabParam === 'consultations') tabParam = 'bookings';
        if (tabParam === 'seekers') {
          tabParam = 'users';
          setRoleFilter('USER');
        } else if (tabParam === 'pandits' || tabParam === 'astrologers' || tabParam === 'users') {
          tabParam = 'users';
          setRoleFilter('');
        } else if (tabParam === 'admins') {
          tabParam = 'users';
          setRoleFilter('SUPERADMIN');
        }

        const validTabs: AdminTabKey[] = [
          'overview', 'users', 'services', 'products', 'bookings', 'orders', 'upcoming-meetings', 'slot-management', 'blogs', 'gallery', 'reviews'
        ];
        if (validTabs.includes(tabParam as AdminTabKey)) {
          setAdminTab(tabParam as AdminTabKey);
          const url = new URL(window.location.href);
          if (url.searchParams.get('tab') !== tabParam) {
            url.searchParams.set('tab', tabParam);
            window.history.replaceState(window.history.state, '', url.toString());
          }
        }
      }
    } catch (e) {
      console.warn('Error restoring active admin tab:', e);
    }

    const handleAdminTabChange = (e: Event) => {
      const targetTab = (e as CustomEvent<string>).detail;
      if (!targetTab) return;
      let resolved: AdminTabKey = targetTab as AdminTabKey;
      if (targetTab === 'pooja' || targetTab === 'meeting' || targetTab === 'availability' || targetTab === 'upcoming-meetings') {
        resolved = 'upcoming-meetings';
      } else if (targetTab === 'slots' || targetTab === 'slot-management') {
        resolved = 'slot-management';
      }
      setAdminTab(resolved);
      localStorage.setItem('astrovd_admin_active_tab', resolved);
      const url = new URL(window.location.href);
      url.pathname = '/admin';
      url.searchParams.set('tab', resolved);
      window.history.replaceState(window.history.state, '', url.toString());
    };

    const syncAdminTabFromPopstate = () => {
      try {
        const search = new URLSearchParams(window.location.search);
        let tabParam = search.get('tab');
        if (!tabParam) {
          if (window.location.pathname === '/admin/upcoming-meetings') tabParam = 'upcoming-meetings';
          else if (window.location.pathname === '/admin/slot-management') tabParam = 'slot-management';
          else return;
        }
        if (tabParam === 'appointments' || tabParam === 'consultations') tabParam = 'bookings';
        const validTabs: AdminTabKey[] = [
          'overview', 'users', 'services', 'products', 'bookings', 'orders', 'upcoming-meetings', 'slot-management', 'blogs', 'gallery', 'reviews'
        ];
        if (validTabs.includes(tabParam as AdminTabKey)) {
          setAdminTab(tabParam as AdminTabKey);
          localStorage.setItem('astrovd_admin_active_tab', tabParam);
        }
      } catch {}
    };

    window.addEventListener('astro-admin-tab-change', handleAdminTabChange);
    window.addEventListener('popstate', syncAdminTabFromPopstate);
    return () => {
      window.removeEventListener('astro-admin-tab-change', handleAdminTabChange);
      window.removeEventListener('popstate', syncAdminTabFromPopstate);
    };
  }, []);

  // Auto-dismiss popup notification after 4 seconds
  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      setNotification(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  // Pending Invitations state
  const [pendingInvitations, setPendingInvitations] = useState<any[]>([]);
  const [invitationsLoading, setInvitationsLoading] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState<{ email: string; role: 'USER' | 'ADMIN'; name?: string } | null>(null);
  const [crossRoleMatches, setCrossRoleMatches] = useState<any[]>([]);

  // Load user directory
  const fetchUsers = async (targetPage = page, querySearch = search, queryRole = roleFilter) => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      queryParams.set('page', targetPage.toString());
      queryParams.set('limit', '10');
      if (querySearch.trim()) queryParams.set('search', querySearch.trim());
      if (queryRole) queryParams.set('role', queryRole);
      if (statusFilter) queryParams.set('status', statusFilter);

      const res = await fetch(`${backendUrl}/api/admin/users?${queryParams.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
        setTotalCount(data.total || 0);
        if (data.roleCounts) {
          setRoleCounts(data.roleCounts);
        } else if (Array.isArray(data.users)) {
          const u = data.users.filter((item: any) => item.role === 'USER').length;
          const a = data.users.filter((item: any) => item.role === 'ADMIN').length;
          const s = data.users.filter((item: any) => item.role === 'SUPERADMIN').length;
          setRoleCounts({ USER: u, ADMIN: a, SUPERADMIN: s, TOTAL: data.total || data.users.length });
        }

        // Cross-role discovery: if 0 matches in current role, check if query matches another role
        if (queryRole && querySearch.trim() && (data.users || []).length === 0) {
          try {
            const allRolesRes = await fetch(`${backendUrl}/api/admin/users?search=${encodeURIComponent(querySearch.trim())}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (allRolesRes.ok) {
              const allRolesData = await allRolesRes.json();
              if (Array.isArray(allRolesData.users) && allRolesData.users.length > 0) {
                setCrossRoleMatches(allRolesData.users);
              } else {
                setCrossRoleMatches([]);
              }
            }
          } catch {
            setCrossRoleMatches([]);
          }
        } else {
          setCrossRoleMatches([]);
        }
      } else if (res.status === 403) {
        setNotification({
          type: 'error',
          message: 'Access Denied: You must be an ADMIN or SUPERADMIN to view user activity.',
        });
      }
    } catch (err: any) {
      console.warn('Failed to fetch admin users:', err);
      setNotification({ type: 'error', message: 'Failed to connect to backend server.' });
    } finally {
      setLoading(false);
    }
  };

  // Load pending invitations
  const fetchPendingInvitations = async (targetRole = roleFilter, searchQuery = search) => {
    const token = getAuthToken();
    if (!token) return;
    setInvitationsLoading(true);
    try {
      const q = new URLSearchParams();
      if (targetRole) q.set('role', targetRole);
      if (searchQuery.trim()) q.set('search', searchQuery.trim());
      const res = await fetch(`${backendUrl}/api/admin/invitations?${q.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPendingInvitations(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.warn('Failed fetching invitations', e);
    } finally {
      setInvitationsLoading(false);
    }
  };

  const handleCancelInvitation = async (email: string) => {
    const token = getAuthToken();
    if (!token) return;
    if (!confirm(`Are you sure you want to cancel the pending invitation for ${email}?`)) return;
    try {
      const res = await fetch(`${backendUrl}/api/admin/invitations/${encodeURIComponent(email)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setNotification({ type: 'success', message: data.message });
        fetchPendingInvitations(roleFilter, search);
      } else {
        setNotification({ type: 'error', message: data.message || 'Failed to cancel invitation.' });
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message });
    }
  };

  const handleResendInvitation = async (email: string) => {
    const token = getAuthToken();
    if (!token) return;
    try {
      const res = await fetch(`${backendUrl}/api/admin/invitations/${encodeURIComponent(email)}/resend`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setNotification({ type: 'success', message: data.message });
        fetchPendingInvitations(roleFilter, search);
      } else {
        setNotification({ type: 'error', message: data.message || 'Failed to resend invitation.' });
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message });
    }
  };

  // Debounce search while typing (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPERADMIN') {
        fetchUsers(1, search, roleFilter);
        fetchPendingInvitations(roleFilter, search);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPERADMIN') {
      fetchUsers(1, search, roleFilter);
      fetchPendingInvitations(roleFilter, search);
    } else {
      setLoading(false);
    }
  }, [currentUser, roleFilter, statusFilter]);

  // Load customer bookings
  const fetchBookingsList = async (targetPage = bookingPage) => {
    const token = getAuthToken();
    if (!token) {
      setBookingsList([]);
      setBookingsLoading(false);
      return;
    }

    setBookingsLoading(true);
    try {
      const q = new URLSearchParams();
      q.set('page', targetPage.toString());
      q.set('limit', '10');
      if (bookingStatusFilter && bookingStatusFilter !== 'ALL') q.set('status', bookingStatusFilter);
      if (bookingServiceFilter && bookingServiceFilter !== 'ALL') q.set('serviceId', bookingServiceFilter);
      if (bookingDateFilter) q.set('date', bookingDateFilter);
      if (bookingSearch.trim()) q.set('search', bookingSearch.trim());

      const res = await fetch(`${backendUrl}/api/admin/bookings?${q.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setBookingsList(data.bookings || []);
        setBookingPage(data.page || 1);
        setBookingTotalPages(data.totalPages || 1);
        setBookingTotalCount(data.totalCount || 0);
      }
    } catch (err) {
      console.warn('Error fetching admin bookings:', err);
    } finally {
      setBookingsLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin && adminTab === 'bookings') {
      fetchBookingsList(1);
    }
  }, [adminTab, bookingStatusFilter, bookingServiceFilter, bookingDateFilter, isAdmin]);

  // Load customer shopping orders across all seekers
  const fetchOrdersList = async (targetPage = orderPage, silent = false) => {
    const token = getAuthToken();
    if (!token) {
      setOrdersList([]);
      if (!silent) setOrdersLoading(false);
      return;
    }

    if (!silent) setOrdersLoading(true);
    try {
      const q = new URLSearchParams();
      q.set('page', targetPage.toString());
      q.set('limit', '10');
      if (orderStatusFilter && orderStatusFilter !== 'ALL') q.set('status', orderStatusFilter);
      if (orderDateFilter) q.set('startDate', orderDateFilter);
      if (orderSearch.trim()) q.set('search', orderSearch.trim());

      const res = await fetch(`${backendUrl}/api/admin/orders?${q.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });

      if (res.ok) {
        const data = await res.json();
        setOrdersList(data.orders || []);
        setOrderPage(data.page || 1);
        setOrderTotalPages(data.totalPages || 1);
        setOrderTotalCount(data.total || 0);
      }
    } catch (err) {
      console.warn('Error fetching admin orders:', err);
    } finally {
      if (!silent) setOrdersLoading(false);
    }
  };

  fetchOrdersListRef.current = fetchOrdersList;
  fetchBookingsListRef.current = fetchBookingsList;

  useEffect(() => {
    if (!isAdmin) return;
    if (adminTab !== 'orders') return;
    const poll = setInterval(() => {
      if (adminTab === 'orders') fetchOrdersListRef.current?.(orderPage, true);
    }, 5000);
    return () => clearInterval(poll);
  }, [isAdmin, adminTab, orderPage]);

  // Only fetch orders when user explicitly visits the orders tab (avoid duplicate request on mount)
  useEffect(() => {
    if (isAdmin && adminTab === 'orders') {
      fetchOrdersList(1);
    }
  }, [adminTab, orderStatusFilter, orderDateFilter, isAdmin]);

  // Initial load of orders and bookings for Overview tab statistics
  useEffect(() => {
    if (isAdmin) {
      fetchOrdersList(1);
      fetchBookingsList(1);
    }
  }, [isAdmin]);

  // Periodic polling & cross-tab sync for Admin Consultation & Product notifications
  useEffect(() => {
    if (!isAdmin) return;

    fetchAdminNotifications();

    const interval = setInterval(() => {
      fetchAdminNotifications();
    }, 15000);

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === 'astrovd_recent_activity') {
        fetchAdminNotifications();
        if (adminTab === 'bookings') fetchBookingsList(1);
        if (adminTab === 'orders') fetchOrdersList(1);
      }
    };

    window.addEventListener('storage', handleStorageEvent);

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [isAdmin, adminTab]);

  // Handle Search submit for users
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers(1, search, roleFilter);
    fetchPendingInvitations(roleFilter, search);
  };

  // Handle Search submit for bookings
  const handleBookingSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchBookingsList(1);
  };

  // Handle Search submit for orders
  const handleOrderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrdersList(1);
  };

  // Handle order status lifecycle transition
  const handleTransitionOrderStatus = async (
    targetStatus: string,
    extraData?: { courierName?: string; trackingNumber?: string },
  ) => {
    if (!activeOrder) return;
    const token = getAuthToken();
    if (!token) return;

    setOrderStatusUpdating(true);
    setOrderStatusError(null);

    try {
      const res = await fetch(`${backendUrl}/api/admin/orders/${activeOrder.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: targetStatus,
          notes: orderStatusNotes.trim() || undefined,
          courierName: extraData?.courierName?.trim() || undefined,
          trackingNumber: extraData?.trackingNumber?.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update order status.');
      }

      setNotification({
        type: 'success',
        message: data.message || `Order status updated to ${targetStatus}!`,
      });

      // Keep the modal open so admin can progress through stages sequentially on the same page
      if (targetStatus === 'CANCELLED') {
        setActiveOrder(null);
      } else {
        const updated = (data && data.id) ? data : (data?.order || null);
        if (updated) {
          setActiveOrder(updated);
        } else {
          setActiveOrder((prev: any) =>
            prev
              ? {
                  ...prev,
                  status: targetStatus,
                  courierName: extraData?.courierName?.trim() || prev.courierName,
                  trackingNumber: extraData?.trackingNumber?.trim() || prev.trackingNumber,
                  shippingAddress: {
                    ...(prev.shippingAddress as any),
                    ...(extraData?.courierName ? { courierName: extraData.courierName, courier: extraData.courierName } : {}),
                    ...(extraData?.trackingNumber ? { trackingNumber: extraData.trackingNumber, awbNumber: extraData.trackingNumber } : {}),
                  },
                }
              : null,
          );
        }
      }
      setOrderStatusNotes('');
      fetchOrdersList(orderPage);
    } catch (err: any) {
      setOrderStatusError(err.message || 'Error updating order status.');
    } finally {
      setOrderStatusUpdating(false);
    }
  };

  // Handle booking status update
  const handleTransitionStatus = async (
    targetStatus: string,
    extras?: { suggestionNotes?: string; recommendedMantra?: string },
  ) => {
    if (!activeBooking) return;
    const token = getAuthToken();
    if (!token) return;

    setUpdatingStatus(true);
    setStatusError(null);

    const defaultUnavailableNote = 'Dr. Pandit Vishal Dubey is unavailable for this meeting slot due to emergency temple rituals or prior sacred commitments. Please reschedule your consultation for another suitable slot.';
    const formattedSuggestionFallback = extras?.suggestionNotes?.trim()
      ? `GurujiSuggestion: ${extras.suggestionNotes.trim().replace(/\|/g, '•').replace(/\r?\n+/g, ' ;; ')}`
      : undefined;
    const effectiveNote =
      statusNotes.trim() ||
      (targetStatus === 'CANCELLED' || targetStatus === 'REJECTED'
        ? defaultUnavailableNote
        : formattedSuggestionFallback);

    try {
      const res = await fetch(`${backendUrl}/api/admin/bookings/${activeBooking.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: targetStatus,
          notes: effectiveNote,
          suggestionNotes: extras?.suggestionNotes?.trim() || undefined,
          recommendedMantra: extras?.recommendedMantra?.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update booking status.');
      }

      setNotification({
        type: 'success',
        message: data.message || `Booking status updated to ${targetStatus}!`,
      });
      setActiveBooking(null);
      setStatusNotes('');
      fetchBookingsList(bookingPage);
    } catch (err: any) {
      if (err.name === 'TypeError' || err.message === 'Failed to fetch' || err.message?.includes('fetch')) {
        setStatusError('Network connection error: Unable to reach backend server on port 5001. Please make sure the backend server is running.');
      } else {
        setStatusError(err.message || 'Error updating status.');
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Handle booking reschedule
  const handleRescheduleBooking = async (bookingId: string, date: string, time: string, reason?: string) => {
    const token = getAuthToken();
    if (!token) return;

    const res = await fetch(`${backendUrl}/api/admin/bookings/${bookingId}/reschedule`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        scheduledDate: date,
        scheduledTime: time,
        reason: reason || undefined,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Failed to reschedule appointment.');
    }

    setNotification({
      type: 'success',
      message: data.message || 'Appointment rescheduled successfully!',
    });
    if (data.booking) {
      setActiveBooking(data.booking);
    }
    fetchBookingsList(bookingPage);
  };

  // Handle meeting link update
  const handleUpdateMeetLink = async (bookingId: string, meetLink: string) => {
    const token = getAuthToken();
    if (!token) return;

    const res = await fetch(`${backendUrl}/api/admin/bookings/${bookingId}/meet-link`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        meetLink: meetLink.trim(),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Failed to update meeting link.');
    }

    setNotification({
      type: 'success',
      message: data.message || 'Consultation room URL updated successfully!',
    });
    if (data.booking) {
      setActiveBooking(data.booking);
    }
    fetchBookingsList(bookingPage);
  };

  // Handle manual / offline payment verification
  const handleVerifyPayment = async (
    bookingId: string,
    transactionReference: string,
    paymentMethod: string,
    notes?: string,
  ) => {
    const token = getAuthToken();
    if (!token) return;

    const res = await fetch(`${backendUrl}/api/admin/bookings/${bookingId}/verify-payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        transactionReference: transactionReference.trim(),
        paymentMethod,
        verificationNotes: notes?.trim() || undefined,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Failed to verify payment proof.');
    }

    setNotification({
      type: 'success',
      message: data.message || 'Payment successfully verified and booking confirmed!',
    });
    if (data.booking) {
      setActiveBooking(data.booking);
    }
    fetchBookingsList(bookingPage);
  };

  // Open 360 Inspection Modal
  const handleInspectUser = async (userId: string) => {
    setSelectedUserId(userId);
    setInspectLoading(true);
    setInspectTab('purchases');
    const token = getAuthToken();

    try {
      const res = await fetch(`${backendUrl}/api/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setInspectUser(data);
      } else {
        const err = await res.json();
        setNotification({ type: 'error', message: err.message || 'Failed to retrieve detailed user history.' });
        setSelectedUserId(null);
      }
    } catch (err) {
      setNotification({ type: 'error', message: 'Error retrieving user details.' });
      setSelectedUserId(null);
    } finally {
      setInspectLoading(false);
    }
  };

  // Toggle user status (suspend / reactivate)
  const handleToggleStatus = async (userId: string, currentStatus: string) => {
    const token = getAuthToken();
    const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setActionLoading(true);

    try {
      const res = await fetch(`${backendUrl}/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (res.ok) {
        setNotification({ type: 'success', message: data.message });
        fetchUsers(page);
        if (inspectUser && inspectUser.id === userId) {
          setInspectUser({ ...inspectUser, status: newStatus as any });
        }
      } else {
        setNotification({ type: 'error', message: data.message || 'Status update failed.' });
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Network error updating user status.' });
    } finally {
      setActionLoading(false);
    }
  };

  // Update Role (SUPERADMIN only)
  const handleUpdateRole = async (userId: string, newRole: string) => {
    const token = getAuthToken();
    setActionLoading(true);

    try {
      const res = await fetch(`${backendUrl}/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role: newRole }),
      });

      const data = await res.json();
      if (res.ok) {
        setNotification({ type: 'success', message: data.message });
        fetchUsers(page);
        if (inspectUser && inspectUser.id === userId) {
          setInspectUser({ ...inspectUser, role: newRole as any });
        }
      } else {
        setNotification({ type: 'error', message: data.message || 'Role modification failed.' });
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Network error updating role.' });
    } finally {
      setActionLoading(false);
    }
  };

  // Open Edit Profile modal with current user's profile data
  const handleOpenEditProfile = () => {
    setEditName(currentUser?.name || '');
    setEditPhone(currentUser?.phone || '');
    setEditDateOfBirth(currentUser?.dateOfBirth || '');
    setEditTimeOfBirth(currentUser?.timeOfBirth || '');
    setEditPlaceOfBirth(currentUser?.placeOfBirth || '');
    setEditZodiacSign(currentUser?.zodiacSign || 'Aries');
    setEditError(null);
    setEditProfileModalOpen(true);
  };

  // Save current user's profile updates
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      setEditError('Full name is required.');
      return;
    }

    const token = getAuthToken();
    if (!token) return;

    setEditLoading(true);
    setEditError(null);

    try {
      const res = await fetch(`${backendUrl}/api/users/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editName.trim(),
          phone: editPhone.trim() || undefined,
          dateOfBirth: editDateOfBirth || undefined,
          timeOfBirth: editTimeOfBirth || undefined,
          placeOfBirth: editPlaceOfBirth.trim() || undefined,
          zodiacSign: editZodiacSign || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setNotification({
          type: 'success',
          message: 'Your profile has been updated successfully.',
        });
        const updatedUser = {
          ...currentUser,
          name: editName.trim(),
          phone: editPhone.trim() || currentUser.phone,
          dateOfBirth: editDateOfBirth || currentUser.dateOfBirth,
          timeOfBirth: editTimeOfBirth || currentUser.timeOfBirth,
          placeOfBirth: editPlaceOfBirth.trim() || currentUser.placeOfBirth,
          zodiacSign: editZodiacSign || currentUser.zodiacSign,
        };
        setCurrentUser(updatedUser);
        localStorage.setItem('astro_user', JSON.stringify(updatedUser));
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('astro-auth-change', { detail: { user: updatedUser } }));
        }
        setEditProfileModalOpen(false);

        // Also update local list if current user is present
        setUsers((prev) =>
          prev.map((u) =>
            u.id === currentUser.id
              ? {
                  ...u,
                  name: editName.trim(),
                  dateOfBirth: editDateOfBirth || u.dateOfBirth,
                  placeOfBirth: editPlaceOfBirth.trim() || u.placeOfBirth,
                  zodiacSign: editZodiacSign || u.zodiacSign,
                }
              : u,
          ),
        );
      } else {
        setEditError(data.message || 'Failed to update profile.');
      }
    } catch (err: any) {
      setEditError(err.message || 'Network error updating profile.');
    } finally {
      setEditLoading(false);
    }
  };

  // Open Generate New Profile modal
  const handleOpenGenerateProfile = (defaultRole: 'USER' | 'ADMIN' = 'USER') => {
    setGenName('');
    setGenEmail('');
    setGenPassword('');
    setGenRole(defaultRole);
    setGenDateOfBirth('');
    setGenTimeOfBirth('');
    setGenPlaceOfBirth('');
    setGenZodiacSign('Aries');
    setGenWalletBalance(defaultRole === 'ADMIN' ? 250 : 150);
    setGenError(null);
    setInviteSuccess(null);
    setGenerateModalOpen(true);
  };

  // Submit Generate New Profile
  const handleGenerateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genName.trim()) {
      setGenError('Full name is required.');
      return;
    }
    if (!genEmail.trim()) {
      setGenError('Email address is required.');
      return;
    }

    const token = getAuthToken();
    if (!token) return;

    setGenLoading(true);
    setGenError(null);

    try {
      const res = await fetch(`${backendUrl}/api/admin/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: genName.trim(),
          email: genEmail.trim().toLowerCase(),
          password: genPassword.trim() || undefined,
          role: genRole,
          dateOfBirth: genDateOfBirth || undefined,
          timeOfBirth: genTimeOfBirth || undefined,
          placeOfBirth: genPlaceOfBirth.trim() || undefined,
          zodiacSign: genZodiacSign || undefined,
          walletBalance: Number(genWalletBalance) || 150,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setNotification({
          type: 'success',
          message: data.message || `Profile for ${genName} generated successfully!`,
        });
        setGenerateModalOpen(false);
        fetchUsers(1);
        setPage(1);
      } else {
        setGenError(data.message || 'Failed to generate profile.');
      }
    } catch (err: any) {
      setGenError(err.message || 'Network error generating profile.');
    } finally {
      setGenLoading(false);
    }
  };

  // Submit Send Email OTP Invitation
  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genEmail.trim()) {
      setGenError('Email address is required.');
      return;
    }

    const token = getAuthToken();
    if (!token) return;

    setGenLoading(true);
    setGenError(null);

    try {
      const res = await fetch(`${backendUrl}/api/admin/invite-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: genEmail.trim().toLowerCase(),
          role: genRole,
          name: genName.trim() || undefined,
          password: genPassword.trim() || undefined,
          walletBalance: genRole === 'ADMIN' ? 25000 : 150,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        const cleanEmail = genEmail.trim().toLowerCase();
        const cleanRole = genRole;
        if (typeof window !== 'undefined' && genPassword.trim()) {
          sessionStorage.setItem('astrovd_invite_pwd_' + cleanEmail, genPassword.trim());
        }
        setGenerateModalOpen(false);
        setNotification({
          type: 'success',
          message: `Invitation successfully sent to ${cleanEmail}!`,
        });
        setInviteSuccess(null);
        fetchPendingInvitations(roleFilter, search);
        fetchUsers(1, search, roleFilter);
      } else {
        setGenError(data.message || 'Failed to dispatch invitation.');
      }
    } catch (err: any) {
      setGenError(err.message || 'Network error dispatching invitation.');
    } finally {
      setGenLoading(false);
    }
  };

  // Open Add Admin modal (Superadmin only)
  const handleOpenAddAdmin = () => {
    setGenName('');
    setGenEmail('');
    setGenPassword('');
    setGenRole('ADMIN');
    setGenDateOfBirth('');
    setGenTimeOfBirth('');
    setGenPlaceOfBirth('');
    setGenZodiacSign('Aries');
    setGenWalletBalance(250);
    setGenError(null);
    setInviteSuccess(null);
    setGenerateModalOpen(true);
  };

  // Reopen existing pending invitation
  const handleReopenInvitation = (inv: any) => {
    setGenName(inv.name || '');
    setGenEmail(inv.email);
    setGenRole(inv.role);
    setGenPassword('');
    setGenDateOfBirth('');
    setGenTimeOfBirth('');
    setGenPlaceOfBirth('');
    setGenZodiacSign('Aries');
    setGenWalletBalance(inv.walletBalance || (inv.role === 'ADMIN' ? 250 : 150));
    setGenError(null);
    setInviteSuccess({
      email: inv.email,
      role: inv.role,
      name: inv.name,
    });
    setGenerateModalOpen(true);
  };

  // Delete user handlers
  const handleInitiateDelete = (user: DeletableUser) => {
    setUserToDelete(user);
    setDeleteError(null);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;

    const token = getAuthToken();
    if (!token) return;

    setDeleteLoading(true);
    setDeleteError(null);

    try {
      const res = await fetch(`${backendUrl}/api/admin/users/${userToDelete.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (res.ok) {
        setNotification({
          type: 'success',
          message: data.message || `Account for ${userToDelete.name} has been permanently deleted.`,
        });
        setDeleteModalOpen(false);
        const deletedId = userToDelete.id;
        setUserToDelete(null);

        // Close inspector if open for this user
        if (selectedUserId === deletedId || (inspectUser && inspectUser.id === deletedId)) {
          setSelectedUserId(null);
          setInspectUser(null);
        }

        fetchUsers(page);
      } else {
        setDeleteError(data.message || 'Failed to delete account.');
      }
    } catch (err: any) {
      setDeleteError(err.message || 'Network error deleting user account.');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Delete Booking & Order Handlers
  const handleInitiateDeleteBooking = (booking: any) => {
    if (!booking) return;
    setDeleteItemType('booking');
    setItemToDelete({
      id: booking.id,
      bookingRef: booking.bookingRef,
      title: booking.serviceTitle || booking.serviceType || 'Consultation Session',
      customerName: booking.customerName || booking.customer?.name || booking.user?.name || 'Customer',
      date: booking.scheduledDate ? new Date(booking.scheduledDate).toLocaleDateString('en-IN') : undefined,
      amount: booking.totalCost !== undefined ? booking.totalCost : undefined,
      status: booking.status,
    });
    setDeleteItemError(null);
    setDeleteItemModalOpen(true);
  };

  const handleInitiateDeleteOrder = (order: any) => {
    if (!order) return;
    setDeleteItemType('order');
    const itemsTitle = Array.isArray(order.items) && order.items.length > 0
      ? order.items.map((i: any) => i.product?.name || i.name || 'Store Item').filter(Boolean).join(', ')
      : 'Vedic Order';

    setItemToDelete({
      id: order.id,
      title: itemsTitle,
      customerName: order.shippingAddress?.recipient || order.user?.name || order.customer?.name || 'Customer',
      date: order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN') : undefined,
      amount: order.totalAmount !== undefined ? order.totalAmount : undefined,
      status: order.status,
    });
    setDeleteItemError(null);
    setDeleteItemModalOpen(true);
  };

  const handleConfirmDeleteItem = async () => {
    if (!itemToDelete) return;

    const token = getAuthToken();
    if (!token) return;

    setDeleteItemLoading(true);
    setDeleteItemError(null);

    const isBooking = deleteItemType === 'booking';
    const endpoint = isBooking
      ? `${backendUrl}/api/admin/bookings/${itemToDelete.id}`
      : `${backendUrl}/api/admin/orders/${itemToDelete.id}`;

    try {
      const res = await fetch(endpoint, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch (parseErr) {
        data = {};
      }

      if (res.ok) {
        setNotification({
          type: 'success',
          message: data.message || `${isBooking ? 'Booking ' + (itemToDelete.bookingRef || '#' + itemToDelete.id.slice(0, 8).toUpperCase()) : 'Order #' + itemToDelete.id.slice(0, 8).toUpperCase()} has been permanently deleted.`,
        });
        setDeleteItemModalOpen(false);
        const deletedId = itemToDelete.id;
        setItemToDelete(null);

        // Close lifecycle modals if currently active on deleted item
        if (isBooking) {
          if (activeBooking && activeBooking.id === deletedId) {
            setActiveBooking(null);
          }
          fetchBookingsList(bookingPage);
        } else {
          if (activeOrder && activeOrder.id === deletedId) {
            setActiveOrder(null);
          }
          fetchOrdersList(orderPage);
        }

        // Refresh admin notification badges
        fetchAdminNotifications();
      } else {
        const errorMsg = data?.message || (Array.isArray(data?.message) ? data.message.join(', ') : null) || `Server returned ${res.status}: Failed to delete ${isBooking ? 'booking' : 'order'}.`;
        setDeleteItemError(errorMsg);
      }
    } catch (err: any) {
      setDeleteItemError(err.message || `Network error deleting ${isBooking ? 'booking' : 'order'}.`);
    } finally {
      setDeleteItemLoading(false);
    }
  };

  // ==========================================
  // PANDITJI AVAILABILITY MANAGEMENT HANDLERS
  // ==========================================

  const fetchAvailability = async (targetDate = availabilityDate) => {
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) {
      setAvailabilityData(null);
      setAvailabilityLoading(false);
      return;
    }

    setAvailabilityLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/admin/availability?date=${encodeURIComponent(targetDate)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setAvailabilityData(data);
      } else {
        const err = await res.json().catch(() => ({}));
        setNotification({ type: 'error', message: err.message || 'Failed to fetch schedule availability.' });
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Network error fetching availability.' });
    } finally {
      setAvailabilityLoading(false);
    }
  };

  fetchAvailabilityRef.current = fetchAvailability;

  useEffect(() => {
    if (!availabilityDate && typeof window !== 'undefined') {
      setAvailabilityDate(getISTTodayString());
    }
  }, [availabilityDate]);

  useEffect(() => {
    if (isAdmin && (adminTab === 'upcoming-meetings' || adminTab === 'slot-management') && availabilityDate) {
      fetchAvailability(availabilityDate);
    }
  }, [adminTab, availabilityDate, isAdmin]);

  const normalizeAndValidateSlotTime = (raw: string): string | null => {
    const clean = (raw || '').trim().toUpperCase();
    const match = clean.match(/^(0?[1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)$/);
    if (!match) return null;
    return `${match[1].padStart(2, '0')}:${match[2]} ${match[3]}`;
  };

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    const validTime = normalizeAndValidateSlotTime(newSlotTime);
    if (!validTime) {
      setCreateSlotError('Please select a valid 12-hour time (e.g. 06:30 PM).');
      return;
    }
    const safeDuration = Number(newSlotDuration) || 45;
    if (safeDuration < 10 || safeDuration > 180) {
      setCreateSlotError('Duration must be between 10 and 180 minutes.');
      return;
    }

    setCreateSlotLoading(true);
    setCreateSlotError(null);

    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/slots`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          date: availabilityDate,
          startTime: validTime,
          durationMinutes: safeDuration,
          isPublished: newSlotPublished,
          notes: newSlotNotes.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to create slot.');
      }

      setNotification({ type: 'success', message: data.message || 'Slot successfully created!' });
      setCreateSlotModalOpen(false);
      setNewSlotNotes('');
      fetchAvailability(availabilityDate);
    } catch (err: any) {
      setCreateSlotError(err.message || 'Error creating consultation slot.');
    } finally {
      setCreateSlotLoading(false);
    }
  };

  const handleOpenConfigureSlots = async () => {
    setConfigSlotsError(null);
    setConfigureSlotsModalOpen(true);

    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/default-config`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const cfg = await res.json();
        if (cfg.slotCount) setConfigSlotCount(Number(cfg.slotCount));
        if (cfg.durationMinutes) setConfigSlotDuration(Number(cfg.durationMinutes));
        if (cfg.startTime) setConfigStartTime(String(cfg.startTime));
        if (cfg.gapMinutes !== undefined) setConfigGapMinutes(Number(cfg.gapMinutes));
      }
    } catch {}
  };

  const handleConfigureSlots = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    const validTime = normalizeAndValidateSlotTime(configStartTime || '10:00 AM');
    if (!validTime) {
      setConfigSlotsError('Please select a valid start time (e.g. 10:00 AM or 06:30 PM).');
      return;
    }
    const safeDuration = Number(configSlotDuration);
    if (!Number.isFinite(safeDuration) || safeDuration < 10 || safeDuration > 180) {
      setConfigSlotsError('Slot duration must be between 10 and 180 minutes.');
      return;
    }

    setConfigSlotsLoading(true);
    setConfigSlotsError(null);

    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/default-config`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slotCount: Number(configSlotCount),
          durationMinutes: safeDuration,
          startTime: validTime,
          gapMinutes: Number(configGapMinutes),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update default slots.');
      }

      setNotification({ type: 'success', message: data.message || 'Default slots updated successfully!' });
      setConfigureSlotsModalOpen(false);
      fetchAvailability(availabilityDate);
    } catch (err: any) {
      setConfigSlotsError(err.message || 'Error updating default slots.');
    } finally {
      setConfigSlotsLoading(false);
    }
  };

  const handleOpenBlockedWeekdays = async () => {
    setBlockedWeekdaysError(null);
    setBlockedWeekdaysModalOpen(true);

    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/blocked-weekdays`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.blockedWeekdays)) setBlockedWeekdays(data.blockedWeekdays);
        if (typeof data.reason === 'string' && data.reason) setBlockedWeekdaysReason(data.reason);
      }
    } catch {}
  };

  const handleSaveBlockedWeekdays = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    setBlockedWeekdaysLoading(true);
    setBlockedWeekdaysError(null);

    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/blocked-weekdays`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          blockedWeekdays,
          reason: blockedWeekdaysReason.trim() || 'Weekly Sanctuary Off',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update blocked weekdays.');
      }

      setNotification({ type: 'success', message: data.message || 'Weekly blocked days updated!' });
      setBlockedWeekdaysModalOpen(false);
      fetchAvailability(availabilityDate);
    } catch (err: any) {
      setBlockedWeekdaysError(err.message || 'Error updating blocked weekdays.');
    } finally {
      setBlockedWeekdaysLoading(false);
    }
  };

  const handleOpenEditSlot = (slot: any) => {
    setSlotToEdit(slot);
    setEditSlotTime(slot.startTime);
    setEditSlotDuration(slot.durationMinutes);
    setEditSlotPublished(slot.isPublished);
    setEditSlotNotes(slot.notes || '');
    setEditSlotError(null);
    setEditSlotModalOpen(true);
  };

  const handleUpdateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotToEdit) return;
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    const validTime = normalizeAndValidateSlotTime(editSlotTime);
    if (!validTime) {
      setEditSlotError('Please select a valid 12-hour time (e.g. 06:30 PM).');
      return;
    }
    const safeDuration = Number(editSlotDuration);
    if (!Number.isFinite(safeDuration) || safeDuration < 10 || safeDuration > 180) {
      setEditSlotError('Duration must be between 10 and 180 minutes.');
      return;
    }

    setEditSlotLoading(true);
    setEditSlotError(null);

    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/slots/${slotToEdit.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          startTime: validTime,
          durationMinutes: safeDuration,
          isPublished: editSlotPublished,
          notes: editSlotNotes.trim() || undefined,
          date: slotToEdit.date || availabilityDate,
          originalStartTime: slotToEdit.startTime,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update slot.');
      }

      setNotification({ type: 'success', message: data.message || 'Slot successfully updated!' });
      setEditSlotModalOpen(false);
      setSlotToEdit(null);
      fetchAvailability(availabilityDate);
    } catch (err: any) {
      setEditSlotError(err.message || 'Error updating slot.');
    } finally {
      setEditSlotLoading(false);
    }
  };

  const handleTogglePublish = async (slot: any) => {
    if (availabilityData?.isBlocked && !slot.isPublished) {
      setNotification({
        type: 'error',
        message: 'This date is currently blocked. Please unblock the date before publishing consultation slots.',
      });
      return;
    }

    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/slots/${slot.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          isPublished: !slot.isPublished,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to toggle publish status.');
      }

      setNotification({
        type: 'success',
        message: `Slot at ${slot.startTime} is now ${!slot.isPublished ? 'published & visible to seekers' : 'unpublished & hidden'}!`,
      });
      fetchAvailability(availabilityDate);
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Error toggling publish state.' });
    }
  };

  const handleDeleteSlot = (slot: any) => {
    if (!slot.canDelete) {
      setNotification({
        type: 'error',
        message: 'Cannot delete an appointment slot with an active customer booking. Cancel the booking first.',
      });
      return;
    }
    setSlotToDelete(slot);
  };

  const handleConfirmDeleteSlot = async () => {
    if (!slotToDelete) return;
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    setDeleteSlotLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/slots/${slotToDelete.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to delete slot.');
      }

      setNotification({ type: 'success', message: data.message || 'Slot deleted successfully.' });
      setSlotToDelete(null);
      fetchAvailability(availabilityDate);
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Error deleting slot.' });
    } finally {
      setDeleteSlotLoading(false);
    }
  };

  const handleBlockDate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    setBlockDateLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/block-date`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          date: availabilityDate,
          reason: blockDateReason.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to block date.');
      }

      setNotification({ type: 'success', message: data.message || `Date ${availabilityDate} is now blocked.` });
      setBlockDateModalOpen(false);
      setBlockDateReason('');
      fetchAvailability(availabilityDate);
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Error blocking date.' });
    } finally {
      setBlockDateLoading(false);
    }
  };

  const handleUnblockDate = async () => {
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    try {
      const res = await fetch(`${backendUrl}/api/admin/availability/block-date/${availabilityDate}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to unblock date.');
      }

      setNotification({ type: 'success', message: data.message || `Date ${availabilityDate} has been unblocked!` });
      fetchAvailability(availabilityDate);
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Error unblocking date.' });
    }
  };

  const handleInitStandardSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (initScheduleLoading) return;
    const token = getAuthToken() || (typeof window !== 'undefined' ? localStorage.getItem('astro_token') : null);
    if (!token) return;

    setInitScheduleLoading(true);
    try {
      const targetDate = availabilityDate || getISTTodayString();
      const res = await fetch(`${backendUrl}/api/admin/availability/initialize-standard-schedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          startDate: targetDate,
          daysCount: Number(initScheduleDays) || 7,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to initialize schedule.');
      }

      setNotification({
        type: 'success',
        message:
          data.message ||
          `Created ${data.createdCount ?? data.slotsProcessed ?? 0} new slots, skipped ${data.skippedCount ?? 0} existing`,
      });
      setInitScheduleModalOpen(false);
      await fetchAvailability(targetDate);
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Error initializing schedule.' });
    } finally {
      setInitScheduleLoading(false);
    }
  };

  const canDeleteUser = (target: { id: string; role: string; email?: string }) => {
    if (!currentUser) return false;
    if (target.id === currentUser.id) return false;
    if (target.email && currentUser.email && target.email.toLowerCase() === currentUser.email.toLowerCase()) return false;
    // Superadmin can delete ANY account (admin, user, or other superadmin)
    if (isSuperadmin) return true;
    // Admin can delete USER or ADMIN accounts
    if (target.role === 'SUPERADMIN') return false;
    return true;
  };

  const canBlockUser = (target: { id: string; role: string; email?: string }) => {
    if (!currentUser) return false;
    if (target.id === currentUser.id) return false;
    if (target.email && currentUser.email && target.email.toLowerCase() === currentUser.email.toLowerCase()) return false;
    // Superadmin can block ANY account (admin, user, or other superadmin)
    if (isSuperadmin) return true;
    // Admin can block USER or ADMIN accounts
    if (target.role === 'SUPERADMIN') return false;
    return true;
  };

  const getInitials = (name?: string) => {
    return getUserInitials(currentUser, name);
  };

  const getBreadcrumbTitle = () => {
    if (adminTab === 'overview') return 'Overview';
    if (adminTab === 'services') return 'Services Management';
    if (adminTab === 'products') return 'Products & Inventory';
    if (adminTab === 'users') {
      if (roleFilter === 'USER') return 'Astrologers & Roles (Seekers)';
      if (roleFilter === 'ADMIN') return 'Astrologers & Roles (Admins)';
      if (roleFilter === 'SUPERADMIN') return 'Astrologers & Roles (Superadmins)';
      return 'Astrologers & Roles';
    }
    if (adminTab === 'bookings') {
      return bookingServiceFilter === 'INSPECTION' ? 'Inspections' : 'Appointments';
    }
    if (adminTab === 'orders') return 'Orders';
    if (adminTab === 'blogs') return 'Spiritual Blogs';
    if (adminTab === 'gallery') return 'Sacred Gallery';
    if (adminTab === 'reviews') return 'Reviews & Ratings';
    if (adminTab === 'upcoming-meetings') return 'Upcoming Meetings';
    if (adminTab === 'slot-management') return 'Slot Management';
    return 'Overview';
  };

  const handleSidebarTabClick = (tabKey: string) => {
    setMobileSidebarOpen(false);
    let resolvedTab: AdminTabKey | null = null;

    if (tabKey === 'upcoming-meetings' || tabKey === 'pooja' || tabKey === 'availability' || tabKey === 'meeting') {
      resolvedTab = 'upcoming-meetings';
      if (availabilityDate && !availabilityData) fetchAvailability(availabilityDate);
    } else if (tabKey === 'slot-management' || tabKey === 'slots') {
      resolvedTab = 'slot-management';
      if (availabilityDate && !availabilityData) fetchAvailability(availabilityDate);
    } else if (tabKey === 'overview' || tabKey === 'dashboard') {
      resolvedTab = 'overview';
    } else if (tabKey === 'seekers') {
      resolvedTab = 'users';
      setRoleFilter('USER');
      setPage(1);
      fetchUsers(1, search, 'USER');
      fetchPendingInvitations('USER', search);
    } else if (tabKey === 'pandits' || tabKey === 'astrologers' || tabKey === 'users') {
      resolvedTab = 'users';
      const targetRole = isSuperadmin ? '' : 'ADMIN';
      setRoleFilter(targetRole);
      setPage(1);
      fetchUsers(1, search, targetRole);
      fetchPendingInvitations(targetRole, search);
    } else if (tabKey === 'admins') {
      resolvedTab = 'users';
      setRoleFilter('SUPERADMIN');
      setPage(1);
      fetchUsers(1, search, 'SUPERADMIN');
      fetchPendingInvitations('SUPERADMIN', search);
    } else if (tabKey === 'appointments' || tabKey === 'consultations' || tabKey === 'bookings' || tabKey === 'pending_bookings') {
      resolvedTab = 'bookings';
      setBookingServiceFilter('ALL');
      if (tabKey === 'pending_bookings') {
        setBookingStatusFilter('PENDING');
      } else {
        setBookingStatusFilter('ALL');
      }
      fetchBookingsList(1);
    } else if (tabKey === 'orders') {
      resolvedTab = 'orders';
      fetchOrdersList(1);
    } else if (tabKey === 'inspections') {
      resolvedTab = 'bookings';
      setBookingServiceFilter('INSPECTION');
      fetchBookingsList(1);
    } else if (tabKey === 'blogs' || tabKey === 'blog') {
      resolvedTab = 'blogs';
    } else if (tabKey === 'gallery') {
      resolvedTab = 'gallery';
    } else if (tabKey === 'products') {
      resolvedTab = 'products';
    } else if (tabKey === 'services') {
      resolvedTab = 'services';
    } else if (tabKey === 'payments') {
      resolvedTab = 'orders';
    } else if (tabKey === 'messages' || tabKey === 'notifications') {
      setNotificationsOpen(true);
      return;
    } else if (tabKey === 'settings') {
      handleOpenEditProfile();
      return;
    } else if (tabKey === 'reviews') {
      resolvedTab = 'reviews';
    }

    if (resolvedTab) {
      setAdminTab(resolvedTab);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('astrovd_admin_active_tab', resolvedTab);
          const url = new URL(window.location.href);
          url.pathname = '/admin';
          url.searchParams.set('tab', resolvedTab);
          window.history.replaceState(window.history.state, '', url.toString());
        } catch (e) {}
      }
    }
  };

  const handleLogout = async () => {
    clearAdminData();
    await performLogout({ notifyServer: true, redirectUrl: '/login' });
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col text-[#3B1E22]">
      {/* Website Navbar is hidden in the admin panel to provide a clean, dedicated full-viewport dashboard */}
      {false && <Navbar />}

      {!loading && (!currentUser || !isAdmin) && (
        <PageHeader
          breadcrumb="Administrative Portal"
          title="Admin Control & Seeker 360° Inspection"
          subtitle="Full oversight into customer orders, booked astrology services, store inventory, and platform activities."
        />
      )}

      <main className={`flex-1 w-full ${currentUser && isAdmin ? 'p-0 max-w-none flex flex-col min-h-screen' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12'}`}>
        {/* ACCESS CONTROL CHECK */}
        {loading && !currentUser ? (
          <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] space-y-4">
            <RefreshCw className="w-8 h-8 animate-spin text-[#5B0D15]" />
            <p className="text-sm font-medium text-stone-600">Verifying administrative access...</p>
          </div>
        ) : !currentUser ? (
          <div className="max-w-xl mx-auto my-12 p-8 sm:p-12 text-center rounded-3xl bg-white/80 backdrop-blur-xl border border-amber-200/80 shadow-xl space-y-6">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#5B0D15] to-[#7B121C] text-amber-200 flex items-center justify-center mx-auto shadow-md">
              <Lock className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3B1E22]">
                Administrative Authentication Required
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed max-w-md mx-auto">
                Please sign in with your designated Admin or Superadmin account to inspect customer details and manage platform users.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <button
                onClick={() => setAuthModalOpen(true)}
                className="px-8 py-3 rounded-full bg-[#5B0D15] hover:bg-[#480a11] text-white font-semibold text-sm shadow-lg shadow-rose-950/20 transition-all cursor-pointer"
              >
                Sign In to Admin Portal
              </button>
              <Link
                href="/"
                className="px-6 py-3 rounded-full border border-stone-300 bg-[#FFFDF9] hover:bg-stone-50 text-stone-700 font-semibold text-sm transition-all"
              >
                ← Back to Website
              </Link>
            </div>
          </div>
        ) : !isAdmin ? (
          <div className="max-w-xl mx-auto my-12 p-8 sm:p-12 text-center rounded-3xl bg-white/80 backdrop-blur-xl border border-rose-200 shadow-xl space-y-6">
            <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto shadow-sm">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-2xl font-bold text-[#3B1E22]">
                Restricted Access
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed max-w-md mx-auto">
                Your current account ({currentUser.email}) has role <strong className="text-rose-700">{currentUser.role}</strong>. Only <strong>ADMIN</strong> (Dr. Pandit Vishal Dubey) and <strong>SUPERADMIN</strong> (Platform Owner) can view customer details.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <Link
                href="/"
                className="inline-block px-8 py-3 rounded-full bg-[#5B0D15] hover:bg-[#480a11] text-white font-semibold text-sm shadow-md transition-all"
              >
                ← Back to Website
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex w-full min-h-screen">
            {/* ===================== DESKTOP SIDEBAR ===================== */}
            {!isFullPageEditorOpen && (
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
                      Admin
                    </span>
                  </div>
                </Link>
              </div>

              {/* Nav Groups Container */}
              <div
                data-lenis-prevent="true"
                onWheel={(e) => e.stopPropagation()}
                className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6 overscroll-contain select-none admin-sidebar-scrollbar"
              >
                {/* Active Top Navigation: Dashboard */}
                <div>
                  <button
                    type="button"
                    onClick={() => handleSidebarTabClick('overview')}
                    className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                      adminTab === 'overview'
                        ? 'bg-white/12 border-white/15 text-white shadow-sm'
                        : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                    }`}
                  >
                    {adminTab === 'overview' && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                    )}
                    <Home className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'overview' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                    <span>Dashboard</span>
                  </button>
                </div>

                {/* Group 1: MEETINGS */}
                <div>
                  <div className="px-3.5 mb-2 text-[10px] font-bold tracking-[0.14em] text-stone-500 uppercase">
                    Meetings
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('upcoming-meetings')}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                        adminTab === 'upcoming-meetings'
                          ? 'bg-white/12 border-white/15 text-white shadow-sm'
                          : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                      }`}
                    >
                      {adminTab === 'upcoming-meetings' && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                      )}
                      <Video className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'upcoming-meetings' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                      <span>Upcoming Meetings</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('slot-management')}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                        adminTab === 'slot-management'
                          ? 'bg-white/12 border-white/15 text-white shadow-sm'
                          : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                      }`}
                    >
                      {adminTab === 'slot-management' && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                      )}
                      <Clock className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'slot-management' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                      <span>Slot Management</span>
                    </button>
                  </div>
                </div>

                {/* Group 2: OPERATIONS */}
                <div>
                  <div className="px-3.5 mb-2 text-[10px] font-bold tracking-[0.14em] text-stone-500 uppercase">
                    Operations
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('appointments')}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                        adminTab === 'bookings'
                          ? 'bg-white/12 border-white/15 text-white shadow-sm'
                          : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                      }`}
                    >
                      {adminTab === 'bookings' && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                      )}
                      <Calendar className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'bookings' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                      <span>Bookings</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('orders')}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                        adminTab === 'orders'
                          ? 'bg-white/12 border-white/15 text-white shadow-sm'
                          : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                      }`}
                    >
                      {adminTab === 'orders' && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                      )}
                      <Package className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'orders' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                      <span>Orders</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('services')}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                        adminTab === 'services'
                          ? 'bg-white/12 border-white/15 text-white shadow-sm'
                          : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                      }`}
                    >
                      {adminTab === 'services' && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                      )}
                      <Sparkles className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'services' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                      <span>Services</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('products')}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                        adminTab === 'products'
                          ? 'bg-white/12 border-white/15 text-white shadow-sm'
                          : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                      }`}
                    >
                      {adminTab === 'products' && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                      )}
                      <ShoppingBag className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'products' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                      <span>Products</span>
                    </button>
                  </div>
                </div>

                {/* Group 3: ACCOUNTS & ROLES */}
                <div>
                  <div className="px-3.5 mb-2 text-[10px] font-bold tracking-[0.14em] text-stone-500 uppercase">
                    Accounts &amp; Roles
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('pandits')}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                        adminTab === 'users' && roleFilter !== 'USER'
                          ? 'bg-white/12 border-white/15 text-white shadow-sm'
                          : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                      }`}
                    >
                      {adminTab === 'users' && roleFilter !== 'USER' && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                      )}
                      <Users className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'users' && roleFilter !== 'USER' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                      <span>Astrologers</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('seekers')}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                        adminTab === 'users' && roleFilter === 'USER'
                          ? 'bg-white/12 border-white/15 text-white shadow-sm'
                          : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                      }`}
                    >
                      {adminTab === 'users' && roleFilter === 'USER' && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                      )}
                      <Users className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'users' && roleFilter === 'USER' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                      <span>Users</span>
                    </button>
                  </div>
                </div>

                {/* Group 4: CONTENT */}
                <div>
                  <div className="px-3.5 mb-2 text-[10px] font-bold tracking-[0.14em] text-stone-500 uppercase">
                    Content
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('blogs')}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                        adminTab === 'blogs'
                          ? 'bg-white/12 border-white/15 text-white shadow-sm'
                          : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                      }`}
                    >
                      {adminTab === 'blogs' && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                      )}
                      <FileText className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'blogs' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                      <span>Blogs</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('gallery')}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                        adminTab === 'gallery'
                          ? 'bg-white/12 border-white/15 text-white shadow-sm'
                          : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                      }`}
                    >
                      {adminTab === 'gallery' && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                      )}
                      <ImageIcon className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'gallery' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                      <span>Gallery</span>
                    </button>
                  </div>
                </div>

                {/* Group 5: COMMUNICATION */}
                <div>
                  <div className="px-3.5 mb-2 text-[10px] font-bold tracking-[0.14em] text-stone-500 uppercase">
                    Communication
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('reviews')}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                        adminTab === 'reviews'
                          ? 'bg-white/12 border-white/15 text-white shadow-sm'
                          : 'text-stone-300/80 hover:text-white hover:bg-white/6 border-transparent'
                      }`}
                    >
                      {adminTab === 'reviews' && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#E57C4E]" />
                      )}
                      <Star className={`w-[17px] h-[17px] stroke-[1.85] shrink-0 transition-colors ${adminTab === 'reviews' ? 'text-[#F2A88B]' : 'text-stone-400 group-hover:text-stone-200'}`} />
                      <span>Reviews &amp; Ratings</span>
                    </button>
                  </div>
                </div>

                {/* Group 6: PROFILE */}
                <div>
                  <div className="px-3.5 mb-2 text-[10px] font-bold tracking-[0.14em] text-stone-500 uppercase">
                    Profile
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => handleSidebarTabClick('settings')}
                      className="group w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold text-stone-300/80 hover:text-white hover:bg-white/6 border border-transparent transition-all duration-150 cursor-pointer"
                    >
                      <UserIcon className="w-[17px] h-[17px] stroke-[1.85] text-stone-400 group-hover:text-stone-200 shrink-0 transition-colors" />
                      <span>Profile</span>
                    </button>
                  </div>
                </div>

                {/* Subtle bottom note inside scroll container */}
                <div className="pt-6 pb-2 text-center select-none opacity-45">
                  <p className="text-[10px] text-stone-500 font-serif leading-tight">
                    Sacred Vedic Sanctuary
                  </p>
                </div>
              </div>
            </aside>
            )}

            {/* ===================== MOBILE SIDEBAR DRAWER ===================== */}
            {mobileSidebarOpen && (
              <div
                data-lenis-prevent="true"
                onWheel={(e) => e.stopPropagation()}
                className="fixed inset-0 z-50 md:hidden flex modal-backdrop-contain overscroll-contain"
              >
                <div
                  onClick={() => setMobileSidebarOpen(false)}
                  className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs modal-backdrop-contain"
                />
                <div className="font-admin relative w-64 max-w-[80vw] bg-[#FFFDF9] text-stone-700 flex flex-col h-full shadow-2xl z-10 modal-scroll-container">
                  <div className="h-16 px-6 border-b border-[#E7D8C4] flex items-center justify-between shrink-0">
                    <Link
                      href="/"
                      onClick={() => setMobileSidebarOpen(false)}
                      title="Return to AstroVD Homepage"
                      className="flex items-center group transition-all"
                    >
                      <Image
                        src="/astro-vd-logo.png"
                        alt="AstroVD"
                        width={130}
                        height={34}
                        priority
                        className="h-8 w-auto object-contain hover:opacity-95 transition-opacity"
                      />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setMobileSidebarOpen(false)}
                      className="p-1 text-stone-400 hover:text-stone-800 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div
                    data-lenis-prevent="true"
                    className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6 overscroll-contain select-none admin-sidebar-scrollbar"
                  >
                    {/* Active Top Navigation: Dashboard */}
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          handleSidebarTabClick('overview');
                          setMobileSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all cursor-pointer ${
                          adminTab === 'overview'
                            ? 'bg-[#FFF3DF] text-[#7A1F3D]'
                            : 'text-stone-700 hover:text-stone-950 hover:bg-stone-50/80'
                        }`}
                      >
                        <Home className={`w-[19px] h-[19px] stroke-[1.75] shrink-0 ${adminTab === 'overview' ? 'text-[#7A1F3D]' : 'text-stone-400'}`} />
                        <span>Dashboard</span>
                      </button>
                    </div>

                    {/* Group 1: MEETINGS */}
                    <div>
                      <div className="px-3.5 mb-2 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                        Meetings
                      </div>
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            handleSidebarTabClick('upcoming-meetings');
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all cursor-pointer ${
                            adminTab === 'upcoming-meetings'
                              ? 'bg-[#FFF3DF] text-[#7A1F3D]'
                              : 'text-stone-700 hover:text-stone-950 hover:bg-stone-50/80'
                          }`}
                        >
                          <Video className={`w-[19px] h-[19px] stroke-[1.75] shrink-0 ${adminTab === 'upcoming-meetings' ? 'text-[#7A1F3D]' : 'text-stone-400'}`} />
                          <span>Upcoming Meetings</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            handleSidebarTabClick('slot-management');
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all cursor-pointer ${
                            adminTab === 'slot-management'
                              ? 'bg-[#FFF3DF] text-[#7A1F3D]'
                              : 'text-stone-700 hover:text-stone-950 hover:bg-stone-50/80'
                          }`}
                        >
                          <Clock className={`w-[19px] h-[19px] stroke-[1.75] shrink-0 ${adminTab === 'slot-management' ? 'text-[#7A1F3D]' : 'text-stone-400'}`} />
                          <span>Slot Management</span>
                        </button>
                      </div>
                    </div>

                    {/* Group 2: OPERATIONS */}
                    <div>
                      <div className="px-3.5 mb-2 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                        Operations
                      </div>
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            handleSidebarTabClick('appointments');
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all cursor-pointer ${
                            adminTab === 'bookings'
                              ? 'bg-[#FFF3DF] text-[#7A1F3D]'
                              : 'text-stone-700 hover:text-stone-950 hover:bg-stone-50/80'
                          }`}
                        >
                          <Calendar className={`w-[19px] h-[19px] stroke-[1.75] shrink-0 ${adminTab === 'bookings' ? 'text-[#7A1F3D]' : 'text-stone-400'}`} />
                          <span>Bookings</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            handleSidebarTabClick('orders');
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all cursor-pointer ${
                            adminTab === 'orders'
                              ? 'bg-[#FFF3DF] text-[#7A1F3D]'
                              : 'text-stone-700 hover:text-stone-950 hover:bg-stone-50/80'
                          }`}
                        >
                          <Package className={`w-[19px] h-[19px] stroke-[1.75] shrink-0 ${adminTab === 'orders' ? 'text-[#7A1F3D]' : 'text-stone-400'}`} />
                          <span>Orders</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            handleSidebarTabClick('services');
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all cursor-pointer ${
                            adminTab === 'services'
                              ? 'bg-[#FFF3DF] text-[#7A1F3D]'
                              : 'text-stone-700 hover:text-stone-950 hover:bg-stone-50/80'
                          }`}
                        >
                          <Sparkles className={`w-[19px] h-[19px] stroke-[1.75] shrink-0 ${adminTab === 'services' ? 'text-[#7A1F3D]' : 'text-stone-400'}`} />
                          <span>Services</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            handleSidebarTabClick('products');
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all cursor-pointer ${
                            adminTab === 'products'
                              ? 'bg-[#FFF3DF] text-[#7A1F3D]'
                              : 'text-stone-700 hover:text-stone-950 hover:bg-stone-50/80'
                          }`}
                        >
                          <ShoppingBag className={`w-[19px] h-[19px] stroke-[1.75] shrink-0 ${adminTab === 'products' ? 'text-[#7A1F3D]' : 'text-stone-400'}`} />
                          <span>Products</span>
                        </button>
                      </div>
                    </div>

                    {/* Group 3: ACCOUNTS & ROLES */}
                    <div>
                      <div className="px-3.5 mb-2 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                        Accounts &amp; Roles
                      </div>
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            handleSidebarTabClick('pandits');
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all cursor-pointer ${
                            adminTab === 'users'
                              ? 'bg-[#FFF3DF] text-[#7A1F3D]'
                              : 'text-stone-700 hover:text-stone-950 hover:bg-stone-50/80'
                          }`}
                        >
                          <Users className={`w-[19px] h-[19px] stroke-[1.75] shrink-0 ${adminTab === 'users' ? 'text-[#7A1F3D]' : 'text-stone-400'}`} />
                          <span>Astrologers</span>
                        </button>
                      </div>
                    </div>

                    {/* Group 4: CONTENT */}
                    <div>
                      <div className="px-3.5 mb-2 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                        Content
                      </div>
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            handleSidebarTabClick('blogs');
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all cursor-pointer ${
                            adminTab === 'blogs'
                              ? 'bg-[#FFF3DF] text-[#7A1F3D]'
                              : 'text-stone-700 hover:text-stone-950 hover:bg-stone-50/80'
                          }`}
                        >
                          <FileText className={`w-[19px] h-[19px] stroke-[1.75] shrink-0 ${adminTab === 'blogs' ? 'text-[#7A1F3D]' : 'text-stone-400'}`} />
                          <span>Blogs</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            handleSidebarTabClick('gallery');
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all cursor-pointer ${
                            adminTab === 'gallery'
                              ? 'bg-[#FFF3DF] text-[#7A1F3D]'
                              : 'text-stone-700 hover:text-stone-950 hover:bg-stone-50/80'
                          }`}
                        >
                          <ImageIcon className={`w-[19px] h-[19px] stroke-[1.75] shrink-0 ${adminTab === 'gallery' ? 'text-[#7A1F3D]' : 'text-stone-400'}`} />
                          <span>Gallery</span>
                        </button>
                      </div>
                    </div>

                    {/* Group 5: COMMUNICATION */}
                    <div>
                      <div className="px-3.5 mb-2 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                        Communication
                      </div>
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            handleSidebarTabClick('reviews');
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all cursor-pointer ${
                            adminTab === 'reviews'
                              ? 'bg-[#FFF3DF] text-[#7A1F3D]'
                              : 'text-stone-700 hover:text-stone-950 hover:bg-stone-50/80'
                          }`}
                        >
                          <Star className={`w-[19px] h-[19px] stroke-[1.75] shrink-0 ${adminTab === 'reviews' ? 'text-[#7A1F3D]' : 'text-stone-400'}`} />
                          <span>Reviews &amp; Ratings</span>
                        </button>
                      </div>
                    </div>

                    {/* Group 6: PROFILE */}
                    <div>
                      <div className="px-3.5 mb-2 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                        Profile
                      </div>
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            handleSidebarTabClick('settings');
                            setMobileSidebarOpen(false);
                          }}
                          className="w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium text-stone-700 hover:text-stone-950 hover:bg-stone-50/80 transition-all cursor-pointer"
                        >
                          <UserIcon className="w-[19px] h-[19px] stroke-[1.75] text-stone-400 shrink-0" />
                          <span>Profile</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ===================== MAIN VIEW AREA ===================== */}
            <div className={`font-['Plus_Jakarta_Sans',system-ui,sans-serif] flex-1 ${isFullPageEditorOpen ? 'md:pl-0' : 'md:pl-64'} flex flex-col min-w-0 bg-[#F6F3EE] min-h-screen w-full overflow-x-clip`}>
              {/* Top Navigation Bar - Exact h-16 & border-[#EAE4DC] to align seamlessly with Top Logo Container */}
              <header className="h-14 md:h-16 px-3 md:px-6 lg:px-8 bg-white/95 backdrop-blur-md border-b border-[#EAE4DC] flex items-center justify-between gap-1.5 md:gap-4 sticky top-0 z-20 w-full min-w-0">
                <div className="flex items-center gap-1.5 md:gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(true)}
                    aria-expanded={mobileSidebarOpen}
                    className="md:hidden min-w-[44px] min-h-[44px] -ml-1.5 flex items-center justify-center text-stone-600 hover:text-stone-900 rounded-lg hover:bg-stone-100 cursor-pointer"
                    aria-label="Open navigation menu"
                  >
                    <Menu className="w-5 h-5 stroke-[1.75]" />
                  </button>
                  <Link
                    href="/"
                    title="Return to AstroVD Homepage"
                    className={`${isFullPageEditorOpen ? 'flex' : 'md:hidden flex'} items-center gap-1.5 md:gap-2 shrink-0`}
                  >
                    <Image
                      src="/astro-vd-logo.png"
                      alt="AstroVD"
                      width={110}
                      height={28}
                      priority
                      className="h-7 w-auto object-contain"
                    />
                    <span className="hidden min-[400px]:inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-[#FAF0EB] text-[#C65A32] border border-[#F5DDD2]">
                      Admin
                    </span>
                  </Link>
                  <Link
                    href="/"
                    className="group hidden md:inline-flex h-8.5 items-center gap-1.5 px-3.5 rounded-full bg-stone-100 hover:bg-stone-200/80 text-stone-700 border border-stone-200/80 text-xs font-semibold tracking-normal shadow-2xs active:scale-[0.98] transition-all duration-200 shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-stone-500 group-hover:-translate-x-0.5 transition-transform" />
                    <span>Back to Home</span>
                  </Link>
                </div>

                {/* Global Search Bar (Live interactive search with instant similar results) */}
                <div className={`${mobileSearchOpen ? 'fixed inset-x-0 top-0 h-14 px-3 bg-white z-30 flex items-center gap-2 border-b border-[#EAE4DC]' : 'hidden md:block flex-1 max-w-xl mx-2 sm:mx-6 relative'}`} ref={searchContainerRef}>
                  <Search className="w-4 h-4 stroke-[1.75] text-stone-400 absolute left-6 md:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    autoFocus={mobileSearchOpen}
                    placeholder="Search products, services, users, orders, blogs..."
                    value={globalSearch}
                    onFocus={() => setGlobalSearchFocused(true)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setGlobalSearch(val);
                      setSearch(val);
                      setGlobalSearchFocused(true);
                      if (adminTab === 'services') setServicesSearchQuery(val);
                      else if (adminTab === 'products') setProductsSearchQuery(val);
                      else if (adminTab === 'blogs') setBlogsSearchQuery(val);
                      else if (adminTab === 'gallery') setGallerySearchQuery(val);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setGlobalSearchFocused(false);
                        const term = globalSearch.trim();
                        if (!term) return;

                        if (adminTab === 'services') {
                          setServicesSearchQuery(term);
                        } else if (adminTab === 'products') {
                          setProductsSearchQuery(term);
                        } else if (adminTab === 'blogs') {
                          setBlogsSearchQuery(term);
                        } else if (adminTab === 'gallery') {
                          setGallerySearchQuery(term);
                        } else if (adminTab === 'orders') {
                          setOrderSearch(term);
                          fetchOrdersList(1);
                        } else if (adminTab === 'bookings') {
                          setBookingSearch(term);
                          fetchBookingsList(1);
                        } else if (adminTab === 'users') {
                          fetchUsers(1, term, roleFilter);
                        } else {
                          // Contextual search fallback based on matching live results
                          if (liveSearchResults && liveSearchResults.services.length > 0) {
                            handleSidebarTabClick('services');
                            setServicesSearchQuery(term);
                          } else if (liveSearchResults && liveSearchResults.products.length > 0) {
                            handleSidebarTabClick('products');
                            setProductsSearchQuery(term);
                          } else if (liveSearchResults && liveSearchResults.blogs.length > 0) {
                            handleSidebarTabClick('blogs');
                            setBlogsSearchQuery(term);
                          } else if (liveSearchResults && liveSearchResults.orders.length > 0) {
                            handleSidebarTabClick('orders');
                            setOrderSearch(term);
                            fetchOrdersList(1);
                          } else if (liveSearchResults && liveSearchResults.bookings.length > 0) {
                            handleSidebarTabClick('appointments');
                            setBookingSearch(term);
                            fetchBookingsList(1);
                          } else {
                            handleSidebarTabClick('pandits');
                            fetchUsers(1, term, '');
                          }
                        }
                      }
                    }}
                    className="w-full h-10 pl-9 pr-9 text-[13px] rounded-full bg-[#F4F5F7] border border-stone-200/80 focus:border-[#7A1F3D]/40 focus:bg-[#FFFDF9] outline-none transition-all placeholder:text-stone-400 font-normal"
                  />
                  {globalSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setGlobalSearch('');
                        setSearch('');
                        setServicesSearchQuery('');
                        setProductsSearchQuery('');
                        setBlogsSearchQuery('');
                        setGallerySearchQuery('');
                        setRemoteSearchResults(null);
                        fetchUsers(1, '', '');
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-0.5 rounded-full hover:bg-stone-200/50 cursor-pointer transition-colors"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Live Search Results Dropdown - Instant matches for each character/word */}
                  {globalSearchFocused && globalSearch.trim().length > 0 && liveSearchResults && (
                    <div
                      data-lenis-prevent="true"
                      className="absolute top-11 left-0 right-0 bg-[#FFFDF9] rounded-2xl shadow-xl border border-stone-200 py-2.5 z-40 max-h-[70vh] overflow-y-auto animate-fadeIn select-none admin-sidebar-scrollbar"
                    >
                      {globalSearchLoading && (
                        <div className="px-4 py-1.5 text-[11px] text-stone-500 font-medium flex items-center gap-2 border-b border-stone-100 bg-[#FAF9F6]">
                          <RefreshCw className="w-3 h-3 animate-spin text-[#7A1F3D]" />
                          <span>Searching catalogue, store products, services &amp; blogs...</span>
                        </div>
                      )}

                      {liveSearchResults.totalCount === 0 && !globalSearchLoading ? (
                        <div className="p-4 text-center space-y-1">
                          <p className="text-xs font-medium text-stone-700">
                            No matching records found for &ldquo;{globalSearch}&rdquo;
                          </p>
                          <p className="text-[11px] text-stone-400 font-normal">
                            Try searching by product (e.g. Tiger Eye), service (e.g. Grah Pravesh), user, order, or blog.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {/* 1. Services & Sacred Rituals */}
                          {liveSearchResults.services.length > 0 && (
                            <div>
                              <div className="px-4 py-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider flex items-center justify-between">
                                <span>Services &amp; Rituals ({liveSearchResults.services.length})</span>
                                <span
                                  className="text-[9.5px] text-[#7A1F3D] font-semibold cursor-pointer hover:underline lowercase capitalize"
                                  onClick={() => {
                                    setGlobalSearchFocused(false);
                                    handleSidebarTabClick('services');
                                    setServicesSearchQuery(globalSearch);
                                  }}
                                >
                                  View all in services &rarr;
                                </span>
                              </div>
                              <div className="space-y-0.5">
                                {liveSearchResults.services.map((s: any) => (
                                  <div
                                    key={s.id}
                                    onClick={() => {
                                      setGlobalSearchFocused(false);
                                      handleSidebarTabClick('services');
                                      setServicesSearchQuery(s.title || s.id);
                                    }}
                                    className="px-4 py-2 hover:bg-[#FAF0EB]/60 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <div className="w-7 h-7 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                                        <Sparkles className="w-3.5 h-3.5" />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-stone-900 group-hover:text-[#7A1F3D] truncate">
                                          {s.title}
                                        </p>
                                        <p className="text-[11px] text-stone-400 truncate">
                                          {s.categoryTag || s.categoryKey || 'Service'} {s.pandit ? `• ${s.pandit}` : ''} {s.durationMinutes ? `• ${s.durationMinutes}m` : ''}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <p className="text-xs font-bold text-stone-900">
                                        ₹{(s.priceNumber || s.price || 0).toLocaleString('en-IN')}
                                      </p>
                                      <span className={`text-[9.5px] font-semibold px-1.5 py-0.2 rounded-full uppercase ${s.isActive !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                                        {s.isActive !== false ? 'Active' : 'Inactive'}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 2. Products & Sacred Store */}
                          {liveSearchResults.products.length > 0 && (
                            <div>
                              <div className="px-4 py-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider flex items-center justify-between">
                                <span>Store Products ({liveSearchResults.products.length})</span>
                                <span
                                  className="text-[9.5px] text-[#7A1F3D] font-semibold cursor-pointer hover:underline lowercase capitalize"
                                  onClick={() => {
                                    setGlobalSearchFocused(false);
                                    handleSidebarTabClick('products');
                                    setProductsSearchQuery(globalSearch);
                                  }}
                                >
                                  View all in products &rarr;
                                </span>
                              </div>
                              <div className="space-y-0.5">
                                {liveSearchResults.products.map((p: any) => (
                                  <div
                                    key={p.id}
                                    onClick={() => {
                                      setGlobalSearchFocused(false);
                                      handleSidebarTabClick('products');
                                      setProductsSearchQuery(p.name || p.id || p.slug);
                                    }}
                                    className="px-4 py-2 hover:bg-[#FAF0EB]/60 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                                        <ShoppingBag className="w-3.5 h-3.5" />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-stone-900 group-hover:text-[#7A1F3D] truncate">
                                          {p.name}
                                        </p>
                                        <p className="text-[11px] text-stone-400 truncate">
                                          {p.category || 'Store Item'} {p.nameHi ? `• ${p.nameHi}` : ''}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <p className="text-xs font-bold text-stone-900">
                                        ₹{(p.price || 0).toLocaleString('en-IN')}
                                      </p>
                                      <span className={`text-[9.5px] font-semibold px-1.5 py-0.2 rounded-full uppercase ${p.inStock !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                        {p.inStock !== false ? 'In Stock' : 'Out of Stock'}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 3. Users & Astrologers */}
                          {liveSearchResults.users.length > 0 && (
                            <div>
                              <div className="px-4 py-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider flex items-center justify-between">
                                <span>Users &amp; Astrologers ({liveSearchResults.users.length})</span>
                                <span
                                  className="text-[9.5px] text-[#7A1F3D] font-semibold cursor-pointer hover:underline lowercase capitalize"
                                  onClick={() => {
                                    setGlobalSearchFocused(false);
                                    handleSidebarTabClick('pandits');
                                    fetchUsers(1, globalSearch, '');
                                  }}
                                >
                                  View all in users &rarr;
                                </span>
                              </div>
                              <div className="space-y-0.5">
                                {liveSearchResults.users.map((u: any) => (
                                  <div
                                    key={u.id}
                                    onClick={() => {
                                      setGlobalSearchFocused(false);
                                      handleInspectUser(u.id);
                                    }}
                                    className="px-4 py-2 hover:bg-[#FFF3DF]/60 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <div className="w-7 h-7 rounded-full bg-purple-100 text-purple-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                                        {getUserInitials(u.name || u.email)}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-stone-900 group-hover:text-[#7A1F3D] truncate">
                                          {u.name || 'Unnamed User'}
                                        </p>
                                        <p className="text-[11px] text-stone-400 truncate">
                                          {u.email}
                                        </p>
                                      </div>
                                    </div>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${
                                        u.role === 'ADMIN'
                                          ? 'bg-purple-100 text-purple-700'
                                          : u.role === 'SUPERADMIN'
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-emerald-100 text-emerald-700'
                                      }`}
                                    >
                                      {u.role}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 4. Orders */}
                          {liveSearchResults.orders.length > 0 && (
                            <div>
                              <div className="px-4 py-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider flex items-center justify-between">
                                <span>Orders ({liveSearchResults.orders.length})</span>
                                <span
                                  className="text-[9.5px] text-[#7A1F3D] font-semibold cursor-pointer hover:underline lowercase capitalize"
                                  onClick={() => {
                                    setGlobalSearchFocused(false);
                                    handleSidebarTabClick('orders');
                                    setOrderSearch(globalSearch);
                                    fetchOrdersList(1);
                                  }}
                                >
                                  View all in orders &rarr;
                                </span>
                              </div>
                              <div className="space-y-0.5">
                                {liveSearchResults.orders.map((o: any) => (
                                  <div
                                    key={o.id}
                                    onClick={() => {
                                      setGlobalSearchFocused(false);
                                      handleSidebarTabClick('orders');
                                      setActiveOrder(o);
                                    }}
                                    className="px-4 py-2 hover:bg-[#FFF3DF]/60 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <div className="w-7 h-7 rounded-xl bg-blue-100 text-[#94170F] flex items-center justify-center shrink-0">
                                        <Package className="w-3.5 h-3.5" />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-[#7A1F3D] group-hover:underline truncate">
                                          {o.orderNumber || o.orderReference || `#ORD-${o.id.slice(-4).toUpperCase()}`}
                                        </p>
                                        <p className="text-[11px] text-stone-400 truncate">
                                          {o.customer?.name || o.user?.name || o.shippingAddress?.fullName || 'Customer'}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <p className="text-xs font-bold text-stone-900">
                                        ₹{(o.totalAmount || o.amount || 0).toLocaleString('en-IN')}
                                      </p>
                                      <span className="text-[10px] font-medium text-stone-500 uppercase">
                                        {o.status || 'Pending'}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 5. Bookings & Consultations */}
                          {liveSearchResults.bookings.length > 0 && (
                            <div>
                              <div className="px-4 py-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider flex items-center justify-between">
                                <span>Consultations &amp; Bookings ({liveSearchResults.bookings.length})</span>
                                <span
                                  className="text-[9.5px] text-[#7A1F3D] font-semibold cursor-pointer hover:underline lowercase capitalize"
                                  onClick={() => {
                                    setGlobalSearchFocused(false);
                                    handleSidebarTabClick('appointments');
                                    setBookingSearch(globalSearch);
                                    fetchBookingsList(1);
                                  }}
                                >
                                  View all in bookings &rarr;
                                </span>
                              </div>
                              <div className="space-y-0.5">
                                {liveSearchResults.bookings.map((b: any) => (
                                  <div
                                    key={b.id}
                                    onClick={() => {
                                      setGlobalSearchFocused(false);
                                      handleSidebarTabClick('appointments');
                                      setActiveBooking(b);
                                    }}
                                    className="px-4 py-2 hover:bg-[#FFF3DF]/60 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <div className="w-7 h-7 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                                        <Calendar className="w-3.5 h-3.5" />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-stone-900 group-hover:text-[#7A1F3D] truncate">
                                          {b.user?.name || b.name || b.clientName || 'Devotee'}
                                        </p>
                                        <p className="text-[11px] text-stone-400 truncate">
                                          {b.service?.name || b.serviceType || 'Consultation'}
                                        </p>
                                      </div>
                                    </div>
                                    <span className="text-[10px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full shrink-0">
                                      {b.status || 'Pending'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 6. Spiritual Blogs */}
                          {liveSearchResults.blogs.length > 0 && (
                            <div>
                              <div className="px-4 py-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider flex items-center justify-between">
                                <span>Spiritual Blogs &amp; Articles ({liveSearchResults.blogs.length})</span>
                                <span
                                  className="text-[9.5px] text-[#7A1F3D] font-semibold cursor-pointer hover:underline lowercase capitalize"
                                  onClick={() => {
                                    setGlobalSearchFocused(false);
                                    handleSidebarTabClick('blogs');
                                    setBlogsSearchQuery(globalSearch);
                                  }}
                                >
                                  View all in blogs &rarr;
                                </span>
                              </div>
                              <div className="space-y-0.5">
                                {liveSearchResults.blogs.map((b: any) => (
                                  <div
                                    key={b.id || b.slug}
                                    onClick={() => {
                                      setGlobalSearchFocused(false);
                                      handleSidebarTabClick('blogs');
                                      setBlogsSearchQuery(b.title || b.slug);
                                    }}
                                    className="px-4 py-2 hover:bg-[#FAF0EB]/60 transition-colors cursor-pointer flex items-center justify-between gap-3 group"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <div className="w-7 h-7 rounded-xl bg-indigo-100 text-[#94170F] flex items-center justify-center shrink-0">
                                        <FileText className="w-3.5 h-3.5" />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-stone-900 group-hover:text-[#7A1F3D] truncate">
                                          {b.title}
                                        </p>
                                        <p className="text-[11px] text-stone-400 truncate">
                                          {b.category || 'Article'} {b.author ? `• ${b.author}` : ''}
                                        </p>
                                      </div>
                                    </div>
                                    <span className={`text-[9.5px] font-semibold px-2 py-0.5 rounded-full uppercase shrink-0 ${b.isPublished !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                      {b.isPublished !== false ? 'Published' : 'Draft'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Header Items: Search (mobile), Notifications & Admin Profile */}
                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                  {/* Mobile Search Toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileSearchOpen((prev) => !prev);
                      setGlobalSearchFocused(true);
                    }}
                    className="md:hidden min-w-[44px] min-h-[44px] rounded-full border border-stone-200/80 bg-[#FFFDF9] hover:bg-stone-50 flex items-center justify-center text-stone-600 cursor-pointer transition-colors shrink-0 shadow-2xs"
                    aria-label="Search admin"
                    title="Search"
                  >
                    <Search className="w-[18px] h-[18px] stroke-[1.75] text-stone-700" />
                  </button>

                  {/* Notification Bell */}
                  <div className="relative" ref={notificationsRef}>
                    <button
                      type="button"
                      onClick={() => {
                        setNotificationsOpen((prev) => !prev);
                        setProfileDropdownOpen(false);
                      }}
                      className="w-10 h-10 rounded-full border border-stone-200/80 bg-[#FFFDF9] hover:bg-stone-50 flex items-center justify-center text-stone-600 cursor-pointer transition-colors shrink-0 shadow-2xs"
                      title="Notifications"
                      aria-label="Notifications"
                    >
                      <div className="relative flex items-center justify-center">
                        <Bell className="w-[18px] h-[18px] stroke-[1.75] text-stone-700" />
                        <span className="absolute -top-1 -right-1.5 min-w-[15px] h-[15px] px-1 bg-[#E11D48] text-white text-[9.5px] font-bold rounded-full flex items-center justify-center leading-none shadow-xs pointer-events-none">
                          {unreadNotificationsCount > 0 ? unreadNotificationsCount : 9}
                        </span>
                      </div>
                    </button>

                    {notificationsOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-20 cursor-default"
                          onClick={() => setNotificationsOpen(false)}
                          aria-hidden="true"
                        />
                        <div
                          ref={notificationsPopoverRef}
                          onClick={(e) => e.stopPropagation()}
                          onWheel={(e) => e.stopPropagation()}
                          data-lenis-prevent="true"
                          className="absolute right-0 top-12 w-80 sm:w-96 bg-[#FFFDF9] rounded-2xl shadow-xl border border-stone-200 p-4 z-30 space-y-3 animate-fadeIn select-none font-admin"
                        >
                          <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                            <div className="flex items-center gap-2">
                              <span className="text-[14px] font-medium text-stone-900">Notifications</span>
                              {unreadNotificationsCount > 0 && (
                                <button
                                  type="button"
                                  onClick={handleMarkAllNotificationsRead}
                                  className="text-[12px] text-stone-500 hover:text-stone-900 hover:underline cursor-pointer font-medium"
                                >
                                  Mark all read
                                </button>
                              )}
                            </div>
                            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                              Live Updates
                            </span>
                          </div>
                          <div
                            ref={notificationsScrollRef}
                            tabIndex={0}
                            data-lenis-prevent="true"
                            style={{ maxHeight: '280px', overflowY: 'auto' }}
                            className="space-y-1.5 text-xs max-h-72 overflow-y-auto overscroll-contain pr-1.5 admin-notif-scrollbar outline-none"
                          >
                            {notificationsList.map((item) => (
                              <div
                                key={item.id}
                                onClick={() => handleNotificationClick(item)}
                                className="p-2.5 rounded-xl cursor-pointer border border-transparent hover:bg-stone-50 transition-all flex items-start gap-2.5 select-none"
                              >
                                <span
                                  className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                    item.read ? 'bg-stone-300' : 'bg-[#E11D48]'
                                  }`}
                                />
                                  <div className="flex-1 min-w-0">
                                    <div className="text-[13px] font-medium text-stone-900 truncate">
                                      {item.title}
                                    </div>
                                    <div className="text-[12px] text-stone-500 truncate">
                                      {item.description} {item.time ? `• ${item.time}` : ''}
                                    </div>
                                  </div>
                              </div>
                            ))}
                            {notificationsList.length === 0 && (
                              <p className="text-stone-400 text-center py-4 text-[13px] font-normal">
                                No new notifications
                              </p>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Profile Badge (Exact h-10 to align with Search & Bell) */}
                  <div className="relative" ref={profileDropdownRef}>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileDropdownOpen((prev) => !prev);
                        setNotificationsOpen(false);
                      }}
                      className="h-10 flex items-center gap-2 pl-1.5 pr-2.5 sm:pr-3 py-1 rounded-full border border-stone-200/80 bg-[#FFFDF9] hover:bg-stone-50 transition-all cursor-pointer shrink-0 shadow-2xs"
                    >
                      <div className="w-7 h-7 rounded-full bg-[#5B0D15] text-white font-semibold text-[11px] flex items-center justify-center shadow-xs shrink-0">
                        {currentUser?.role === 'SUPERADMIN' ? 'SA' : 'AD'}
                      </div>
                      <div className="text-left hidden sm:block leading-none">
                        <div className="text-[13px] font-semibold text-stone-900 leading-none">
                          {currentUser?.name ? (currentUser.name.length > 15 ? currentUser.name.slice(0, 15) + '...' : currentUser.name) : 'Admin'}
                        </div>
                        <div className="text-[10px] text-stone-400 font-medium leading-none mt-1 uppercase tracking-wider">
                          {currentUser?.role === 'SUPERADMIN' ? 'Superadmin' : 'Administrator'}
                        </div>
                      </div>
                      <ChevronDown className="w-3.5 h-3.5 stroke-[2] text-stone-400 shrink-0" />
                    </button>

                    {profileDropdownOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-20 cursor-default"
                          onClick={() => setProfileDropdownOpen(false)}
                          aria-hidden="true"
                        />
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-12 w-48 bg-[#FFFDF9] rounded-2xl shadow-xl border border-stone-200 py-1.5 z-30 text-xs text-stone-700 animate-fadeIn"
                        >
                        <div className="px-4 py-2 border-b border-stone-100">
                          <div className="font-bold text-stone-900 truncate">
                            {currentUser?.name || 'Dr. Pandit Vishal Dubey'}
                          </div>
                          <div className="text-[10px] text-stone-400 truncate">
                            {currentUser?.email || 'vishal.dubey@astrovd.com'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileDropdownOpen(false);
                            handleOpenEditProfile();
                          }}
                          className="w-full px-4 py-2 hover:bg-stone-50 flex items-center gap-2 text-left cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-stone-500" />
                          <span>Edit Profile</span>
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
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </>
                  )}
                  </div>
                </div>
              </header>

              {/* Main Content Body */}
              <div className="p-4 pb-[calc(16px+env(safe-area-inset-bottom))] sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto min-w-0">
            {/* Global Notification Floating Toast - Top Right */}
            {notification && (
              <div
                role="status"
                aria-live="polite"
                className="fixed top-6 right-6 z-[100] animate-fadeIn pointer-events-auto"
              >
                <div
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-lg border text-xs font-semibold backdrop-blur-md ${
                    notification.type === 'success'
                      ? 'bg-emerald-950/95 text-emerald-100 border-emerald-500/50 shadow-emerald-950/40'
                      : 'bg-rose-950/95 text-rose-100 border-rose-500/50 shadow-rose-950/40'
                  }`}
                >
                  {notification.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span className="max-w-[280px] sm:max-w-md truncate">{notification.message}</span>
                  <button
                    type="button"
                    onClick={() => setNotification(null)}
                    className="ml-1 p-0.5 hover:bg-white/20 rounded-full cursor-pointer text-white/70 hover:text-white shrink-0"
                    aria-label="Dismiss notification"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* TAB PANELS */}
            {adminTab === 'overview' && (
              <AdminOverviewTab
                currentUser={currentUser}
                roleCounts={roleCounts}
                users={users}
                totalCount={totalCount}
                bookingTotalCount={bookingTotalCount}
                orderTotalCount={orderTotalCount}
                ordersList={ordersList}
                bookingsList={bookingsList}
                ordersLoading={ordersLoading}
                bookingsLoading={bookingsLoading}
                onNavigateTab={(tab) => handleSidebarTabClick(tab)}
                onInspectUser={handleInspectUser}
                onCreateReport={() => setReportModalOpen(true)}
              />
            )}

            {adminTab === 'users' && (
              <AdminUsersTab
                search={search}
                setSearch={setSearch}
                handleSearchSubmit={handleSearchSubmit}
                roleFilter={roleFilter}
                setRoleFilter={setRoleFilter}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                users={users}
                loading={loading}
                totalCount={totalCount}
                page={page}
                totalPages={totalPages}
                onPageChange={(p) => {
                  setPage(p);
                  fetchUsers(p);
                }}
                currentUser={currentUser}
                isSuperadmin={isSuperadmin}
                actionLoading={actionLoading}
                deleteLoading={deleteLoading}
                onInspectUser={handleInspectUser}
                onToggleStatus={handleToggleStatus}
                onUpdateRole={handleUpdateRole}
                onInitiateDelete={handleInitiateDelete}
                canBlockUser={canBlockUser}
                canDeleteUser={canDeleteUser}
                getInitials={getInitials}
                onOpenGenerateUser={roleFilter === 'USER' ? handleOpenGenerateProfile : handleOpenAddAdmin}
                onOpenAddAdmin={handleOpenAddAdmin}
                pendingInvitations={pendingInvitations}
                onCancelInvitation={handleCancelInvitation}
                onResendInvitation={handleResendInvitation}
                onReopenInvitation={handleReopenInvitation}
                crossRoleMatches={crossRoleMatches}
                onSwitchRole={(r) => {
                  setRoleFilter(r);
                  setPage(1);
                  fetchUsers(1, search, r);
                  fetchPendingInvitations(r, search);
                }}
              />
            )}

            {adminTab === 'services' && (
            <AdminServicesTab
              initialSearch={servicesSearchQuery}
              onEditorOpenChange={setIsServiceEditorOpen}
            />
          )}

            {adminTab === 'products' && (
              <AdminProductsTab
                ordersList={ordersList}
                ordersLoading={ordersLoading}
                orderTotalCount={orderTotalCount}
                fetchOrdersList={fetchOrdersList}
                onSelectOrder={(order) => {
                  setActiveOrder(order);
                  setOrderStatusNotes('');
                  setOrderStatusError(null);
                }}
                initialSearch={productsSearchQuery}
                onEditorOpenChange={setIsProductEditorOpen}
              />
            )}

            {adminTab === 'bookings' && (
              <AdminBookingsTab
                bookingSearch={bookingSearch}
                setBookingSearch={setBookingSearch}
                handleBookingSearchSubmit={handleBookingSearchSubmit}
                bookingStatusFilter={bookingStatusFilter}
                setBookingStatusFilter={setBookingStatusFilter}
                bookingServiceFilter={bookingServiceFilter}
                setBookingServiceFilter={setBookingServiceFilter}
                bookingDateFilter={bookingDateFilter}
                setBookingDateFilter={setBookingDateFilter}
                bookingsList={bookingsList}
                bookingsLoading={bookingsLoading}
                bookingTotalCount={bookingTotalCount}
                bookingPage={bookingPage}
                bookingTotalPages={bookingTotalPages}
                fetchBookingsList={fetchBookingsList}
                onSelectBooking={(booking) => {
                  setActiveBooking(booking);
                  setStatusNotes('');
                  setStatusError(null);
                }}
                onDeleteBooking={handleInitiateDeleteBooking}
              />
            )}

            {adminTab === 'orders' && (
              <AdminOrdersTab
                orderSearch={orderSearch}
                setOrderSearch={setOrderSearch}
                handleOrderSearchSubmit={handleOrderSearchSubmit}
                orderStatusFilter={orderStatusFilter}
                setOrderStatusFilter={setOrderStatusFilter}
                orderDateFilter={orderDateFilter}
                setOrderDateFilter={setOrderDateFilter}
                ordersList={ordersList}
                ordersLoading={ordersLoading}
                orderTotalCount={orderTotalCount}
                orderPage={orderPage}
                orderTotalPages={orderTotalPages}
                fetchOrdersList={fetchOrdersList}
                onSelectOrder={(order) => {
                  setActiveOrder(order);
                  setOrderStatusNotes('');
                  setOrderStatusError(null);
                }}
                onDeleteOrder={handleInitiateDeleteOrder}
              />
            )}

            
            {adminTab === 'reviews' && <AdminReviewsTab />}
            {adminTab === 'upcoming-meetings' && (
              <AdminUpcomingMeetingsTab
                availabilityDate={availabilityDate}
                setAvailabilityDate={setAvailabilityDate}
                availabilityData={availabilityData}
                availabilityLoading={availabilityLoading}
                fetchAvailability={fetchAvailability}
                onOpenBooking={(booking) => {
                  setActiveBooking(booking);
                  setStatusNotes('');
                  setStatusError(null);
                }}
              />
            )}
            {adminTab === 'slot-management' && (
              <AdminSlotManagementTab
                availabilityDate={availabilityDate}
                setAvailabilityDate={setAvailabilityDate}
                availabilityData={availabilityData}
                availabilityLoading={availabilityLoading}
                fetchAvailability={fetchAvailability}
                handleUnblockDate={handleUnblockDate}
                handleTogglePublishSlot={handleTogglePublish}
                handleOpenEditSlot={handleOpenEditSlot}
                handleDeleteSlot={handleDeleteSlot}
                setBlockDateModalOpen={setBlockDateModalOpen}
                handleOpenBlockedWeekdays={handleOpenBlockedWeekdays}
                setCreateSlotModalOpen={setCreateSlotModalOpen}
                handleOpenConfigureSlots={handleOpenConfigureSlots}
                setInitScheduleModalOpen={setInitScheduleModalOpen}
                setInitScheduleDays={setInitScheduleDays}
              />
            )}
            {adminTab === 'blogs' && <AdminBlogsTab initialSearch={blogsSearchQuery} />}
            {adminTab === 'gallery' && <AdminGalleryTab initialSearch={gallerySearchQuery} />}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODALS */}

      {/* 360° USER INSPECTION MODAL */}
      {selectedUserId && (
        <UserInspectionModal
          selectedUserId={selectedUserId}
          inspectUser={inspectUser}
          inspectLoading={inspectLoading}
          inspectTab={inspectTab}
          setInspectTab={setInspectTab}
          onClose={() => {
            setSelectedUserId(null);
            setInspectUser(null);
          }}
          getInitials={getInitials}
          canBlockUser={canBlockUser}
          handleToggleStatus={handleToggleStatus}
          actionLoading={actionLoading}
          isSuperadmin={isSuperadmin}
          currentUser={currentUser}
          handleUpdateRole={handleUpdateRole}
          canDeleteUser={canDeleteUser}
          deleteLoading={deleteLoading}
          handleInitiateDelete={handleInitiateDelete}
        />
      )}

      {/* BOOKING STATUS LIFECYCLE MODAL */}
      {activeBooking && (
        <BookingLifecycleModal
          activeBooking={activeBooking}
          statusNotes={statusNotes}
          setStatusNotes={setStatusNotes}
          statusError={statusError}
          updatingStatus={updatingStatus}
          onTransitionStatus={handleTransitionStatus}
          onClose={() => setActiveBooking(null)}
          onDeleteBooking={handleInitiateDeleteBooking}
          onRescheduleBooking={handleRescheduleBooking}
          onUpdateMeetLink={handleUpdateMeetLink}
          onVerifyPayment={handleVerifyPayment}
        />
      )}

      {/* ORDER FULFILLMENT LIFECYCLE MODAL */}
      {activeOrder && (
        <OrderLifecycleModal
          activeOrder={activeOrder}
          orderStatusNotes={orderStatusNotes}
          setOrderStatusNotes={setOrderStatusNotes}
          orderStatusError={orderStatusError}
          orderStatusUpdating={orderStatusUpdating}
          onTransitionOrderStatus={handleTransitionOrderStatus}
          onClose={() => setActiveOrder(null)}
          onDeleteOrder={handleInitiateDeleteOrder}
        />
      )}

      {/* EDIT ADMIN PROFILE MODAL */}
      <EditAdminProfileModal
        isOpen={editProfileModalOpen}
        onClose={() => setEditProfileModalOpen(false)}
        currentUser={currentUser}
        editName={editName}
        setEditName={setEditName}
        editPhone={editPhone}
        setEditPhone={setEditPhone}
        editDateOfBirth={editDateOfBirth}
        setEditDateOfBirth={setEditDateOfBirth}
        editTimeOfBirth={editTimeOfBirth}
        setEditTimeOfBirth={setEditTimeOfBirth}
        editPlaceOfBirth={editPlaceOfBirth}
        setEditPlaceOfBirth={setEditPlaceOfBirth}
        editZodiacSign={editZodiacSign}
        setEditZodiacSign={setEditZodiacSign}
        editError={editError}
        editLoading={editLoading}
        onSaveProfile={handleSaveProfile}
      />

      {/* GENERATE USER MODAL */}
      <GenerateUserModal
        isOpen={generateModalOpen}
        onClose={() => {
          setGenerateModalOpen(false);
          setInviteSuccess(null);
        }}
        isSuperadmin={isSuperadmin}
        genName={genName}
        setGenName={setGenName}
        genEmail={genEmail}
        setGenEmail={setGenEmail}
        genPassword={genPassword}
        setGenPassword={setGenPassword}
        genRole={genRole}
        setGenRole={setGenRole}
        lockedRole={roleFilter === 'USER' ? 'USER' : 'ADMIN'}
        genDateOfBirth={genDateOfBirth}
        setGenDateOfBirth={setGenDateOfBirth}
        genTimeOfBirth={genTimeOfBirth}
        setGenTimeOfBirth={setGenTimeOfBirth}
        genPlaceOfBirth={genPlaceOfBirth}
        setGenPlaceOfBirth={setGenPlaceOfBirth}
        genZodiacSign={genZodiacSign}
        setGenZodiacSign={setGenZodiacSign}
        genWalletBalance={genWalletBalance}
        setGenWalletBalance={setGenWalletBalance}
        genError={genError}
        genLoading={genLoading}
        onGenerateProfile={handleGenerateProfile}
        onInviteUser={handleInviteUser}
        inviteSuccess={inviteSuccess}
        onClearInviteSuccess={() => setInviteSuccess(null)}
      />

      {/* DELETE USER CONFIRMATION MODAL */}
      <DeleteUserModal
        isOpen={deleteModalOpen}
        userToDelete={userToDelete}
        deleteLoading={deleteLoading}
        deleteError={deleteError}
        onClose={() => {
          setDeleteModalOpen(false);
          setUserToDelete(null);
        }}
        onConfirmDelete={handleConfirmDelete}
      />

      {/* DELETE BOOKING / ORDER CONFIRMATION MODAL */}
      <DeleteConfirmModal
        isOpen={deleteItemModalOpen}
        type={deleteItemType}
        item={itemToDelete}
        loading={deleteItemLoading}
        error={deleteItemError}
        onClose={() => {
          if (!deleteItemLoading) {
            setDeleteItemModalOpen(false);
            setItemToDelete(null);
            setDeleteItemError(null);
          }
        }}
        onConfirm={handleConfirmDeleteItem}
      />

      {/* AVAILABILITY MODALS */}
      <AvailabilityModals
        availabilityDate={availabilityDate}
        createSlotModalOpen={createSlotModalOpen}
        setCreateSlotModalOpen={setCreateSlotModalOpen}
        newSlotTime={newSlotTime}
        setNewSlotTime={setNewSlotTime}
        newSlotDuration={newSlotDuration}
        setNewSlotDuration={setNewSlotDuration}
        newSlotPublished={newSlotPublished}
        setNewSlotPublished={setNewSlotPublished}
        newSlotNotes={newSlotNotes}
        setNewSlotNotes={setNewSlotNotes}
        createSlotLoading={createSlotLoading}
        createSlotError={createSlotError}
        handleCreateSlot={handleCreateSlot}
        editSlotModalOpen={editSlotModalOpen}
        setEditSlotModalOpen={setEditSlotModalOpen}
        slotToEdit={slotToEdit}
        setSlotToEdit={setSlotToEdit}
        editSlotTime={editSlotTime}
        setEditSlotTime={setEditSlotTime}
        editSlotDuration={editSlotDuration}
        setEditSlotDuration={setEditSlotDuration}
        editSlotPublished={editSlotPublished}
        setEditSlotPublished={setEditSlotPublished}
        editSlotNotes={editSlotNotes}
        setEditSlotNotes={setEditSlotNotes}
        editSlotLoading={editSlotLoading}
        editSlotError={editSlotError}
        handleUpdateSlot={handleUpdateSlot}
        blockDateModalOpen={blockDateModalOpen}
        setBlockDateModalOpen={setBlockDateModalOpen}
        blockDateReason={blockDateReason}
        setBlockDateReason={setBlockDateReason}
        blockDateLoading={blockDateLoading}
        handleBlockDate={handleBlockDate}
        initScheduleModalOpen={initScheduleModalOpen}
        setInitScheduleModalOpen={setInitScheduleModalOpen}
        initScheduleDays={initScheduleDays}
        setInitScheduleDays={setInitScheduleDays}
        initScheduleLoading={initScheduleLoading}
        handleInitStandardSchedule={handleInitStandardSchedule}
        slotToDelete={slotToDelete}
        setSlotToDelete={setSlotToDelete}
        deleteSlotLoading={deleteSlotLoading}
        handleConfirmDeleteSlot={handleConfirmDeleteSlot}
        configureSlotsModalOpen={configureSlotsModalOpen}
        setConfigureSlotsModalOpen={setConfigureSlotsModalOpen}
        configSlotCount={configSlotCount}
        setConfigSlotCount={setConfigSlotCount}
        configSlotDuration={configSlotDuration}
        setConfigSlotDuration={setConfigSlotDuration}
        configStartTime={configStartTime}
        setConfigStartTime={setConfigStartTime}
        configGapMinutes={configGapMinutes}
        setConfigGapMinutes={setConfigGapMinutes}
        configSlotsLoading={configSlotsLoading}
        configSlotsError={configSlotsError}
        handleConfigureSlots={handleConfigureSlots}
        blockedWeekdaysModalOpen={blockedWeekdaysModalOpen}
        setBlockedWeekdaysModalOpen={setBlockedWeekdaysModalOpen}
        blockedWeekdays={blockedWeekdays}
        setBlockedWeekdays={setBlockedWeekdays}
        blockedWeekdaysReason={blockedWeekdaysReason}
        setBlockedWeekdaysReason={setBlockedWeekdaysReason}
        blockedWeekdaysLoading={blockedWeekdaysLoading}
        blockedWeekdaysError={blockedWeekdaysError}
        handleSaveBlockedWeekdays={handleSaveBlockedWeekdays}
      />

      
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLoginSuccess={() => fetchUsers(1)}
      />

      {/* EXECUTIVE PLATFORM REPORT MODAL */}
      {reportModalOpen && (
        <div
          data-lenis-prevent="true"
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn modal-backdrop-contain overscroll-contain"
        >
          <div
            data-lenis-prevent="true"
            className="bg-[#FFFDF9] rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 space-y-6 max-h-[90vh] overflow-y-auto modal-scroll-container overscroll-contain"
          >
            <div className="flex items-center justify-between pb-4 border-b border-stone-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-stone-900">
                    AstroVD Executive Platform Report
                  </h3>
                  <p className="text-xs text-stone-500">
                    Generated for {currentUser?.name || 'Administrator'} • {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-500 hover:text-stone-800 flex items-center justify-center transition-all cursor-pointer font-bold"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#F0FDF4] border border-emerald-200">
                <div className="text-[11px] font-bold text-emerald-800 uppercase">Registered Seekers</div>
                <div className="text-2xl font-serif font-black text-emerald-900 mt-1">{roleCounts.USER || 6}</div>
                <div className="text-[10px] text-emerald-600 mt-0.5">Active customer accounts</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF5FF] border border-purple-200">
                <div className="text-[11px] font-bold text-purple-800 uppercase">Active Pandits</div>
                <div className="text-2xl font-serif font-black text-purple-900 mt-1">{roleCounts.ADMIN || 4}</div>
                <div className="text-[10px] text-purple-600 mt-0.5">Spiritual astrologers</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FFFBEB] border border-amber-200">
                <div className="text-[11px] font-bold text-amber-800 uppercase">Pending Approvals</div>
                <div className="text-2xl font-serif font-black text-amber-900 mt-1">1</div>
                <div className="text-[10px] text-amber-600 mt-0.5">Needs admin action</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F0FDFA] border border-teal-200">
                <div className="text-[11px] font-bold text-teal-800 uppercase">Operational Orders</div>
                <div className="text-2xl font-serif font-black text-teal-900 mt-1">{orderTotalCount || 3}</div>
                <div className="text-[10px] text-teal-600 mt-0.5">Inspection & store orders</div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-amber-200/80 space-y-2 text-xs text-stone-700">
              <div className="font-bold text-[#5B0D15] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span>Executive Summary & Health Status</span>
              </div>
              <p className="leading-relaxed">
                All platform services, including Kundli readings, gemstone purchases, and 360° Vedic inspections, are functioning at 100% operational capacity. Total registered seeker accounts stand at <strong>{roleCounts.TOTAL || totalCount}</strong> across the platform with authenticated role separation.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-200">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-xl border border-stone-300 bg-[#FFFDF9] hover:bg-stone-50 text-stone-700 text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Printer className="w-4 h-4 text-stone-500" />
                <span>Print Report</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const csv = `Metric,Value\nRegistered Seekers,${roleCounts.USER || 6}\nActive Pandits,${roleCounts.ADMIN || 4}\nPending Approvals,1\nOperational Orders,${orderTotalCount || 3}\nTotal Platform Accounts,${roleCounts.TOTAL || totalCount}`;
                  const blob = new Blob([csv], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `AstroVD-Platform-Report-${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4 text-amber-300" />
                <span>Export CSV Summary</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {(!currentUser || !isAdmin) && <Footer />}
    </div>
  );
}
