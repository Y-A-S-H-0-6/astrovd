'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { getAuthToken } from '../../../lib/auth';
import { useSocketEvent } from '../../../context/SocketContext';
import {
  Package,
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
  Sparkles,
  Tag,
  ShieldAlert,
  ExternalLink,
} from 'lucide-react';
import ProductFormModal, { ProductFormData } from './ProductFormModal';
import { resolveProductImage } from '../../dashboard/utils';

interface ProductItem {
  id: string;
  slug: string;
  name: string;
  nameHi?: string;
  tag?: string;
  tagHi?: string;
  desc: string;
  descHi?: string;
  image: string;
  category: string;
  categoryLabel?: string;
  price: number;
  priceFormatted?: string;
  originalPrice?: number;
  originalPriceFormatted?: string;
  discountPercent?: number;
  planet?: string;
  chakra?: string;
  mantra?: string;
  beadSize?: string;
  inStock: boolean;
  stock: number;
  isFeatured?: boolean;
  sizeVariants?: Array<{
    id: string;
    label: string;
    price: number;
    originalPrice?: number;
    subtitle: string;
    spec?: string;
  }>;
  certificate?: {
    imageUrl: string;
    thumbUrl?: string;
    labName: string;
    labCity?: string;
    reportNo: string;
    itemName?: string;
    verifyUrl?: string;
  };
}

export interface AdminProductsTabProps {
  ordersList?: any[];
  ordersLoading?: boolean;
  orderTotalCount?: number;
  fetchOrdersList?: (p: number) => void;
  onSelectOrder?: (order: any) => void;
  initialSearch?: string;
  onEditorOpenChange?: (open: boolean) => void;
}

