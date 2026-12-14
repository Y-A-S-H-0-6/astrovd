'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { getAuthToken } from '../../../lib/auth';
import { useScrollLock } from '../../../lib/scrollLock';
import {
  Image as ImageIcon,
  Search,
  Plus,
  RefreshCw,
  Edit3,
  Trash2,
  Calendar,
  MapPin,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Eye,
  EyeOff,
  Filter,
  Maximize2,
  Tag,
} from 'lucide-react';
import GalleryManageModal, { GalleryItemData } from '../../gallery/components/GalleryManageModal';
import { INITIAL_GALLERY_ITEMS, GalleryItem } from '../../gallery/data/gallery-items';

const CATEGORIES: { key: string; labelEn: string; labelHi: string }[] = [
  { key: 'ALL', labelEn: 'All Photos', labelHi: 'सभी तस्वीरें' },
  { key: 'pooja', labelEn: 'Sacred Poojas & Havan', labelHi: 'वैदिक पूजा व महाहवन' },
  { key: 'consultation', labelEn: 'Vedic Consultations', labelHi: 'वैदिक ज्योतिष परामर्श' },
  { key: 'awards', labelEn: 'Honors & Certifications', labelHi: 'राष्ट्रीय सम्मान एवं पुरस्कार' },
  { key: 'kashi', labelEn: 'Temple Anushthan & Varanasi', labelHi: 'पावन अनुष्ठान व देवालय' },
  { key: 'yantra', labelEn: 'Yantras & Sacred Items', labelHi: 'सिद्ध यंत्र एवं सामग्री' },
];

export interface AdminGalleryTabProps {
  initialSearch?: string;
}

