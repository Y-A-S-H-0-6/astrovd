'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { getAuthToken } from '../../../lib/auth';
import { useScrollLock } from '../../../lib/scrollLock';
import {
  Star,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Trash2,
  Search,
  Filter,
  RefreshCw,
  Sparkles,
  UserCheck,
  Calendar,
  MessageSquare,
  ShieldCheck,
  Clock,
  Check,
  Copy,
  Globe,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  X,
  AlertTriangle,
  Quote,
  MapPin,
  User,
  ThumbsUp,
} from 'lucide-react';

interface ReviewItem {
  id: string;
  bookingId?: string;
  userId?: string;
  userName: string;
  userEmail?: string;
  userPhone?: string;
  city?: string;
  cityHi?: string;
  country?: string;
  countryHi?: string;
  rating: number;
  serviceName: string;
  serviceNameHi?: string;
  review: string;
  reviewHi?: string;
  status: 'PENDING' | 'PUBLISHED' | 'REJECTED';
  isVerifiedClient: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  publishedBy?: { id: string; name: string; email: string };
}

export default function AdminReviewsTab() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'PUBLISHED'>('ALL');
  const [ratingFilter, setRatingFilter] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Delete Modal State (Replaces native browser window.confirm localhost message)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [reviewToDelete, setReviewToDelete] = useState<ReviewItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Scroll lock when delete confirmation modal is open
  useScrollLock(deleteModalOpen);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [hasPreviousPage, setHasPreviousPage] = useState(false);

  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

  const getAdminToken = useCallback((): string | null => {
    const token = getAuthToken();
    if (token) return token;
    if (typeof window !== 'undefined') {
      return (
        localStorage.getItem('astro_token') ||
        localStorage.getItem('token') ||
        localStorage.getItem('astrovd_token') ||
        localStorage.getItem('astro_auth_token') ||
        null
      );
    }
    return null;
  }, []);

  const showNotification = (type: 'success' | 'error', text: string) => {
    setFeedbackMsg({ type, text });
    setTimeout(() => {
      setFeedbackMsg(null);
    }, 4000);
  };

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      const token = getAdminToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });

      if (statusFilter !== 'ALL') {
        params.append('status', statusFilter);
      }
      if (ratingFilter !== 'ALL') {
        params.append('rating', String(ratingFilter));
      }
      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }

      const res = await fetch(`${backendUrl}/api/content/reviews/admin?${params.toString()}`, {
        headers,
      });

      if (!res.ok) {
        // If 401/403 or 404, fallback gracefully to public reviews
        if (res.status === 401 || res.status === 403 || res.status === 404) {
          try {
            const pubRes = await fetch(`${backendUrl}/api/content/reviews/public`);
            if (pubRes.ok) {
              const pubData = await pubRes.json();
              const items = Array.isArray(pubData) ? pubData : [];
              setReviews(items);
              setTotalCount(items.length);
              setTotalPages(Math.ceil(items.length / pageSize) || 1);
              return;
            }
          } catch {
            // ignore fallback error
          }
          setReviews([]);
          return;
        }
        throw new Error(`Failed to load reviews (${res.status})`);
      }

      const data = await res.json();
      const items = Array.isArray(data) ? data : (data.reviews || []);
      setReviews(items);
      const count = typeof data.totalCount === 'number' ? data.totalCount : items.length;
      setTotalCount(count);
      setTotalPages(typeof data.totalPages === 'number' ? data.totalPages : Math.ceil(count / pageSize) || 1);
      setHasNextPage(typeof data.hasNextPage === 'boolean' ? data.hasNextPage : page < (data.totalPages || 1));
      setHasPreviousPage(typeof data.hasPreviousPage === 'boolean' ? data.hasPreviousPage : page > 1);
    } catch (err: any) {
      console.warn('Could not load admin reviews:', err?.message || err);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [backendUrl, getAdminToken, page, pageSize, statusFilter, ratingFilter, searchQuery]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  // Handle Publish / Unpublish Toggle
  const handleTogglePublish = async (review: ReviewItem) => {
    try {
      setActionLoadingId(review.id);
      const newStatus = review.status === 'PUBLISHED' ? 'PENDING' : 'PUBLISHED';
      const token = getAdminToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${backendUrl}/api/content/reviews/${review.id}/status`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        throw new Error(`Failed to update review status (${res.status})`);
      }

      const updated = await res.json();
      setReviews((prev) => prev.map((r) => (r.id === review.id ? updated : r)));

      // Dispatch event to inform live frontend components
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('astro_review_published'));
      }

      showNotification(
        'success',
        newStatus === 'PUBLISHED'
          ? `Review from "${review.userName}" is now PUBLISHED and live on the homepage!`
          : `Review from "${review.userName}" has been unpublished from public view.`
      );
    } catch (err: any) {
      console.error('Error toggling review publish:', err);
      showNotification('error', err.message || 'Failed to update review status.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Open custom delete modal
  const openDeleteModal = (review: ReviewItem) => {
    setReviewToDelete(review);
    setDeleteModalOpen(true);
  };

  // Confirm Delete Review (Replaces window.confirm)
  const handleConfirmDelete = async () => {
    if (!reviewToDelete) return;

    try {
      setDeleting(true);
      const token = getAdminToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${backendUrl}/api/content/reviews/${reviewToDelete.id}`, {
        method: 'DELETE',
        headers,
      });

      if (!res.ok) {
        throw new Error(`Failed to delete review (${res.status})`);
      }

      setReviews((prev) => prev.filter((r) => r.id !== reviewToDelete.id));
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem('astro_verified_reviews');
        } catch (e) {}
        window.dispatchEvent(new CustomEvent('astro_review_published'));
      }
      showNotification('success', `Review from "${reviewToDelete.userName}" deleted successfully.`);
      setDeleteModalOpen(false);
      setReviewToDelete(null);
    } catch (err: any) {
      console.error('Error deleting review:', err);
      showNotification('error', err.message || 'Failed to delete review.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Metrics Calculations
  const metrics = useMemo(() => {
    const total = reviews.length;
    const pending = reviews.filter((r) => r.status === 'PENDING').length;
    const published = reviews.filter((r) => r.status === 'PUBLISHED').length;
    const avgRating =
      total > 0
        ? (reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / total).toFixed(1)
        : '5.0';
    return { total, pending, published, avgRating };
  }, [reviews]);

  // Color generator for avatar initials
  const getAvatarColor = (name: string) => {
    const colors = [
      'from-amber-600 to-amber-800',
      'from-rose-600 to-rose-800',
      'from-emerald-600 to-emerald-800',
      'from-indigo-600 to-indigo-800',
      'from-teal-600 to-teal-800',
      'from-purple-600 to-purple-800',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  return (
    <div className="space-y-6 font-['Manrope',sans-serif] text-stone-800">
      
      {/* 1. Header Banner & Toast */}
      {feedbackMsg && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs sm:text-sm font-semibold shadow-xs animate-fadeIn ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-rose-50 text-rose-900 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4.5 h-4.5 text-rose-600 shrink-0" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-stone-400 hover:text-stone-700 ml-3 p-1 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Section Header (matching Catalog Design) */}
      <div className="space-y-3 pb-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FAF3E3] border border-[#E8D9B5] text-[#7A5915] text-[11px] font-semibold">
            <Sparkles className="w-3 h-3 text-[#9B7830]" />
            <span>Devotee Testimonials &amp; Moderation</span>
          </span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-stone-950 text-[10.5px] font-semibold">
            {metrics.total} {metrics.total === 1 ? 'Review' : 'Reviews'}
          </span>
        </div>

        <div className="space-y-1">
          <h2 className="text-[26px] sm:text-[28px] font-bold text-stone-950 font-serif tracking-tight leading-[1.2]">
            Client Reviews &amp; Ratings
          </h2>
          <p className="text-[13px] leading-[1.5] text-stone-500 font-normal line-clamp-3 md:line-clamp-none">
            Curate, approve, and showcase authentic devotee feedback from sacred consultations and rituals across the platform.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap pt-0.5">
          <button
            type="button"
            onClick={fetchReviews}
            disabled={loading}
            className="min-h-[44px] md:min-h-0 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shadow-2xs inline-flex items-center gap-1.5 active:scale-95"
            title="Refresh Reviews"
          >
            <RefreshCw className={`w-3.5 h-3.5 stroke-[2] ${loading ? 'animate-spin text-[#5B0D15]' : 'text-stone-600'}`} />
            <span>{loading ? 'Refreshing...' : 'Refresh List'}</span>
          </button>
        </div>
      </div>

      {/* 3. Top Summary Metric Cards */}
      <div className="grid grid-cols-1 min-[340px]:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* Total Reviews */}
        <div className="bg-[#FFFDF9] p-3 sm:p-5 rounded-[14px] md:rounded-2xl border border-stone-200/80 shadow-2xs hover:border-stone-300 transition-colors min-h-[96px] md:min-h-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-500">Total Reviews</span>
            <span className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-amber-50 text-amber-800 border border-amber-100 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4 md:w-4.5 md:h-4.5" />
            </span>
          </div>
          <div className="mt-2 md:mt-2.5 text-[28px] md:text-3xl font-extrabold text-stone-900 leading-none md:leading-normal">{metrics.total}</div>
          <p className="text-[11px] text-stone-400 mt-1 line-clamp-2">Submitted by devotees</p>
        </div>

        {/* Pending Moderation */}
        <div className="bg-[#FFFDF9] p-3 sm:p-5 rounded-[14px] md:rounded-2xl border border-stone-200/80 shadow-2xs hover:border-amber-300 transition-colors min-h-[96px] md:min-h-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-500">Pending Approval</span>
            <span className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-amber-100/80 text-amber-900 border border-amber-200 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 md:w-4.5 md:h-4.5" />
            </span>
          </div>
          <div className="mt-2 md:mt-2.5 flex items-baseline gap-1.5 md:gap-2 flex-wrap">
            <span className="text-[28px] md:text-3xl font-extrabold text-amber-900 leading-none md:leading-normal">{metrics.pending}</span>
            {metrics.pending > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-100 text-amber-900 border border-amber-300 animate-pulse">
                Needs Review
              </span>
            )}
          </div>
          <p className="text-[11px] text-stone-400 mt-1 line-clamp-2">Awaiting admin publication</p>
        </div>

        {/* Published Live */}
        <div className="bg-[#FFFDF9] p-3 sm:p-5 rounded-[14px] md:rounded-2xl border border-stone-200/80 shadow-2xs hover:border-emerald-300 transition-colors min-h-[96px] md:min-h-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-500">Published Live</span>
            <span className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-100 flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4 md:w-4.5 md:h-4.5" />
            </span>
          </div>
          <div className="mt-2 md:mt-2.5 text-[28px] md:text-3xl font-extrabold text-emerald-700 leading-none md:leading-normal">{metrics.published}</div>
          <p className="text-[11px] text-stone-400 mt-1 line-clamp-2">Active on public website</p>
        </div>

        {/* Average Rating */}
        <div className="bg-[#FFFDF9] p-3 sm:p-5 rounded-[14px] md:rounded-2xl border border-stone-200/80 shadow-2xs hover:border-amber-300 transition-colors min-h-[96px] md:min-h-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-500">Average Rating</span>
            <span className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 md:w-4.5 md:h-4.5 fill-amber-500 text-amber-500" />
            </span>
          </div>
          <div className="mt-2 md:mt-2.5 flex items-center gap-1.5 md:gap-2 flex-wrap">
            <span className="text-[28px] md:text-3xl font-extrabold text-stone-900 leading-none md:leading-normal">{metrics.avgRating}</span>
            <div className="flex items-center">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="w-3 h-3 md:w-3.5 md:h-3.5 fill-amber-400 text-amber-400" />
              ))}
            </div>
          </div>
          <p className="text-[11px] text-stone-400 mt-1 line-clamp-2">Devotee satisfaction score</p>
        </div>
      </div>

      {/* 4. Filter & Search Controls */}
      <div className="bg-[#FFFDF9] p-3 md:p-5 rounded-2xl border border-stone-200/90 shadow-2xs space-y-2.5 md:space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 md:gap-3">
          
          {/* Status Segment Tabs */}
          <div className="grid grid-cols-3 md:flex items-center gap-1 bg-stone-100/90 p-1 rounded-xl w-full md:w-auto">
            <button
              type="button"
              onClick={() => { setStatusFilter('ALL'); setPage(1); }}
              className={`min-h-[44px] md:min-h-0 px-2 md:px-3.5 py-1.5 rounded-lg text-[12px] min-[360px]:text-[13px] md:text-xs font-bold transition-all cursor-pointer flex items-center justify-center whitespace-nowrap ${
                statusFilter === 'ALL'
                  ? 'bg-[#FFFDF9] text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              All ({metrics.total})
            </button>
            <button
              type="button"
              onClick={() => { setStatusFilter('PENDING'); setPage(1); }}
              className={`min-h-[44px] md:min-h-0 px-2 md:px-3.5 py-1.5 rounded-lg text-[12px] min-[360px]:text-[13px] md:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 md:gap-1.5 whitespace-nowrap ${
                statusFilter === 'PENDING'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <span>Pending</span>
              {metrics.pending > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    statusFilter === 'PENDING'
                      ? 'bg-amber-800 text-amber-100'
                      : 'bg-amber-200 text-amber-900'
                  }`}
                >
                  {metrics.pending}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => { setStatusFilter('PUBLISHED'); setPage(1); }}
              className={`min-h-[44px] md:min-h-0 px-2 md:px-3.5 py-1.5 rounded-lg text-[12px] min-[360px]:text-[13px] md:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 md:gap-1.5 whitespace-nowrap ${
                statusFilter === 'PUBLISHED'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <span>Published</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  statusFilter === 'PUBLISHED'
                    ? 'bg-emerald-800 text-emerald-100'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {metrics.published}
              </span>
            </button>
          </div>

          {/* Search & Star Rating Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 max-w-lg md:ml-auto">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by devotee, service, or keywords..."
                className="w-full min-h-[44px] md:min-h-0 pl-9 pr-8 py-2 bg-stone-50 border border-stone-200 rounded-xl text-[16px] md:text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-amber-400 focus:bg-[#FFFDF9] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1 cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={ratingFilter}
              onChange={(e) => {
                setRatingFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value));
                setPage(1);
              }}
              className="w-full sm:w-auto min-h-[44px] md:min-h-0 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-[16px] md:text-sm font-semibold text-stone-700 focus:outline-none focus:border-amber-400 cursor-pointer shrink-0"
            >
              <option value="ALL">All Ratings</option>
              <option value="5">⭐⭐⭐⭐⭐ (5 Stars)</option>
              <option value="4">⭐⭐⭐⭐ (4 Stars)</option>
              <option value="3">⭐⭐⭐ (3 Stars)</option>
              <option value="2">⭐⭐ (2 Stars)</option>
              <option value="1">⭐ (1 Star)</option>
            </select>
          </div>

        </div>
      </div>

      {/* 5. Reviews List Section */}
      {loading ? (
        <div className="bg-[#FFFDF9] rounded-3xl border border-stone-200/90 p-12 text-center space-y-3">
          <RefreshCw className="w-7 h-7 animate-spin text-amber-700 mx-auto" />
          <h4 className="text-sm font-bold text-stone-800">Loading Devotee Reviews...</h4>
          <p className="text-xs text-stone-400">Fetching verified feedback from the database</p>
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-3xl border border-stone-200/90 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-800 mx-auto">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-stone-800">No Reviews Found</h4>
          <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto leading-relaxed">
            {searchQuery || statusFilter !== 'ALL' || ratingFilter !== 'ALL'
              ? 'No reviews match your selected filter criteria. Try adjusting or clearing your filters.'
              : 'Completed consultations will receive review prompts and submitted feedback will appear here for admin moderation.'}
          </p>
          {(searchQuery || statusFilter !== 'ALL' || ratingFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
                setRatingFilter('ALL');
                setPage(1);
              }}
              className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs cursor-pointer transition-colors"
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => {
            const isPending = r.status === 'PENDING';
            const isPublished = r.status === 'PUBLISHED';
            const isActionLoading = actionLoadingId === r.id;
            const initials = r.userName
              .split(' ')
              .map((n) => n[0])
              .join('')
              .toUpperCase()
              .slice(0, 2);

            return (
              <div
                key={r.id}
                className={`bg-[#FFFDF9] rounded-3xl border transition-all p-5 sm:p-6 shadow-2xs hover:shadow-xs ${
                  isPending
                    ? 'border-amber-300/80 bg-gradient-to-r from-amber-50/25 via-white to-white'
                    : 'border-stone-200/90 hover:border-stone-300'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                  
                  {/* Left Column: Devotee & Review Details */}
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    
                    {/* Devotee Avatar */}
                    <div
                      className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br ${getAvatarColor(
                        r.userName
                      )} text-white font-bold text-sm sm:text-base flex items-center justify-center shrink-0 shadow-xs`}
                    >
                      {initials || <User className="w-5 h-5" />}
                    </div>

                    <div className="space-y-2.5 flex-1 min-w-0">
                      
                      {/* Name, Verified Badge, Location & Booking Reference */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-stone-900 text-base">
                          {r.userName}
                        </span>

                        {r.isVerifiedClient && (
                          <span
                            title="Verified Consultation Client"
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Verified Devotee</span>
                          </span>
                        )}

                        {(r.city || r.country) && (
                          <span className="inline-flex items-center gap-1 text-xs text-stone-400">
                            <MapPin className="w-3 h-3 text-stone-400" />
                            <span>
                              {r.city}
                              {r.city && r.country ? `, ` : ''}
                              {r.country}
                            </span>
                          </span>
                        )}

                        {r.bookingId && (
                          <div className="flex items-center gap-1 font-mono text-[11px] text-stone-500 bg-stone-50 px-2 py-0.5 rounded-lg border border-stone-200">
                            <span>#{r.bookingId.length > 8 ? r.bookingId.slice(-6).toUpperCase() : r.bookingId.toUpperCase()}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(r.bookingId!, r.id)}
                              className="text-stone-400 hover:text-stone-700 cursor-pointer ml-0.5"
                              title="Copy full booking reference"
                            >
                              {copiedId === r.id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Service & Rating Row */}
                      <div className="flex items-center gap-3 text-xs flex-wrap">
                        
                        {/* Service Tag */}
                        <span className="inline-flex items-center gap-1 text-[#64143B] font-semibold bg-[#FFF3DF] border border-[#E9BD83] px-2.5 py-1 rounded-full text-xs">
                          <Sparkles className="w-3 h-3 text-[#64143B]" />
                          <span>{r.serviceName}</span>
                        </span>

                        {/* Star Rating */}
                        <div className="flex items-center gap-1 bg-amber-50/80 border border-amber-200/80 px-2.5 py-1 rounded-full">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-3.5 h-3.5 ${
                                  star <= (Number(r.rating) || 5)
                                    ? 'text-amber-500 fill-amber-500'
                                    : 'text-stone-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-bold text-amber-900 ml-1">
                            {r.rating}.0
                          </span>
                        </div>

                        {/* Created Date */}
                        <span className="text-stone-400 text-xs flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-stone-400" />
                          <span>
                            {r.createdAt
                              ? new Date(r.createdAt).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : 'Recent'}
                          </span>
                        </span>
                      </div>

                      {/* Review Text Block */}
                      <div className="relative rounded-2xl bg-stone-50/80 border border-stone-200/70 p-3.5 sm:p-4 mt-2">
                        <Quote className="w-4 h-4 text-stone-300 absolute top-3 left-3 -scale-x-100 pointer-events-none" />
                        <p className="text-xs sm:text-[13.5px] text-stone-700 leading-relaxed font-normal pl-4 italic">
                          &ldquo;{r.review}&rdquo;
                        </p>
                      </div>

                      {/* Contact Info if available */}
                      {(r.userEmail || r.userPhone) && (
                        <div className="text-[11px] text-stone-400 flex items-center gap-3 pt-0.5">
                          {r.userEmail && <span>Email: {r.userEmail}</span>}
                          {r.userPhone && <span>Mobile: {r.userPhone}</span>}
                        </div>
                      )}

                    </div>
                  </div>

                  {/* Right Column: Status & Publishing Controls */}
                  <div className="shrink-0 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-stone-100">
                    
                    {/* Status Badge */}
                    <div>
                      {isPublished ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-2xs">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span>Published Live</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300 shadow-2xs">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                          <span>Pending Approval</span>
                        </span>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      {isPending ? (
                        <button
                          type="button"
                          disabled={isActionLoading}
                          onClick={() => handleTogglePublish(r)}
                          className="flex-1 sm:flex-none min-h-[44px] md:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs shadow-xs hover:shadow transition-all cursor-pointer disabled:opacity-50"
                          title="Publish this review to the public website"
                        >
                          {isActionLoading ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          <span>Publish to Website</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isActionLoading}
                          onClick={() => handleTogglePublish(r)}
                          className="flex-1 sm:flex-none min-h-[44px] md:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-amber-50 text-stone-700 hover:text-amber-900 font-semibold text-xs border border-stone-200 hover:border-amber-200 transition-colors cursor-pointer disabled:opacity-50"
                          title="Unpublish this review from the public website"
                        >
                          {isActionLoading ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-amber-700" />
                          )}
                          <span>Unpublish</span>
                        </button>
                      )}

                      {/* Delete Button (Triggers custom modal, NO browser alert) */}
                      <button
                        type="button"
                        disabled={isActionLoading}
                        onClick={() => openDeleteModal(r)}
                        className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 border border-stone-200 hover:border-rose-200 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center shrink-0"
                        title="Delete Review"
                        aria-label="Delete review"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 6. Pagination Controls */}
      {totalPages > 1 && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FFFDF9] border border-stone-200/90 shadow-2xs flex items-center justify-between text-xs sm:text-sm">
          <span className="text-stone-500 font-medium">
            Page <strong className="text-stone-800 font-bold">{page}</strong> of <strong className="text-stone-800 font-bold">{totalPages}</strong> ({totalCount} total reviews)
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || !hasPreviousPage || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[44px] md:min-h-0 px-3 py-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 cursor-pointer font-semibold flex items-center gap-1 transition-colors"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Previous</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages || !hasNextPage || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[44px] md:min-h-0 px-3 py-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 cursor-pointer font-semibold flex items-center gap-1 transition-colors"
              title="Next Page"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 7. CUSTOM DELETE CONFIRMATION MODAL (Eliminates browser window.confirm "localhost says") */}
      {deleteModalOpen && reviewToDelete && (
        <div
          data-lenis-prevent="true"
          onClick={() => {
            if (!deleting) setDeleteModalOpen(false);
          }}
          className="fixed inset-0 z-[1000] md:z-[100] flex items-end md:items-center justify-center p-0 md:p-4 bg-stone-900/65 backdrop-blur-xs animate-fadeIn"
        >
          <div
            data-lenis-prevent="true"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-t-[20px] rounded-b-none md:rounded-3xl bg-[#FFFDF9] border border-stone-200 shadow-2xl p-6 pb-[calc(24px+env(safe-area-inset-bottom))] md:p-6 text-center font-['Manrope',sans-serif] space-y-4 animate-scaleUp"
          >
            {/* Close button */}
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Warning Icon */}
            <div className="w-13 h-13 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-2xs">
              <Trash2 className="w-6 h-6 stroke-[2.2]" />
            </div>

            {/* Title & Warning message */}
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-stone-900">
                Delete Devotee Review?
              </h3>
              <p className="text-xs sm:text-[13px] text-stone-500">
                Are you sure you want to permanently delete this review? This action cannot be undone.
              </p>
            </div>

            {/* Review Preview Snippet */}
            <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 text-left space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-stone-900 truncate">{reviewToDelete.userName}</span>
                <span className="font-bold text-amber-700 shrink-0">{reviewToDelete.rating} ⭐</span>
              </div>
              <div className="text-[11px] text-[#64143B] font-semibold truncate">
                {reviewToDelete.serviceName}
              </div>
              <p className="text-xs text-stone-600 line-clamp-2 italic pt-0.5">
                &ldquo;{reviewToDelete.review}&rdquo;
              </p>
            </div>

            {/* Actions: Yes or No */}
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteModalOpen(false)}
                className="w-1/2 min-h-[48px] md:min-h-0 py-2.5 px-4 rounded-xl border border-stone-300 bg-[#FFFDF9] hover:bg-stone-50 text-stone-700 font-semibold text-xs sm:text-sm transition-all cursor-pointer disabled:opacity-50"
              >
                No, Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="w-1/2 min-h-[48px] md:min-h-0 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
