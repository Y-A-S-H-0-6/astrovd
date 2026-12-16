'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { getAuthToken } from '../../../lib/auth';
import { useSocketEvent } from '../../../context/SocketContext';
import {
  Sparkles,
  Flame,
  Search,
  Plus,
  RefreshCw,
  Edit3,
  Trash2,
  Clock,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  User,
  Tag,
  ShieldAlert,
  SlidersHorizontal,
  Eye,
  EyeOff,
  ExternalLink,
} from 'lucide-react';
import ServiceFormModal, { ServiceFormData } from './ServiceFormModal';

interface ServiceItem {
  id: string;
  title: string;
  categoryKey: string;
  categoryTag?: string;
  pandit: string;
  desc: string;
  price?: string;
  priceNumber: number;
  durationMinutes: number;
  image?: string;
  badge?: string;
  isSpecial?: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminServicesTabProps {
  initialSearch?: string;
  onEditorOpenChange?: (open: boolean) => void;
}

export default function AdminServicesTab({
  initialSearch = '',
  onEditorOpenChange,
}: AdminServicesTabProps = {}) {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [search, setSearch] = useState(initialSearch);

  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearch(initialSearch);
      setPage(1);
    }
  }, [initialSearch]);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [hasPreviousPage, setHasPreviousPage] = useState(false);

  // Modal State
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);

  useEffect(() => {
    onEditorOpenChange?.(formModalOpen);
  }, [formModalOpen, onEditorOpenChange]);

  useEffect(() => {
    return () => {
      onEditorOpenChange?.(false);
    };
  }, [onEditorOpenChange]);

  // Delete Confirmation Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState<ServiceItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Notifications (2-second auto-dismiss)
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      setNotification(null);
    }, 2000);
    return () => clearTimeout(timer);
  }, [notification]);

  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

  const fetchServices = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const token = getAuthToken();
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });

      if (categoryFilter !== 'ALL') {
        params.append('category', categoryFilter);
        params.append('categoryKey', categoryFilter);
      }
      if (statusFilter !== 'ALL') {
        params.append('status', statusFilter);
        params.append('isActive', statusFilter === 'ACTIVE' ? 'true' : 'false');
      }
      if (search.trim()) {
        params.append('search', search.trim());
      }

      const res = await fetch(`${backendUrl}/api/admin/services?${params.toString()}`, {
        cache: 'no-store',
        signal,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error('You do not have administrative authorization to view services.');
        }
        throw new Error(`Failed to load services catalogue (HTTP ${res.status}).`);
      }

      const data = await res.json();
      setServices(data.services || []);
      const count = typeof data.totalCount === 'number' ? data.totalCount : (data.totalRecords || 0);
      setTotalCount(count);
      setTotalPages(typeof data.totalPages === 'number' ? data.totalPages : Math.ceil(count / pageSize) || 1);
      setHasNextPage(typeof data.hasNextPage === 'boolean' ? data.hasNextPage : page < (data.totalPages || 1));
      setHasPreviousPage(typeof data.hasPreviousPage === 'boolean' ? data.hasPreviousPage : page > 1);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setError(err?.message || 'An unexpected error occurred while fetching services.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, pageSize, categoryFilter, statusFilter, search, backendUrl]);

  useEffect(() => {
    const controller = new AbortController();
    fetchServices(controller.signal);
    return () => controller.abort();
  }, [fetchServices]);

  // Real-time synchronization via Socket.IO
  useSocketEvent('services:changed', () => {
    fetchServices();
  });

  // Debounce search input resets page to 1
  const handleSearchChange = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  const handleCategoryChange = (val: string) => {
    setCategoryFilter(val);
    setPage(1);
  };

  const handleStatusChange = (val: string) => {
    setStatusFilter(val);
    setPage(1);
  };

  // Toggle Service Active Status
  const handleToggleStatus = async (service: ServiceItem) => {
    const nextStatus = !service.isActive;
    try {
      const token = getAuthToken();
      const res = await fetch(`${backendUrl}/api/admin/services/${service.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ isActive: nextStatus }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to toggle service status.');
      }

      setNotification({
        type: 'success',
        message: `Service "${service.title}" is now ${nextStatus ? 'Available (Published)' : 'Unavailable (Unpublished)'}.`,
      });
      setTimeout(() => setNotification(null), 3000);

      // Local state optimistic update
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, isActive: nextStatus } : s)),
      );
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err?.message || 'Failed to update status.',
      });
      setTimeout(() => setNotification(null), 5000);
    }
  };

  // Create or Update Service
  const handleSaveService = async (formData: ServiceFormData) => {
    const token = getAuthToken();
    const isEdit = Boolean(selectedService);
    const url = isEdit
      ? `${backendUrl}/api/admin/services/${selectedService!.id}`
      : `${backendUrl}/api/admin/services`;
    const method = isEdit ? 'PUT' : 'POST';

    let res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(formData),
    });

    // Dual-compatibility fallback: if server expects PATCH instead of PUT (or vice-versa), retry with PATCH
    if (isEdit && (res.status === 404 || res.status === 405)) {
      const retryRes = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(formData),
      });
      if (retryRes.ok || retryRes.status !== 404) {
        res = retryRes;
      }
    }

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to save service.');
    }

    setNotification({
      type: 'success',
      message: `Service "${formData.title}" ${isEdit ? 'updated' : 'created'} successfully!`,
    });
    setTimeout(() => setNotification(null), 4000);
    fetchServices();
  };

  // Delete Service with Booking Reference Guard
  const handleConfirmDelete = async () => {
    if (!serviceToDelete) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      const token = getAuthToken();
      const res = await fetch(`${backendUrl}/api/admin/services/${serviceToDelete.id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const rawMsg = String(errorData.message || '');
        const friendlyMsg =
          !rawMsg || rawMsg.includes('historical consultation booking')
            ? 'This service is currently booked, so you cannot delete it. Please deactivate it instead.'
            : rawMsg;
        throw new Error(friendlyMsg);
      }

      setNotification({
        type: 'success',
        message: `Service "${serviceToDelete.title}" permanently deleted.`,
      });
      setTimeout(() => setNotification(null), 4000);
      setDeleteModalOpen(false);
      setServiceToDelete(null);
      fetchServices();
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete service.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="font-admin space-y-4 text-stone-900 w-full min-w-0">
      {/* Compact 2-Second Toast Notification */}
      {notification && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 animate-fadeIn pointer-events-auto"
        >
          <div
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-lg border text-xs font-semibold backdrop-blur-md ${
              notification.type === 'success'
                ? 'bg-emerald-950/95 text-emerald-100 border-emerald-500/50 shadow-emerald-950/40'
                : 'bg-rose-950/95 text-rose-100 border-rose-500/50 shadow-rose-950/40'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 stroke-[1.75]" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 stroke-[1.75]" />
            )}
            <span className="max-w-[280px] truncate">{notification.message}</span>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="ml-1 p-0.5 hover:bg-white/20 rounded-full cursor-pointer text-white/70 hover:text-white"
            >
              <X className="w-3.5 h-3.5 stroke-[1.75]" />
            </button>
          </div>
        </div>
      )}

      {formModalOpen ? (
        <ServiceFormModal
          isOpen={formModalOpen}
          fullPage={true}
          service={selectedService}
          onClose={() => {
            setFormModalOpen(false);
            setSelectedService(null);
          }}
          onSave={handleSaveService}
        />
      ) : (
        <>
          {/* Header Section (matching Products Catalog Design) */}
          <div className="space-y-3 pb-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FAF3E3] border border-[#E8D9B5] text-[#7A5915] text-[11px] font-semibold">
                <Flame className="w-3 h-3 text-[#9B7830]" />
                <span>Consultations &amp; Rituals</span>
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-stone-950 text-[10.5px] font-semibold">
                {totalCount} {totalCount === 1 ? 'Service' : 'Services'}
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="text-[26px] leading-[1.2] md:text-[28px] font-bold text-stone-950 font-serif tracking-tight">
                Services Catalog
              </h2>
              <p className="text-[13px] leading-[1.5] line-clamp-2 md:line-clamp-none text-stone-500 font-normal">
                Manage Vedic consultations, ritual poojas, durations, pricing, and live availability.
              </p>
            </div>

            <div className="flex items-center gap-2 md:gap-2.5 flex-wrap pt-0.5">
              <button
                type="button"
                onClick={() => fetchServices()}
                disabled={loading}
                className="h-11 md:h-auto px-3.5 md:py-2 rounded-xl border border-stone-200 bg-white md:hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shadow-2xs inline-flex items-center justify-center gap-1.5 active:scale-95"
                title="Refresh Services Catalogue"
              >
                <RefreshCw className={`w-3.5 h-3.5 stroke-[2] ${loading ? 'animate-spin text-[#5B0D15]' : 'text-stone-600'}`} />
                <span>Refresh</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedService(null);
                  setFormModalOpen(true);
                }}
                className="flex-1 md:flex-none h-11 md:h-auto px-4 md:py-2 rounded-xl bg-gradient-to-r from-[#DFB958] to-[#B98B2B] md:hover:from-[#D4AC48] md:hover:to-[#A87D22] text-[#2A1805] text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0 active:scale-95"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.2]" />
                <span>ADD SERVICE</span>
              </button>
            </div>
          </div>

      {/* Search & Filter Bar */}
      <div className="p-3 md:p-3.5 rounded-2xl bg-white border border-stone-200/80 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
        <div className="relative md:col-span-6">
          <Search className="w-4 h-4 text-stone-400 stroke-[1.75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search services..."
            className="w-full h-11 md:h-auto pl-9 pr-8 md:py-2 rounded-xl border border-stone-200 bg-stone-50/70 text-[16px] md:text-[12.5px] font-normal text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-stone-400 transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5 stroke-[1.75]" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 md:contents">
          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full h-11 md:h-auto px-3 md:py-2 rounded-xl border border-stone-200 bg-white text-[16px] md:text-[12.5px] font-medium text-stone-800 focus:outline-none focus:border-stone-400 cursor-pointer"
            >
              <option value="ALL">All Categories</option>
              <option value="astrology">Astrology</option>
              <option value="pooja">Pooja &amp; Rituals</option>
              <option value="occult">Occult &amp; Vastu</option>
              <option value="education">Vedic Education</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="w-full h-11 md:h-auto px-3 md:py-2 rounded-xl border border-stone-200 bg-white text-[16px] md:text-[12.5px] font-medium text-stone-800 focus:outline-none focus:border-stone-400 cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Available (Published)</option>
              <option value="INACTIVE">Unavailable (Unpublished)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Services Table */}
      {loading ? (
        <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white rounded-2xl border border-stone-200/80 shadow-xs">
          <RefreshCw className="w-6 h-6 animate-spin text-[#5B0D15] stroke-[1.75]" />
          <p className="text-[12.5px] text-stone-500 font-normal">Loading divine services catalogue...</p>
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-rose-50 rounded-2xl border border-rose-200 text-rose-800 space-y-2">
          <AlertCircle className="w-6 h-6 text-rose-600 mx-auto stroke-[1.75]" />
          <p className="text-sm font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => fetchServices()}
            className="mt-2 px-4 py-1.5 bg-rose-700 text-white rounded-lg text-xs font-bold hover:bg-rose-800 cursor-pointer"
          >
            Retry Loading
          </button>
        </div>
      ) : services.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-stone-200/80 shadow-xs space-y-3">
          <Sparkles className="w-8 h-8 text-stone-400 mx-auto stroke-[1.75]" />
          <h3 className="text-base font-semibold text-stone-800">No Services Found</h3>
          <p className="text-[12.5px] text-stone-500 max-w-md mx-auto">
            {search || categoryFilter !== 'ALL' || statusFilter !== 'ALL'
              ? 'No services match your active search filters. Try clearing filters or searching for something else.'
              : 'No services are currently configured in the database catalogue.'}
          </p>
          {(search || categoryFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="px-3.5 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile-Only Service Cards (< 768px) */}
          <div className="md:hidden space-y-3">
            {services.map((item) => {
              const categoryLabel =
                item.categoryTag ||
                (item.categoryKey === 'astrology'
                  ? 'Astrology'
                  : item.categoryKey === 'pooja'
                  ? 'Pooja & Rituals'
                  : item.categoryKey === 'occult'
                  ? 'Occult & Vastu'
                  : item.categoryKey === 'education'
                  ? 'Vedic Education'
                  : item.categoryKey);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl bg-white border border-stone-200/80 shadow-xs p-3.5 space-y-2.5 ${
                    !item.isActive ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-14 h-14 rounded-xl bg-[#FAF7F2] border border-stone-200/80 overflow-hidden shrink-0 flex items-center justify-center">
                      {item.image ? (
                        <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                      ) : (
                        <Flame className="w-6 h-6 text-amber-600" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-[15px] font-bold uppercase text-stone-900 leading-snug line-clamp-2">
                        {item.title}
                      </h3>
                      <p className="text-[13px] text-stone-500 line-clamp-2 leading-snug">
                        {item.desc}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[11px] font-semibold uppercase">
                      {categoryLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 text-[11px] font-medium">
                      <Clock className="w-3 h-3 text-blue-600" />
                      <span>{item.durationMinutes} mins</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(item)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                        item.isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-stone-100 text-stone-600 border-stone-200'
                      }`}
                    >
                      {item.isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{item.isActive ? 'Published' : 'Unpublished'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 text-[13px] text-stone-700 font-medium min-w-0">
                    <User className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="truncate">{item.pandit}</span>
                  </div>

                  <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2">
                    <div className="text-[18px] font-bold text-[#64143B] tabular-nums">
                      {item.price ||
                        (item.priceNumber === 0
                          ? 'Free'
                          : `₹${item.priceNumber.toLocaleString('en-IN')}`)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`/services/${item.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${item.title}`}
                        className="w-11 h-11 rounded-xl border border-stone-200 bg-white text-stone-700 flex items-center justify-center"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedService(item);
                          setFormModalOpen(true);
                        }}
                        aria-label={`Edit ${item.title}`}
                        className="w-11 h-11 rounded-xl border border-stone-200 bg-white text-stone-700 flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setServiceToDelete(item);
                          setDeleteError(null);
                          setDeleteModalOpen(true);
                        }}
                        aria-label={`Delete ${item.title}`}
                        className="w-11 h-11 rounded-xl border border-stone-200 bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-200 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop/Tablet Table (768px+ unchanged) */}
          <div className="hidden md:block rounded-2xl bg-white border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-stone-50/70 border-b border-stone-200/80 text-[10.5px] font-semibold uppercase tracking-wider text-stone-500">
                  <th className="py-3.5 px-5">Service</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Guide &amp; Duration</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {services.map((item) => {
                  const categoryLabel =
                    item.categoryTag ||
                    (item.categoryKey === 'astrology'
                      ? 'Astrology'
                      : item.categoryKey === 'pooja'
                      ? 'Pooja & Rituals'
                      : item.categoryKey === 'occult'
                      ? 'Occult & Vastu'
                      : item.categoryKey === 'education'
                      ? 'Vedic Education'
                      : item.categoryKey);

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-stone-50/60 transition-colors group ${
                        !item.isActive ? 'opacity-75' : ''
                      }`}
                    >
                      {/* SERVICE */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-stone-200/80 overflow-hidden shrink-0 flex items-center justify-center">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <Flame className="w-5 h-5 text-amber-600" />
                            )}
                          </div>

                          <div className="min-w-0 space-y-0.5">
                            <div className="text-[14px] font-semibold text-stone-900 tracking-tight truncate max-w-[250px]">
                              {item.title}
                            </div>
                            <div className="text-[12px] text-stone-500 line-clamp-1 max-w-[250px]">
                              {item.desc}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* CATEGORY */}
                      <td className="py-4 px-4 align-middle">
                        <div className="text-[12.5px] font-semibold text-stone-800 truncate max-w-[150px]">
                          {categoryLabel}
                        </div>
                      </td>

                      {/* GUIDE & DURATION */}
                      <td className="py-4 px-4 align-middle">
                        <div className="space-y-1">
                          <div className="text-[12.5px] font-semibold text-stone-800 flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span className="truncate max-w-[180px]">{item.pandit}</span>
                          </div>
                          <div>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 text-[11px] font-medium">
                              <Clock className="w-3 h-3 text-blue-600" />
                              <span>{item.durationMinutes} mins</span>
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* PRICE */}
                      <td className="py-4 px-4 align-middle">
                        <div className="text-[14.5px] font-bold text-[#64143B] tabular-nums">
                          {item.price ||
                            (item.priceNumber === 0
                              ? 'Free'
                              : `₹${item.priceNumber.toLocaleString('en-IN')}`)}
                        </div>
                      </td>

                      {/* STATUS */}
                      <td className="py-4 px-4 align-middle">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item)}
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            item.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'
                          }`}
                          title={
                            item.isActive
                              ? 'Currently Available. Click to unpublish.'
                              : 'Currently Unavailable. Click to publish.'
                          }
                        >
                          {item.isActive ? (
                            <>
                              <Eye className="w-3 h-3 text-emerald-600" />
                              <span>Published</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3 text-stone-500" />
                              <span>Unpublished</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* ACTIONS */}
                      <td className="py-4 px-4 align-middle text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={`/services/${item.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-stone-900 hover:bg-stone-50 flex items-center justify-center transition-colors"
                            title="View Service on Storefront"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedService(item);
                              setFormModalOpen(true);
                            }}
                            className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-amber-700 hover:bg-amber-50 hover:border-amber-200 flex items-center justify-center transition-colors cursor-pointer"
                            title="Edit Service Details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setServiceToDelete(item);
                              setDeleteError(null);
                              setDeleteModalOpen(true);
                            }}
                            className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-200 flex items-center justify-center transition-colors cursor-pointer"
                            title="Delete Service"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="p-3 sm:p-3.5 rounded-2xl bg-[#FFFDF9] border border-stone-200/80 shadow-xs flex items-center justify-between text-xs">
          <span className="text-stone-500 font-normal">
            Page <strong className="text-stone-800 font-semibold">{page}</strong> of <strong className="text-stone-800 font-semibold">{totalPages}</strong> ({totalCount} total services)
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || !hasPreviousPage || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 cursor-pointer transition-colors"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4 stroke-[1.75]" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages || !hasNextPage || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 cursor-pointer transition-colors"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4 stroke-[1.75]" />
            </button>
          </div>
        </div>
      )}
        </>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && serviceToDelete && (
        <div
          data-lenis-prevent="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-fadeIn"
        >
          <div className="w-full max-w-md bg-[#FFFDF9] rounded-3xl p-6 shadow-2xl border border-stone-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600 mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-['Plus_Jakarta_Sans','Inter',sans-serif] text-[15px] font-semibold text-stone-900 tracking-tight leading-snug">
                Delete &ldquo;{serviceToDelete.title}&rdquo;?
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Do you want to delete it permanently?
              </p>
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeleteModalOpen(false);
                  setServiceToDelete(null);
                  setDeleteError(null);
                }}
                className="flex-1 py-2.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {deleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Toast Notification at Top-Right */}
      {notification && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-6 right-6 z-[100] animate-fadeIn pointer-events-auto"
        >
          <div
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-xl border text-xs font-semibold backdrop-blur-md ${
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
    </div>
  );
}