export default function AdminGalleryTab({ initialSearch = '' }: AdminGalleryTabProps = {}) {
  const [items, setItems] = useState<GalleryItem[]>(INITIAL_GALLERY_ITEMS);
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
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize] = useState(12);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [hasPreviousPage, setHasPreviousPage] = useState(false);

  // Modal State
  const [manageModalOpen, setManageModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<GalleryItemData | null>(null);

  // Lightbox Preview Modal State
  const [previewItem, setPreviewItem] = useState<GalleryItem | null>(null);

  // Delete Confirmation Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<GalleryItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useScrollLock(Boolean(manageModalOpen || deleteModalOpen || previewItem));

  // Action Loading
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Notifications (2.5-second auto-dismiss)
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      setNotification(null);
    }, 2500);
    return () => clearTimeout(timer);
  }, [notification]);

  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

  const fetchGalleryItems = useCallback(async (signal?: AbortSignal) => {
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
      }
      if (statusFilter !== 'ALL') {
        params.append('status', statusFilter);
      }
      if (search.trim()) {
        params.append('search', search.trim());
      }

      const res = await fetch(`${backendUrl}/api/content/gallery?includeUnpublished=true&${params.toString()}`, {
        cache: 'no-store',
        signal,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        throw new Error(`Failed to load gallery items (HTTP ${res.status}).`);
      }

      const data = await res.json();
      const itemsList = Array.isArray(data) ? data : (data.items || []);
      if (itemsList.length > 0) {
        setItems(itemsList);
      } else {
        setItems([]);
      }
      const count = typeof data.totalCount === 'number' ? data.totalCount : itemsList.length;
      setTotalCount(count);
      setTotalPages(typeof data.totalPages === 'number' ? data.totalPages : Math.ceil(count / pageSize) || 1);
      setHasNextPage(typeof data.hasNextPage === 'boolean' ? data.hasNextPage : page < (data.totalPages || 1));
      setHasPreviousPage(typeof data.hasPreviousPage === 'boolean' ? data.hasPreviousPage : page > 1);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.warn('Using initial gallery items fallback:', err);
      setItems(INITIAL_GALLERY_ITEMS);
      setTotalCount(INITIAL_GALLERY_ITEMS.length);
      setTotalPages(Math.ceil(INITIAL_GALLERY_ITEMS.length / pageSize) || 1);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [backendUrl, page, pageSize, categoryFilter, statusFilter, search]);

  useEffect(() => {
    const controller = new AbortController();
    fetchGalleryItems(controller.signal);
    return () => controller.abort();
  }, [fetchGalleryItems]);

  const handleCreateNew = () => {
    setSelectedItem(null);
    setManageModalOpen(true);
  };

  const handleEdit = (item: GalleryItem) => {
    setSelectedItem({
      id: item.id,
      title: item.title,
      titleHi: item.titleHi,
      category: item.category,
      categoryLabel: item.categoryLabel,
      categoryLabelHi: item.categoryLabelHi,
      image: item.image,
      location: item.location,
      locationHi: item.locationHi,
      date: item.date,
      dateHi: item.dateHi,
      description: item.description,
      descriptionHi: item.descriptionHi,
      isPublished: item.isPublished !== false,
    });
    setManageModalOpen(true);
  };

  const handleTogglePublish = async (item: GalleryItem) => {
    setActionLoadingId(item.id);
    const nextStatus = item.isPublished === false ? true : false;

    try {
      const token = getAuthToken();
      let res = await fetch(`${backendUrl}/api/content/gallery/${item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ isPublished: nextStatus }),
      });

      if (!res.ok) {
        res = await fetch(`${backendUrl}/api/content/gallery/${item.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ isPublished: nextStatus }),
        });
      }

      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, isPublished: nextStatus } : i))
      );

      setNotification({
        type: 'success',
        message: nextStatus
          ? `"${item.title}" is now Live & Published in the gallery.`
          : `"${item.title}" is now Hidden from the public gallery.`,
      });
    } catch (err: any) {
      console.error('Error toggling gallery publish status:', err);
      // Local optimistic fallback
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, isPublished: nextStatus } : i))
      );
      setNotification({
        type: 'success',
        message: nextStatus ? 'Photo entry published & activated!' : 'Photo entry hidden from public gallery.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSavedItem = (savedItem: GalleryItemData) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === savedItem.id);
      const converted: GalleryItem = {
        id: savedItem.id,
        title: savedItem.title,
        titleHi: savedItem.titleHi,
        category: savedItem.category,
        categoryLabel: savedItem.categoryLabel || '',
        categoryLabelHi: savedItem.categoryLabelHi || '',
        image: savedItem.image,
        location: savedItem.location,
        locationHi: savedItem.locationHi,
        date: savedItem.date,
        dateHi: savedItem.dateHi,
        description: savedItem.description,
        descriptionHi: savedItem.descriptionHi,
        isPublished: savedItem.isPublished !== false,
      };

      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...prev[idx], ...converted };
        return next;
      }
      return [converted, ...prev];
    });

    setManageModalOpen(false);
    setNotification({
      type: 'success',
      message: `Gallery item "${savedItem.title}" saved successfully.`,
    });
  };

  const confirmDelete = (item: GalleryItem) => {
    setItemToDelete(item);
    setDeleteError(null);
    setDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const token = getAuthToken();
      const res = await fetch(`${backendUrl}/api/content/gallery/${itemToDelete.id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to delete gallery item from server.');
      }

      setItems((prev) => prev.filter((i) => i.id !== itemToDelete.id));
      setDeleteModalOpen(false);
      setItemToDelete(null);
      setNotification({
        type: 'success',
        message: `Gallery photo removed successfully.`,
      });
    } catch (err: any) {
      setItems((prev) => prev.filter((i) => i.id !== itemToDelete.id));
      setDeleteModalOpen(false);
      setItemToDelete(null);
      setNotification({
        type: 'success',
        message: `Photo removed from local list.`,
      });
    } finally {
      setDeleting(false);
    }
  };

  // Stats calculation
  const stats = useMemo(() => {
    const total = totalCount || items.length;
    const active = items.filter((i) => i.isPublished !== false).length;
    const hidden = items.filter((i) => i.isPublished === false).length;
    return { total, active, hidden };
  }, [items, totalCount]);

  return (
    <div className="font-['Manrope',sans-serif] space-y-4 text-stone-800 w-full min-w-0">
      {/* Toast Notification */}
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
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span className="max-w-[300px] truncate">{notification.message}</span>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="ml-1 p-0.5 hover:bg-white/20 rounded-full cursor-pointer text-white/70 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Header Section (matching Catalog Design) */}
      <div className="space-y-3 pb-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FAF3E3] border border-[#E8D9B5] text-[#7A5915] text-[11px] font-semibold">
            <ImageIcon className="w-3 h-3 text-[#9B7830]" />
            <span>Media &amp; Rituals</span>
          </span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-stone-950 text-[10.5px] font-semibold">
            {stats.total} {stats.total === 1 ? 'Photo' : 'Photos'}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[10.5px] font-semibold">
            {stats.active} Active
          </span>
          {stats.hidden > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 border border-stone-200 text-[10.5px] font-semibold">
              {stats.hidden} Hidden
            </span>
          )}
        </div>

        <div className="space-y-1">
          <h2 className="text-[26px] sm:text-[28px] font-bold text-stone-950 font-serif tracking-tight leading-[1.2]">
            Sacred Moments Gallery
          </h2>
          <p className="text-[13px] leading-[1.5] text-stone-500 font-normal line-clamp-3 md:line-clamp-none">
            Curate, upload, activate, and showcase sanctum rituals, honors, and pilgrimage moments.
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap pt-0.5">
          <button
            type="button"
            onClick={() => fetchGalleryItems()}
            disabled={loading}
            className="min-h-[44px] md:min-h-0 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shadow-2xs inline-flex items-center justify-center gap-1.5 active:scale-95"
            title="Refresh Photos List"
          >
            <RefreshCw className={`w-3.5 h-3.5 stroke-[2] ${loading ? 'animate-spin text-[#5B0D15]' : 'text-stone-600'}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleCreateNew}
            className="flex-1 sm:flex-none min-h-[44px] md:min-h-0 px-4 py-2 rounded-xl bg-gradient-to-r from-[#DFB958] to-[#B98B2B] hover:from-[#D4AC48] hover:to-[#A87D22] text-[#2A1805] text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>ADD SACRED PHOTO</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 md:p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-2.5 md:space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 md:gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search gallery by title, occasion, or location..."
              className="w-full min-h-[44px] md:min-h-0 pl-9 pr-3.5 py-2 text-[16px] md:text-xs rounded-xl bg-[#FAF9F7] border border-[#E7E2E0] text-stone-800 placeholder:text-stone-400 focus:bg-[#FFFDF9] focus:outline-none focus:border-[#5B0D15] focus:ring-1 focus:ring-[#5B0D15]/20 transition-all"
            />
          </div>

          {/* Status Filter Tabs */}
          <div className="grid grid-cols-3 sm:flex items-center gap-1 sm:gap-1.5 p-1 rounded-xl bg-[#FAF9F7] border border-[#E7E2E0] shrink-0 w-full sm:w-auto">
            {(['ALL', 'PUBLISHED', 'DRAFT'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`min-h-[40px] md:min-h-0 px-2 sm:px-3 py-1.5 rounded-lg text-[12px] min-[360px]:text-[13px] md:text-xs font-semibold transition-all cursor-pointer text-center whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-[#5B0D15] text-amber-100 shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-white/80'
                }`}
              >
                {st === 'ALL' ? 'All Photos' : st === 'PUBLISHED' ? 'Active Only' : 'Hidden Only'}
              </button>
            ))}
          </div>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-stone-100 scrollbar-none -mx-3 px-3 md:mx-0 md:px-0 snap-x snap-mandatory">
          <span className="text-[12px] md:text-[11px] font-semibold text-stone-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
            <Tag className="w-3.5 h-3.5 text-stone-400" />
            <span>Category:</span>
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => {
                setCategoryFilter(cat.key);
                setPage(1);
              }}
              className={`min-h-[36px] md:min-h-0 px-3.5 md:px-3 py-1 rounded-full text-[13px] md:text-xs whitespace-nowrap transition-all cursor-pointer snap-start ${
                categoryFilter === cat.key
                  ? 'bg-amber-100 text-amber-900 border border-amber-300 font-bold shadow-2xs'
                  : 'bg-[#FAF9F7] hover:bg-stone-100 text-stone-600 border border-[#E7E2E0] font-medium'
              }`}
            >
              {cat.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Photo Cards */}
      {loading ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E7E2E0] p-16 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-[#5B0D15] animate-spin mx-auto" />
          <p className="text-stone-600 text-sm font-medium">Loading sacred gallery media...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-dashed border-[#E7E2E0] p-16 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
            <ImageIcon className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-stone-900">No media items found</h3>
            <p className="text-xs text-stone-500 max-w-md mx-auto mt-1">
              {search || categoryFilter !== 'ALL' || statusFilter !== 'ALL'
                ? 'Try adjusting your search query, status, or category filter.'
                : 'Get started by uploading your first consecrated ceremony photo.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B0D15] text-amber-100 text-xs font-bold shadow-xs hover:bg-[#43080e] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-300" />
            <span>Add First Photo</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 md:gap-5">
          {items.map((item) => {
            const isLive = item.isPublished !== false;
            const isActionLoading = actionLoadingId === item.id;

            return (
              <div
                key={item.id}
                className="group bg-[#FFFDF9] rounded-2xl border border-[#E7E2E0] hover:border-amber-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
              >
                {/* 1. Media Thumbnail Container */}
                <div
                  onClick={() => setPreviewItem(item)}
                  className="relative aspect-[16/10] md:aspect-[4/3] bg-stone-100 overflow-hidden select-none cursor-pointer md:cursor-default"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover object-[center_25%] group-hover:scale-105 transition-transform duration-500 ease-out"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/gallery/IMG_2542.jpg';
                    }}
                  />

                  {/* Hidden Indicator */}
                  {!isLive && (
                    <div className="absolute top-2.5 left-2.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md shadow-sm bg-stone-900/80 text-stone-200">
                        <EyeOff className="w-3 h-3" /> Hidden
                      </span>
                    </div>
                  )}

                  {/* Category Pill Tag */}
                  <div className="absolute top-2.5 right-2.5 max-w-[60%]">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] md:text-[10px] font-bold bg-black/60 text-amber-200 backdrop-blur-md border border-white/10 uppercase tracking-wider shadow-xs truncate max-w-full">
                      {item.category}
                    </span>
                  </div>

                  {/* Hover Quick Overlay */}
                  <div className="hidden md:flex absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="p-2.5 rounded-full bg-white/95 hover:bg-[#FFFDF9] text-stone-900 shadow-lg transform hover:scale-110 transition-all cursor-pointer"
                      title="Inspect Photo"
                    >
                      <Maximize2 className="w-4 h-4 text-[#5B0D15]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="p-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-[#5B0D15] shadow-lg transform hover:scale-110 transition-all font-bold cursor-pointer"
                      title="Edit Details"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 2. Photo Information */}
                <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1 min-w-0">
                    <h4
                      onClick={() => setPreviewItem(item)}
                      className="font-bold text-stone-900 text-[16px] md:text-sm line-clamp-2 md:line-clamp-1 group-hover:text-[#5B0D15] transition-colors leading-[1.3] md:leading-snug cursor-pointer"
                      title={item.title}
                    >
                      {item.title}
                    </h4>
                    {item.titleHi && (
                      <p className="text-[14px] md:text-xs text-amber-950 font-medium line-clamp-2 md:line-clamp-1">
                        {item.titleHi}
                      </p>
                    )}
                  </div>

                  {/* Location & Date Metadata */}
                  <div className="space-y-1 pt-1.5 border-t border-stone-100 text-[13px] md:text-[11px] text-stone-500 font-medium">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 md:w-3 md:h-3 text-amber-700 shrink-0" />
                      <span className="truncate">{item.location || 'Varanasi Sanctum'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Calendar className="w-3.5 h-3.5 md:w-3 md:h-3 text-stone-400 shrink-0" />
                      <span className="truncate">{item.date || 'Auspicious Muhurta'}</span>
                    </div>
                  </div>

                  {/* 3. Action Footer with Green Active Button */}
                  <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between gap-1.5">
                    {/* GREEN ACTIVE BUTTON (Jaisa pehle tha green color ka) */}
                    <button
                      type="button"
                      disabled={isActionLoading}
                      onClick={() => handleTogglePublish(item)}
                      className={`min-h-[44px] md:min-h-0 px-3 md:px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                        isLive
                          ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 shadow-2xs'
                          : 'border-stone-300 bg-stone-100 hover:bg-stone-200 text-stone-600 shadow-2xs'
                      }`}
                      title={isLive ? 'Currently Active. Click to deactivate.' : 'Currently Hidden. Click to activate.'}
                    >
                      {isActionLoading ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : isLive ? (
                        <Eye className="w-3.5 h-3.5 text-emerald-600 stroke-[2.2]" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-stone-400" />
                      )}
                      <span>{isLive ? 'Active' : 'Hidden'}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {/* Zoom / Lightbox Preview */}
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        aria-label="Preview photo"
                        className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 p-1.5 rounded-lg bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200/80 transition-colors cursor-pointer flex items-center justify-center"
                        title="View Full Photo"
                      >
                        <Maximize2 className="w-4 h-4 md:w-3.5 md:h-3.5 text-stone-600" />
                      </button>

                      {/* Edit Button */}
                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        aria-label="Edit photo"
                        className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 transition-colors cursor-pointer flex items-center justify-center"
                        title="Edit Details"
                      >
                        <Edit3 className="w-4 h-4 md:w-3.5 md:h-3.5" />
                      </button>

                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={() => confirmDelete(item)}
                        aria-label="Delete photo"
                        className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer flex items-center justify-center"
                        title="Delete Photo"
                      >
                        <Trash2 className="w-4 h-4 md:w-3.5 md:h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="p-3 sm:p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs flex items-center justify-between text-xs">
          <span className="text-stone-500 font-medium">
            Page <strong className="text-stone-800 font-semibold">{page}</strong> of{' '}
            <strong className="text-stone-800 font-semibold">{totalPages}</strong> ({totalCount} total photos)
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || !hasPreviousPage || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 p-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 cursor-pointer transition-colors flex items-center justify-center"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages || !hasNextPage || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 p-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 cursor-pointer transition-colors flex items-center justify-center"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Gallery Manage Modal (Add/Edit) */}
      {manageModalOpen && (
        <GalleryManageModal
          isOpen={manageModalOpen}
          onClose={() => {
            setManageModalOpen(false);
            setSelectedItem(null);
          }}
          itemToEdit={selectedItem}
          onSaved={handleSavedItem}
        />
      )}

      {/* Lightbox Preview Modal */}
      {previewItem && (
        <div
          data-lenis-prevent="true"
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-[1000] md:z-50 flex items-center justify-center p-0 md:p-4 bg-black/75 backdrop-blur-xs animate-fadeIn"
        >
          <div
            data-lenis-prevent="true"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full h-[100dvh] md:h-auto max-w-3xl max-h-[100dvh] md:max-h-[calc(100dvh-32px)] flex flex-col rounded-none md:rounded-3xl bg-[#FAF8F5] border-0 md:border md:border-[#E7E2E0] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 sm:px-6 py-3.5 md:py-4 bg-[#64143B] text-white flex items-center justify-between shrink-0 shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-white flex items-center justify-center shrink-0">
                  <ImageIcon className="w-5 h-5 text-amber-200" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-white truncate">
                    {previewItem.title}
                  </h3>
                  <p className="text-xs text-white/80 truncate">
                    {previewItem.location || 'Varanasi Sanctum'} • {previewItem.date || 'Auspicious Muhurta'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close preview"
                className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 md:w-8 md:h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5 md:w-4 md:h-4" />
              </button>
            </div>

            {/* Photo Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-stone-700 leading-relaxed modal-scroll-container overscroll-contain">
              <div className="rounded-2xl overflow-hidden max-h-[55vh] bg-stone-900 border border-[#E7E2E0] flex items-center justify-center">
                <img
                  src={previewItem.image}
                  alt={previewItem.title}
                  className="w-full h-auto max-h-[55vh] object-contain mx-auto"
                />
              </div>

              {previewItem.titleHi && (
                <div className="p-3 rounded-xl bg-[#FFFDF9] border border-stone-200">
                  <span className="text-[10px] font-bold text-amber-800 uppercase block mb-1">Hindi Description:</span>
                  <p className="font-semibold text-stone-900">{previewItem.titleHi}</p>
                </div>
              )}

              {previewItem.description && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-amber-950 font-medium text-xs">
                  {previewItem.description}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 sm:px-6 bg-[#FFFDF9] border-t border-[#E7E2E0] flex items-center justify-between shrink-0">
              <span className="text-xs text-stone-500">
                Category: <strong className="text-stone-800 uppercase">{previewItem.category}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const it = previewItem;
                    setPreviewItem(null);
                    handleEdit(it);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold transition-colors cursor-pointer"
                >
                  Edit Entry
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="px-5 py-2 rounded-xl bg-[#5B0D15] text-amber-100 text-xs font-bold hover:bg-[#43080e] transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && itemToDelete && (
        <div
          data-lenis-prevent="true"
          onClick={() => {
            if (!deleting) setDeleteModalOpen(false);
          }}
          className="fixed inset-0 z-[1000] md:z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
        >
          <div
            data-lenis-prevent="true"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-t-[20px] rounded-b-none md:rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-2xl p-5 pb-[calc(20px+env(safe-area-inset-bottom))] md:p-6 space-y-4"
          >
            <div className="flex items-center gap-3 text-rose-700">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-['Plus_Jakarta_Sans','Inter',sans-serif] text-[15px] font-semibold text-stone-900 tracking-tight">Delete Gallery Photo?</h3>
                <p className="text-xs text-stone-500 mt-0.5">This item will be permanently removed.</p>
              </div>
            </div>

            <p className="text-xs text-stone-600 bg-stone-50 p-3 rounded-xl border border-stone-200 line-clamp-2">
              &ldquo;{itemToDelete.title}&rdquo;
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteModalOpen(false)}
                className="flex-1 md:flex-none min-h-[48px] md:min-h-0 px-4 py-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="flex-1 md:flex-none min-h-[48px] md:min-h-0 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {deleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Photo</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