export default function AdminProductsTab({
  ordersList = [],
  ordersLoading = false,
  orderTotalCount = 0,
  fetchOrdersList,
  onSelectOrder,
  initialSearch = '',
  onEditorOpenChange,
}: AdminProductsTabProps = {}) {
  // Catalogue State
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search for Catalogue
  const [search, setSearch] = useState(initialSearch);

  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearch(initialSearch);
      setPage(1);
    }
  }, [initialSearch]);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [stockFilter, setStockFilter] = useState('ALL');
  const [categories, setCategories] = useState<Array<{ id: string; labelEn: string; labelHi?: string; label?: string; count?: number }>>([
    { id: 'vastu', labelEn: 'Vastu Products', labelHi: 'वास्तु उत्पाद' },
    { id: 'navgraha', labelEn: 'Navgraha', labelHi: 'नवग्रह' },
    { id: 'malas', labelEn: 'Malas', labelHi: 'मालाएं' },
    { id: 'bracelets', labelEn: 'Bracelets', labelHi: 'ब्रेसलेट' },
    { id: 'gemstones', labelEn: 'Gemstones', labelHi: 'रत्न' },
    { id: 'trees', labelEn: 'Crystal Trees & Decor', labelHi: 'क्रिस्टल ट्री व गृह सज्जा' },
    { id: 'yantras', labelEn: 'Yantras & Kawach', labelHi: 'सिद्ध यंत्र एवं कवच' },
    { id: 'rudraksha', labelEn: 'Sacred Rudraksha', labelHi: 'सिद्ध रुद्राक्ष' },
    { id: 'dhyan', labelEn: 'Dhyan & Pooja Essentials', labelHi: 'ध्यान एवं पूजा सामग्री' },
  ]);

  // Pagination for Catalogue
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modal State
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);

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
  const [productToDelete, setProductToDelete] = useState<ProductItem | null>(null);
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

  const fetchProducts = useCallback(async (signal?: AbortSignal) => {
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
      if (stockFilter !== 'ALL') {
        params.append('inStock', stockFilter === 'IN_STOCK' ? 'true' : 'false');
      }
      if (search.trim()) {
        params.append('search', search.trim());
      }

      const res = await fetch(`${backendUrl}/api/admin/products?${params.toString()}`, {
        cache: 'no-store',
        signal,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error('You do not have administrative authorization to view products.');
        }
        throw new Error(`Failed to load store products catalogue (HTTP ${res.status}).`);
      }

      const data = await res.json();
      setProducts(data.products || []);
      const count = typeof data.totalCount === 'number' ? data.totalCount : (data.totalRecords || 0);
      setTotalCount(count);
      setTotalPages(typeof data.totalPages === 'number' ? data.totalPages : Math.ceil(count / pageSize) || 1);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setError(err?.message || 'An unexpected error occurred while fetching products.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, pageSize, categoryFilter, stockFilter, search, backendUrl]);

  useEffect(() => {
    const controller = new AbortController();
    fetchProducts(controller.signal);
    return () => controller.abort();
  }, [fetchProducts]);

  useEffect(() => {
    let active = true;
    fetch(`${backendUrl}/api/products/categories`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data)) return;
        const valid = data.filter((c: any) => c.id && c.id !== 'all' && c.labelEn);
        if (valid.length > 0) {
          setCategories(valid);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [backendUrl]);

  // Real-time synchronization via Socket.IO
  useSocketEvent('products:changed', () => {
    fetchProducts();
  });

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleCategoryChange = (value: string) => {
    setCategoryFilter(value);
    setPage(1);
  };

  const handleStockFilterChange = (value: string) => {
    setStockFilter(value);
    setPage(1);
  };

  const handleToggleStock = async (product: ProductItem) => {
    try {
      const token = getAuthToken();
      const res = await fetch(`${backendUrl}/api/admin/products/${product.id}/stock`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ inStock: !product.inStock }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to toggle product stock status.');
      }

      setNotification({
        type: 'success',
        message: `Product "${product.name}" marked as ${!product.inStock ? 'In Stock' : 'Out of Stock'}.`,
      });
      fetchProducts();
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Failed to update stock.' });
    }
  };

  const handleSaveProduct = async (formData: ProductFormData, productId?: string) => {
    const token = getAuthToken();
    const targetId = productId || formData.id || selectedProduct?.id;
    const isEdit = Boolean(targetId);
    const url = isEdit ? `${backendUrl}/api/admin/products/${targetId}` : `${backendUrl}/api/admin/products`;
    const method = isEdit ? 'PUT' : 'POST';

    const payload = {
      ...formData,
      price: Number(formData.price),
      originalPrice: formData.originalPrice ? Number(formData.originalPrice) : undefined,
      stock: Number(formData.stock),
    };

    let res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    // Dual-compatibility fallback: if server expects PATCH instead of PUT (or vice-versa), retry with PATCH
    if (isEdit && (res.status === 404 || res.status === 405)) {
      const retryRes = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      if (retryRes.ok || retryRes.status !== 404) {
        res = retryRes;
      }
    }

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || `Failed to ${isEdit ? 'update' : 'create'} product.`);
    }

    setNotification({
      type: 'success',
      message: `Product "${formData.name}" successfully ${isEdit ? 'updated' : 'added to catalogue'}!`,
    });
    fetchProducts();
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const token = getAuthToken();
      const res = await fetch(`${backendUrl}/api/admin/products/${productToDelete.id}?force=true`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to delete product.');
      }

      setNotification({
        type: 'success',
        message: `Product "${productToDelete.name}" permanently deleted from catalogue.`,
      });
      setDeleteModalOpen(false);
      setProductToDelete(null);
      fetchProducts();
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete product.');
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
        <ProductFormModal
          fullPage={true}
          isOpen={formModalOpen}
          product={selectedProduct}
          onClose={() => {
            setFormModalOpen(false);
            setSelectedProduct(null);
          }}
          onSave={handleSaveProduct}
        />
      ) : (
        <>
      {/* Header Section (matching Reference Design) */}
      <div className="space-y-3 pb-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FAF3E3] border border-[#E8D9B5] text-[#7A5915] text-[11px] font-semibold">
            <Sparkles className="w-3 h-3 text-[#9B7830]" />
            <span>Inventory &amp; Listings</span>
          </span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-stone-950 text-[10.5px] font-semibold">
            {totalCount} {totalCount === 1 ? 'Product' : 'Products'}
          </span>
        </div>

        <div className="space-y-1">
          <h2 className="text-[26px] leading-[1.2] md:text-[28px] font-bold text-stone-950 font-serif tracking-tight">
            Products Catalog
          </h2>
          <p className="text-[13px] leading-[1.5] line-clamp-3 md:line-clamp-none text-stone-500 font-normal">
            Manage sacred Vedic products, spiritual specifications, pricing, and live storefront listings.
          </p>
        </div>

        <div className="flex items-center gap-2 md:gap-2.5 flex-wrap pt-0.5">
          <button
            type="button"
            onClick={() => fetchProducts()}
            disabled={loading}
            className="h-11 md:h-auto px-3.5 md:py-2 rounded-xl border border-stone-200 bg-white md:hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shadow-2xs inline-flex items-center justify-center gap-1.5 active:scale-95"
            title="Refresh Products Catalogue"
          >
            <RefreshCw className={`w-3.5 h-3.5 stroke-[2] ${loading ? 'animate-spin text-[#5B0D15]' : 'text-stone-600'}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedProduct(null);
              setFormModalOpen(true);
            }}
            className="flex-1 md:flex-none h-11 md:h-auto px-4 md:py-2 rounded-xl bg-gradient-to-r from-[#DFB958] to-[#B98B2B] md:hover:from-[#D4AC48] md:hover:to-[#A87D22] text-[#2A1805] text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>ADD PRODUCT</span>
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
            placeholder="Search products..."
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

        <div className="grid grid-cols-2 max-[339px]:grid-cols-1 gap-2 md:contents">
          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full h-11 md:h-auto px-3 md:py-2 rounded-xl border border-stone-200 bg-white text-[16px] md:text-[12.5px] font-medium text-stone-800 focus:outline-none focus:border-stone-400 cursor-pointer"
            >
              <option value="ALL">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.labelEn || cat.label || cat.id}{typeof cat.count === 'number' ? ` (${cat.count})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={stockFilter}
              onChange={(e) => handleStockFilterChange(e.target.value)}
              className="w-full h-11 md:h-auto px-3 md:py-2 rounded-xl border border-stone-200 bg-white text-[16px] md:text-[12.5px] font-medium text-stone-800 focus:outline-none focus:border-stone-400 cursor-pointer"
            >
              <option value="ALL">All Stock Statuses</option>
              <option value="IN_STOCK">In Stock (Available)</option>
              <option value="OUT_OF_STOCK">Out of Stock (Depleted)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Table */}
      {loading ? (
        <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 bg-white rounded-2xl border border-stone-200/80 shadow-xs">
          <RefreshCw className="w-6 h-6 animate-spin text-[#5B0D15] stroke-[1.75]" />
          <p className="text-[12.5px] text-stone-500 font-normal">Loading sacred store products &amp; inventory...</p>
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-rose-50 rounded-2xl border border-rose-200 text-rose-800 space-y-2">
          <AlertCircle className="w-6 h-6 text-rose-600 mx-auto stroke-[1.75]" />
          <p className="text-sm font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => fetchProducts()}
            className="mt-2 px-4 py-1.5 bg-rose-700 text-white rounded-xl text-xs font-bold hover:bg-rose-800 cursor-pointer shadow-2xs"
          >
            Retry Loading
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-stone-200/80 shadow-xs space-y-3">
          <Package className="w-8 h-8 text-stone-400 mx-auto stroke-[1.75]" />
          <h3 className="font-semibold text-stone-800 text-sm">No Products Found</h3>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            {search || categoryFilter !== 'ALL' || stockFilter !== 'ALL'
              ? 'No products match your active search filters. Try clearing filters or searching for something else.'
              : 'No products are currently configured in the database catalogue.'}
          </p>
          {(search || categoryFilter !== 'ALL' || stockFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('ALL');
                setStockFilter('ALL');
              }}
              className="px-3.5 py-1.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer shadow-2xs"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile-Only Product Cards (< 768px) */}
          <div className="md:hidden space-y-3">
            {products.map((item) => {
              const productImg = resolveProductImage(item);
              const stockCount = Number(item.stock ?? 0);
              const isLowStock = item.inStock && stockCount > 0 && stockCount <= 5;
              const catLabel =
                item.categoryLabel ||
                categories.find((c) => c.id === item.category)?.labelEn ||
                item.category ||
                'Sacred Store';

              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white border border-stone-200/80 shadow-xs p-3.5 space-y-2.5"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-16 h-16 rounded-xl bg-[#FAF7F2] border border-stone-200/80 overflow-hidden shrink-0 flex items-center justify-center">
                      {productImg ? (
                        <img
                          src={productImg}
                          alt={item.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/products/prod-tiger-eye-macro.jpg';
                          }}
                        />
                      ) : (
                        <Package className="w-6 h-6 text-stone-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-[15px] font-bold uppercase text-stone-900 leading-snug line-clamp-2">
                        {item.name}
                      </h3>
                      <span className="inline-block px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[11px] font-semibold uppercase">
                        {catLabel}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 text-[13px]">
                    <div className="font-semibold text-stone-800">
                      {item.planet || item.chakra || 'Energized Vedic'}
                    </div>
                    {item.beadSize && (
                      <div className="text-stone-500 line-clamp-2">
                        Spec: {item.beadSize}
                      </div>
                    )}
                    <div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          !item.inStock || stockCount === 0
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : isLowStock
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {!item.inStock || stockCount === 0
                          ? 'Out of Stock'
                          : isLowStock
                          ? `Low Stock (${stockCount})`
                          : 'In Stock'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2">
                    <div className="text-[18px] font-bold text-[#64143B] tabular-nums">
                      ₹{Number(item.price || 0).toLocaleString('en-IN')}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`/products/${item.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${item.name} in storefront`}
                        className="w-11 h-11 rounded-xl border border-stone-200 bg-white text-stone-700 flex items-center justify-center"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProduct(item);
                          setFormModalOpen(true);
                        }}
                        aria-label={`Edit ${item.name}`}
                        className="w-11 h-11 rounded-xl border border-stone-200 bg-white text-stone-700 flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProductToDelete(item);
                          setDeleteError(null);
                          setDeleteModalOpen(true);
                        }}
                        aria-label={`Delete ${item.name}`}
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
                  <th className="py-3.5 px-5">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Specs &amp; Origin</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {products.map((item) => {
                  const productImg = resolveProductImage(item);
                  const stockCount = Number(item.stock ?? 0);
                  const isLowStock = item.inStock && stockCount > 0 && stockCount <= 5;
                  const catLabel =
                    item.categoryLabel ||
                    categories.find((c) => c.id === item.category)?.labelEn ||
                    item.category ||
                    'Sacred Store';

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-stone-50/60 transition-colors group"
                    >
                      {/* PRODUCT */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-stone-200/80 overflow-hidden shrink-0 flex items-center justify-center">
                            {productImg ? (
                              <img
                                src={productImg}
                                alt={item.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = '/products/prod-tiger-eye-macro.jpg';
                                }}
                              />
                            ) : (
                              <Package className="w-5 h-5 text-stone-400" />
                            )}
                          </div>

                          <div className="min-w-0 space-y-0.5">
                            <div className="text-[14px] font-semibold text-stone-900 tracking-tight truncate max-w-[230px]">
                              {item.name}
                            </div>
                            <div className="text-[12px] text-stone-500 truncate max-w-[230px]">
                              {catLabel}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* CATEGORY */}
                      <td className="py-4 px-4 align-middle">
                        <div className="text-[12.5px] font-semibold text-stone-800 truncate max-w-[150px]">
                          {catLabel}
                        </div>
                      </td>

                      {/* SPECS & ORIGIN */}
                      <td className="py-4 px-4 align-middle">
                        <div className="space-y-1">
                          <div className="text-[12.5px] font-semibold text-stone-800">
                            {item.planet || item.chakra || 'Energized Vedic'}
                          </div>
                          {item.beadSize && (
                            <div className="text-[11.5px] text-stone-500">
                              Spec: {item.beadSize}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* PRICE */}
                      <td className="py-4 px-4 align-middle">
                        <div className="text-[14.5px] font-bold text-[#64143B] tabular-nums">
                          ₹{Number(item.price || 0).toLocaleString('en-IN')}
                        </div>
                      </td>

                      {/* ACTIONS */}
                      <td className="py-4 px-5 align-middle text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={`/products/${item.slug || item.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-stone-900 hover:bg-stone-50 flex items-center justify-center transition-colors"
                            title="View Product on Storefront"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProduct(item);
                              setFormModalOpen(true);
                            }}
                            className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-amber-700 hover:bg-amber-50 hover:border-amber-200 flex items-center justify-center transition-colors cursor-pointer"
                            title="Edit Product Details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setProductToDelete(item);
                              setDeleteError(null);
                              setDeleteModalOpen(true);
                            }}
                            className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-200 flex items-center justify-center transition-colors cursor-pointer"
                            title="Delete Product"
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
        <div className="p-3 rounded-2xl bg-[#FFFDF9] border border-stone-200/80 shadow-xs flex items-center justify-between text-xs">
          <span className="text-stone-500 font-medium">
            Page <strong className="text-stone-800">{page}</strong> of{' '}
            <strong className="text-stone-800">{totalPages}</strong> ({totalCount} total products)
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 cursor-pointer shadow-2xs"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 disabled:opacity-40 cursor-pointer shadow-2xs"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
        </>
      )}

      {/* Delete Confirmation Modal with Order Reference Guard */}
      {deleteModalOpen && productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-[#FFFDF9] rounded-3xl p-6 shadow-2xl border border-stone-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600 mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-['Plus_Jakarta_Sans','Inter',sans-serif] text-[15px] font-semibold text-stone-900 tracking-tight leading-snug">
                Delete &ldquo;{productToDelete.name}&rdquo;?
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
                onClick={() => {
                  setDeleteModalOpen(false);
                  setProductToDelete(null);
                  setDeleteError(null);
                }}
                disabled={deleting}
                className="flex-1 py-2.5 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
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
    </div>
  );
}
