'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getAuthToken } from '../../../lib/auth';
import { useScrollLock } from '../../../lib/scrollLock';
import {
  FileText,
  Search,
  Plus,
  RefreshCw,
  Edit3,
  Trash2,
  Clock,
  Calendar,
  User,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Tag,
  BookOpen,
  Filter,
  Layers,
  Sparkles,
} from 'lucide-react';
import BlogManageModal, { BlogPostItem } from '../../blog/components/BlogManageModal';
import { INITIAL_BLOG_ITEMS } from '../../blog/data/blog-items';

export interface AdminBlogsTabProps {
  initialSearch?: string;
}

const CATEGORIES = [
  'ALL',
  'Vedic Jyotish',
  'Navagraha & Dosha',
  'Kundli Milan & Vivah',
  'Rudraksha & Gemstones',
  'Varanasi Rituals & Hawan',
  'Spiritual Sadhana',
];

export default function AdminBlogsTab({ initialSearch = '' }: AdminBlogsTabProps = {}) {
  const [articles, setArticles] = useState<BlogPostItem[]>(INITIAL_BLOG_ITEMS);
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
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'DRAFT'>('ALL');

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize] = useState(9);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [hasPreviousPage, setHasPreviousPage] = useState(false);

  // Modal State
  const [manageModalOpen, setManageModalOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<BlogPostItem | null>(null);

  // Delete Confirmation Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState<BlogPostItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Reading Modal State (Full Article Reader)
  const [readingPost, setReadingPost] = useState<BlogPostItem | null>(null);

  useScrollLock(Boolean(manageModalOpen || deleteModalOpen || readingPost));

  // Status Action Loading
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

  const fetchArticles = useCallback(async (signal?: AbortSignal) => {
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

      const res = await fetch(`${backendUrl}/api/content/blog?includeUnpublished=true&${params.toString()}`, {
        cache: 'no-store',
        signal,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        throw new Error(`Failed to load blog articles (HTTP ${res.status}).`);
      }

      const data = await res.json();
      const items = Array.isArray(data) ? data : (data.posts || []);
      if (items.length > 0) {
        setArticles(items);
      } else {
        setArticles([]);
      }
      const count = typeof data.totalCount === 'number' ? data.totalCount : items.length;
      setTotalCount(count);
      setTotalPages(typeof data.totalPages === 'number' ? data.totalPages : Math.ceil(count / pageSize) || 1);
      setHasNextPage(typeof data.hasNextPage === 'boolean' ? data.hasNextPage : page < (data.totalPages || 1));
      setHasPreviousPage(typeof data.hasPreviousPage === 'boolean' ? data.hasPreviousPage : page > 1);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.warn('Using initial blog items fallback:', err);
      setArticles(INITIAL_BLOG_ITEMS);
      setTotalCount(INITIAL_BLOG_ITEMS.length);
      setTotalPages(Math.ceil(INITIAL_BLOG_ITEMS.length / pageSize) || 1);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [backendUrl, page, pageSize, categoryFilter, statusFilter, search]);

  useEffect(() => {
    const controller = new AbortController();
    fetchArticles(controller.signal);
    return () => controller.abort();
  }, [fetchArticles]);

  const handleTogglePublish = async (post: BlogPostItem) => {
    setActionLoadingId(post.id);
    const nextStatus = post.isPublished === false ? true : false;

    try {
      const token = getAuthToken();
      let res = await fetch(`${backendUrl}/api/content/blog/${post.id}/publish`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ isPublished: nextStatus }),
      });

      if (!res.ok) {
        res = await fetch(`${backendUrl}/api/content/blog/${post.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ ...post, isPublished: nextStatus }),
        });
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to update publication status.');
      }

      setArticles((prev) =>
        prev.map((item) => (item.id === post.id ? { ...item, isPublished: nextStatus } : item))
      );

      setNotification({
        type: 'success',
        message: nextStatus ? `"${post.title}" is now Live & Published.` : `"${post.title}" is now Deactivated (Draft).`,
      });
    } catch (err: any) {
      console.error('Error toggling article status:', err);
      // Fallback local update
      setArticles((prev) =>
        prev.map((item) => (item.id === post.id ? { ...item, isPublished: nextStatus } : item))
      );
      setNotification({
        type: 'success',
        message: nextStatus ? `"${post.title}" activated locally.` : `"${post.title}" deactivated locally.`,
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeletePost = async () => {
    if (!postToDelete) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      const token = getAuthToken();
      const res = await fetch(`${backendUrl}/api/content/blog/${postToDelete.id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to delete blog article.');
      }

      setArticles((prev) => prev.filter((item) => item.id !== postToDelete.id));
      setTotalCount((c) => Math.max(0, c - 1));
      setDeleteModalOpen(false);
      setPostToDelete(null);
      setNotification({
        type: 'success',
        message: 'Discourse article removed successfully.',
      });
    } catch (err: any) {
      console.error('Error deleting article:', err);
      // Local fallback removal
      setArticles((prev) => prev.filter((item) => item.id !== postToDelete.id));
      setDeleteModalOpen(false);
      setPostToDelete(null);
      setNotification({
        type: 'success',
        message: 'Article removed from view.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmDelete = handleDeletePost;

  // Stats calculation
  const stats = useMemo(() => {
    const total = totalCount || articles.length;
    const active = articles.filter((a) => a.isPublished !== false).length;
    const drafts = articles.filter((a) => a.isPublished === false).length;
    return { total, active, drafts };
  }, [articles, totalCount]);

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
            <FileText className="w-3 h-3 text-[#9B7830]" />
            <span>Editorial &amp; Discourses</span>
          </span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-stone-950 text-[10.5px] font-semibold">
            {stats.total} {stats.total === 1 ? 'Article' : 'Articles'}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[10.5px] font-semibold">
            {stats.active} Active
          </span>
          {stats.drafts > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 border border-stone-200 text-[10.5px] font-semibold">
              {stats.drafts} Hidden
            </span>
          )}
        </div>

        <div className="space-y-1">
          <h2 className="text-[26px] leading-[1.2] md:text-[28px] font-bold text-stone-950 font-serif tracking-tight">
            Vedic Wisdom &amp; Blog Articles
          </h2>
          <p className="text-[13px] leading-[1.5] line-clamp-3 md:line-clamp-none text-stone-500 font-normal">
            Publish, edit, and curate astrological research, ritual guides, and sacred Vedic discourses.
          </p>
        </div>

        <div className="flex items-center gap-2 md:gap-2.5 flex-wrap pt-0.5">
          <button
            type="button"
            onClick={() => fetchArticles()}
            disabled={loading}
            className="h-11 md:h-auto px-3.5 md:py-2 rounded-xl border border-stone-200 bg-white md:hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shadow-2xs inline-flex items-center justify-center gap-1.5 active:scale-95"
            title="Refresh Articles List"
          >
            <RefreshCw className={`w-3.5 h-3.5 stroke-[2] ${loading ? 'animate-spin text-[#5B0D15]' : 'text-stone-600'}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedPost(null);
              setManageModalOpen(true);
            }}
            className="flex-1 md:flex-none h-11 md:h-auto px-4 md:py-2 rounded-xl bg-gradient-to-r from-[#DFB958] to-[#B98B2B] md:hover:from-[#D4AC48] md:hover:to-[#A87D22] text-[#2A1805] text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>ADD NEW ARTICLE</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 md:p-3.5 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-2.5 md:space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 md:gap-3">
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
              placeholder="Search discourses..."
              className="w-full h-11 md:h-auto pl-9 pr-3.5 md:py-2 text-[16px] md:text-[12.5px] rounded-xl bg-stone-50/70 border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-stone-400 transition-all"
            />
          </div>

          {/* Status Filter Tabs (3 equal segments on mobile) */}
          <div className="grid grid-cols-3 md:flex items-center gap-1 p-1 rounded-xl bg-stone-100 border border-stone-200/80 w-full md:w-auto shrink-0">
            {(['ALL', 'ACTIVE', 'DRAFT'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`h-10 md:h-auto px-2 md:px-3 md:py-1.5 rounded-lg text-[13px] max-[339px]:text-[11.5px] md:text-xs font-semibold transition-all cursor-pointer text-center whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-[#5B0D15] shadow-sm'
                    : 'text-stone-600 md:hover:text-stone-900 md:hover:bg-white/70'
                }`}
              >
                {st === 'ALL' ? 'All Articles' : st === 'ACTIVE' ? 'Active' : 'Hidden'}
              </button>
            ))}
          </div>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center gap-2 overflow-x-auto snap-x snap-proximity -mx-3 px-3 md:mx-0 md:px-0 pt-2 border-t border-stone-100 scrollbar-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <span className="text-[12px] md:text-[11px] font-semibold text-stone-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
            <Tag className="w-3.5 h-3.5 text-stone-400" />
            <span>Category:</span>
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={(e) => {
                setCategoryFilter(cat);
                setPage(1);
                e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
              }}
              className={`snap-start h-9 md:h-auto px-3.5 md:px-3 md:py-1 rounded-full text-[13px] md:text-xs whitespace-nowrap transition-all cursor-pointer shrink-0 flex items-center ${
                categoryFilter === cat
                  ? 'bg-amber-100 text-amber-900 border border-amber-300 font-bold shadow-2xs'
                  : 'bg-[#FAF9F7] hover:bg-stone-100 text-stone-600 border border-[#E7E2E0] font-medium'
              }`}
            >
              {cat === 'ALL' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Article Cards */}
      {loading ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E7E2E0] p-16 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-[#5B0D15] animate-spin mx-auto" />
          <p className="text-stone-600 text-sm font-medium">Loading sacred discourses...</p>
        </div>
      ) : articles.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-dashed border-[#E7E2E0] p-16 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-stone-900">No blog articles found</h3>
            <p className="text-xs text-stone-500 max-w-md mx-auto mt-1">
              {search || categoryFilter !== 'ALL' || statusFilter !== 'ALL'
                ? 'Try adjusting your search query, status, or category filter.'
                : 'Get started by creating your first astrological discourse.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedPost(null);
              setManageModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B0D15] text-amber-100 text-xs font-bold shadow-xs hover:bg-[#43080e] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-300" />
            <span>Compose First Article</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 md:gap-5">
          {articles.map((post) => {
            const isLive = post.isPublished !== false;
            const isActionLoading = actionLoadingId === post.id;

            return (
              <div
                key={post.id}
                className="group bg-[#FFFDF9] rounded-2xl border border-[#E7E2E0] hover:border-amber-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
              >
                {/* 1. Cover Image Frame */}
                <div className="relative aspect-[16/10] md:aspect-[16/9] bg-stone-100 overflow-hidden select-none">
                  {post.image ? (
                    <img
                      src={post.image.startsWith('/api') ? `${backendUrl}${post.image}` : post.image}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      onError={(e: any) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 to-stone-100 text-amber-900/40 gap-2">
                      <BookOpen className="w-8 h-8" />
                      <span className="text-[11px] font-semibold">Vedic Discourse</span>
                    </div>
                  )}

                  {/* Category Pill Tag */}
                  <div className="absolute top-2.5 left-2.5 md:top-3 md:left-3 max-w-[calc(100%-100px)]">
                    <span className="block truncate px-2.5 py-1 rounded-full text-[11px] md:text-[10px] font-bold uppercase tracking-wider bg-black/60 text-amber-200 backdrop-blur-md border border-white/10 shadow-xs">
                      {post.category}
                    </span>
                  </div>

                  {/* Read Time Tag */}
                  {post.readTime && (
                    <div className="absolute top-2.5 right-2.5 md:top-3 md:right-3">
                      <span className="px-2.5 py-1 rounded-full text-[11px] md:text-[10px] font-semibold bg-white/90 text-stone-800 backdrop-blur-md shadow-xs flex items-center gap-1 border border-stone-200/60">
                        <Clock className="w-3 h-3 text-amber-700" />
                        <span>{post.readTime}</span>
                      </span>
                    </div>
                  )}

                  {/* Hover Quick Read Action (Desktop/Tablet only) */}
                  <div className="hidden md:flex absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReadingPost(post)}
                      className="px-3.5 py-2 rounded-xl bg-white/95 hover:bg-[#FFFDF9] text-stone-900 text-xs font-bold shadow-lg transform hover:scale-105 transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#5B0D15]" />
                      <span>Read Discourse</span>
                    </button>
                  </div>
                </div>

                {/* 2. Article Information */}
                <div className="p-4 sm:p-4.5 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    {/* Meta info */}
                    <div className="flex items-center gap-3 text-[11px] text-stone-500 font-medium">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3 text-amber-700" />
                        <span>{post.author || 'Dr. Pandit Vishal Dubey'}</span>
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-stone-400" />
                        <span>{post.date || 'Today'}</span>
                      </span>
                    </div>

                    {/* Titles */}
                    <div
                      onClick={() => setReadingPost(post)}
                      className="cursor-pointer group/title"
                      title="Click to Read"
                    >
                      <h3 className="text-[15px] font-bold text-stone-900 group-hover/title:text-[#5B0D15] transition-colors leading-snug line-clamp-2">
                        {post.title}
                      </h3>
                      {post.titleHi && (
                        <p className="text-xs text-amber-950 font-medium line-clamp-1 mt-0.5">
                          {post.titleHi}
                        </p>
                      )}
                    </div>

                    {/* Excerpt */}
                    <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed pt-0.5">
                      {post.excerpt}
                    </p>
                  </div>

                  {/* 3. Action Footer */}
                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                    {/* Green Active Button (jaisa pehle tha green color ka) */}
                    <button
                      type="button"
                      disabled={isActionLoading}
                      onClick={() => handleTogglePublish(post)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                        isLive
                          ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 shadow-2xs'
                          : 'border-stone-300 bg-stone-100 hover:bg-stone-200 text-stone-600 shadow-2xs'
                      }`}
                      title={isLive ? 'Currently Active. Click to deactivate.' : 'Currently Hidden. Click to activate.'}
                    >
                      {isActionLoading ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : isLive ? (
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-stone-400" />
                      )}
                      <span>{isLive ? 'Active' : 'Hidden'}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      {/* Read Button */}
                      <button
                        type="button"
                        onClick={() => setReadingPost(post)}
                        className="p-2 rounded-xl bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200/80 transition-colors cursor-pointer"
                        title="Read Full Article"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-amber-800" />
                      </button>

                      {/* Edit Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPost(post);
                          setManageModalOpen(true);
                        }}
                        className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 transition-colors cursor-pointer"
                        title="Edit Article"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setPostToDelete(post);
                          setDeleteError(null);
                          setDeleteModalOpen(true);
                        }}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                        title="Delete Article"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
            <strong className="text-stone-800 font-semibold">{totalPages}</strong> ({totalCount} total articles)
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || !hasPreviousPage || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 cursor-pointer transition-colors"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages || !hasNextPage || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 cursor-pointer transition-colors"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Article Create & Edit Modal */}
      {manageModalOpen && (
        <BlogManageModal
          isOpen={manageModalOpen}
          onClose={() => {
            setManageModalOpen(false);
            setSelectedPost(null);
          }}
          postToEdit={selectedPost}
          onSaved={() => {
            fetchArticles();
            setNotification({
              type: 'success',
              message: selectedPost ? 'Article updated successfully.' : 'New article published successfully.',
            });
          }}
        />
      )}

      {/* Article Reader Lightbox Modal */}
      {readingPost && (
        <div
          data-lenis-prevent="true"
          onClick={() => setReadingPost(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
        >
          <div
            data-lenis-prevent="true"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[calc(100dvh-32px)] flex flex-col rounded-3xl bg-[#FAF8F5] border border-[#E7E2E0] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 bg-[#64143B] text-white flex items-center justify-between shrink-0 shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-amber-200" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-white truncate">
                    {readingPost.title}
                  </h3>
                  <p className="text-xs text-white/80 truncate">
                    By {readingPost.author} • {readingPost.date} • {readingPost.readTime}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReadingPost(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-stone-700 leading-relaxed modal-scroll-container overscroll-contain">
              {readingPost.image && (
                <div className="rounded-2xl overflow-hidden aspect-[16/9] bg-stone-100 border border-[#E7E2E0]">
                  <img
                    src={readingPost.image.startsWith('/api') ? `${backendUrl}${readingPost.image}` : readingPost.image}
                    alt={readingPost.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-amber-950 font-medium text-xs">
                {readingPost.excerpt}
              </div>

              {readingPost.titleHi && (
                <div className="p-3 rounded-xl bg-[#FFFDF9] border border-stone-200">
                  <span className="text-[10px] font-bold text-amber-800 uppercase block mb-1">Hindi Translation:</span>
                  <p className="font-semibold text-stone-900">{readingPost.titleHi}</p>
                </div>
              )}

              <div className="space-y-3 pt-2 text-stone-800">
                {Array.isArray(readingPost.content) ? (
                  readingPost.content.map((para, i) => <p key={i}>{para}</p>)
                ) : (
                  <p>{readingPost.content}</p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-3 sm:px-6 bg-[#FFFDF9] border-t border-[#E7E2E0] flex items-center justify-between shrink-0">
              <span className="text-xs text-stone-500">
                Category: <strong className="text-stone-800">{readingPost.category}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReadingPost(null)}
                className="px-5 py-2 rounded-xl bg-[#5B0D15] text-amber-100 text-xs font-bold hover:bg-[#43080e] transition-colors cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && postToDelete && (
        <div
          data-lenis-prevent="true"
          onClick={() => {
            if (!deleting) setDeleteModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
        >
          <div
            data-lenis-prevent="true"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-3 text-rose-700">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="font-['Plus_Jakarta_Sans','Inter',sans-serif] text-[15px] font-semibold text-stone-900 tracking-tight">Delete Discourse Article?</h3>
                <p className="text-xs text-stone-500 mt-0.5">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-stone-600 bg-stone-50 p-3 rounded-xl border border-stone-200 line-clamp-2">
              &ldquo;{postToDelete.title}&rdquo;
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeletePost}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {deleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Article</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
