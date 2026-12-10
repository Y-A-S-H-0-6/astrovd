'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useScrollLock } from '../../../lib/scrollLock';
import {
  X,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Clock,
  IndianRupee,
  User,
  Tag,
  Image as ImageIcon,
  CheckCircle2,
  Upload,
  Check,
  ShieldCheck,
  Layers,
  ChevronLeft,
  Pencil,
  Trash2,
} from 'lucide-react';
import { getAuthToken } from '../../../lib/auth';

const DEFAULT_SERVICE_CATEGORIES = [
  { id: 'astrology', label: 'Astrology' },
  { id: 'pooja', label: 'Pooja & Rituals' },
  { id: 'occult', label: 'Occult & Vastu' },
  { id: 'education', label: 'Vedic Education' },
];

export interface ServiceFormData {
  id?: string;
  title: string;
  categoryKey: string;
  categoryTag?: string;
  pandit: string;
  desc: string;
  priceNumber: number;
  price?: string;
  durationMinutes: number;
  image?: string;
  badge?: string;
  isSpecial?: boolean;
  isActive?: boolean;
  languages?: string;
  format?: string;
  priceNote?: string;
  timeExtensionNote?: string;
  shastricSignificance?: string;
  rating?: string;
  reviewCount?: string;
  consultationModes?: {
    video: { enabled: boolean; price: number };
    call: { enabled: boolean; price: number };
    'in-person': { enabled: boolean; price: number };
  };
}

const getDefaultConsultationModes = (basePrice = 1100) => ({
  video: { enabled: true, price: basePrice },
  call: { enabled: true, price: basePrice },
  'in-person': { enabled: true, price: basePrice },
});

interface ServiceFormModalProps {
  isOpen: boolean;
  service?: any | null; // null if creating new
  onClose: () => void;
  onSave: (data: ServiceFormData) => Promise<void>;
  fullPage?: boolean;
}

export default function ServiceFormModal({
  isOpen,
  service,
  onClose,
  onSave,
  fullPage = false,
}: ServiceFormModalProps) {
  useScrollLock(isOpen && !fullPage);

  const isEditing = Boolean(service);

  const [title, setTitle] = useState('');
  const [categoryKey, setCategoryKey] = useState<string>('astrology');
  const [categoryTag, setCategoryTag] = useState('ASTROLOGY');
  const [categoryOptions, setCategoryOptions] = useState<Array<{ id: string; label: string }>>(DEFAULT_SERVICE_CATEGORIES);
  const [manageModalOpen, setManageModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatLabel, setEditingCatLabel] = useState('');
  const [pandit, setPandit] = useState('Dr. Pandit Vishal Dubey');
  const [desc, setDesc] = useState('');
  const [priceNumber, setPriceNumber] = useState<number>(1100);
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [image, setImage] = useState('');
  const [badge, setBadge] = useState('');
  const [isSpecial, setIsSpecial] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [languages, setLanguages] = useState('Hindi / English');
  const [format, setFormat] = useState('1-on-1 Direct Call');
  const [priceNote, setPriceNote] = useState('(Inclusive of all Vedic materials)');
  const [timeExtensionNote, setTimeExtensionNote] = useState(
    'Live consultation extension is available at ₹50 / minute if you require extra personal time.'
  );
  const [shastricSignificance, setShastricSignificance] = useState('');
  const [rating, setRating] = useState('4.98');
  const [reviewCount, setReviewCount] = useState('3,240+ Consultations');
  const [consultationModes, setConsultationModes] = useState(getDefaultConsultationModes(1100));

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const token = getAuthToken();
    if (!token) {
      setUploadError('Admin authorization token required.');
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      setUploadError('Invalid format. Please upload JPEG, PNG, WebP, GIF, or SVG.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Image size exceeds 10MB limit.');
      return;
    }

    setUploading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${backendUrl}/api/content/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Image upload failed');
      }

      setImage(data.url);
    } catch (err: any) {
      console.error('Service image upload error:', err);
      setUploadError(err.message || 'Error uploading service image.');
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (service) {
      setTitle(service.title || '');
      setCategoryKey(service.categoryKey || 'astrology');
      setCategoryTag(service.categoryTag || 'VEDIC ASTROLOGY');
      setPandit(service.pandit || 'Dr. Pandit Vishal Dubey');
      setDesc(service.desc || '');
      setPriceNumber(typeof service.priceNumber === 'number' ? service.priceNumber : 1100);
      setDurationMinutes(service.durationMinutes || 45);
      setImage(service.image || '');
      setBadge(service.badge || '');
      setIsSpecial(Boolean(service.isSpecial));
      setIsActive(service.isActive !== false);
      setLanguages(service.languages || 'Hindi / English');
      setFormat(service.format || '1-on-1 Direct Call');
      setPriceNote(service.priceNote || '');
      setTimeExtensionNote(service.timeExtensionNote || '');
      setShastricSignificance(service.shastricSignificance || '');
      setRating(service.rating || '');
      setReviewCount(service.reviewCount || '');
      const baseVideoPrice = typeof service.priceNumber === 'number' ? service.priceNumber : 599;
      if (service.consultationModes) {
        setConsultationModes({
          video: service.consultationModes.video || { enabled: true, price: baseVideoPrice },
          call: service.consultationModes.call || { enabled: true, price: 499 },
          'in-person': service.consultationModes['in-person'] || { enabled: true, price: 1100 },
        });
      } else {
        setConsultationModes(getDefaultConsultationModes(baseVideoPrice));
      }
    } else {
      setTitle('');
      setCategoryKey('astrology');
      setCategoryTag('ASTROLOGY');
      setPandit('Dr. Pandit Vishal Dubey');
      setDesc('');
      setPriceNumber(1100);
      setDurationMinutes(45);
      setImage('');
      setBadge('');
      setIsSpecial(false);
      setIsActive(true);
      setLanguages('Hindi / English');
      setFormat('1-on-1 Direct Call');
      setPriceNote('');
      setTimeExtensionNote('');
      setShastricSignificance('');
      setRating('');
      setReviewCount('');
      setConsultationModes(getDefaultConsultationModes(1100));
    }
    setManageModalOpen(false);
    setNewCategoryName('');
    setEditingCatId(null);
    setEditingCatLabel('');
    setError(null);
  }, [service, isOpen]);

  // Sync dynamic categories from backend so custom categories persist in dropdown
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const loadCategories = async () => {
      try {
        const res = await fetch(`${backendUrl}/api/appointments/categories?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (!Array.isArray(data) || !active) return;

        const merged = new Map<string, string>();
        for (const def of DEFAULT_SERVICE_CATEGORIES) {
          merged.set(def.id, def.label);
        }
        for (const item of data) {
          const id = String(item?.id || item?.slug || '').trim().toLowerCase();
          if (!id || id === 'all') continue;
          if (!merged.has(id)) {
            merged.set(id, String(item?.labelEn || item?.name || id));
          }
        }
        if (service?.categoryKey) {
          const currentId = String(service.categoryKey).trim().toLowerCase();
          if (currentId && !merged.has(currentId)) {
            merged.set(
              currentId,
              service.categoryTag
                ? String(service.categoryTag).replace(/[_-]+/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
                : currentId
            );
          }
        }
        setCategoryOptions(Array.from(merged.entries()).map(([id, label]) => ({ id, label })));
      } catch {
        // Keep defaults if offline
      }
    };
    loadCategories();
    return () => {
      active = false;
    };
  }, [isOpen, backendUrl, service]);

  const handleAddCustomCategory = () => {
    const label = newCategoryName.trim();
    if (!label) return;
    const slug =
      label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || `cat_${Date.now()}`;

    setCategoryOptions((prev) => {
      if (prev.some((c) => c.id === slug)) return prev;
      return [...prev, { id: slug, label }];
    });
    setCategoryKey(slug);
    setCategoryTag(label.toUpperCase());
    setNewCategoryName('');
  };

  const handleSaveEditedCategory = (id: string) => {
    const trimmed = editingCatLabel.trim();
    if (!trimmed) return;
    setCategoryOptions((prev) =>
      prev.map((c) => (c.id === id ? { ...c, label: trimmed } : c))
    );
    if (categoryKey === id) {
      setCategoryTag(trimmed.toUpperCase());
    }
    setEditingCatId(null);
    setEditingCatLabel('');
  };

  const handleDeleteCategory = (id: string) => {
    setCategoryOptions((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (categoryKey === id && next.length > 0) {
        setCategoryKey(next[0].id);
        setCategoryTag(next[0].label.toUpperCase());
      }
      return next;
    });
    if (editingCatId === id) {
      setEditingCatId(null);
      setEditingCatLabel('');
    }
  };

  const scrollRef = useRef<HTMLDivElement>(null);

  const handleModalWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
    if (
      scrollRef.current &&
      e.target !== scrollRef.current &&
      !scrollRef.current.contains(e.target as Node)
    ) {
      scrollRef.current.scrollTop += e.deltaY;
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleNumericInput = (val: string, setter: (n: number) => void) => {
    const digitsOnly = val.replace(/\D/g, '');
    if (!digitsOnly) {
      setter(0);
      return;
    }
    const stripped = digitsOnly.replace(/^0+(?=\d)/, '');
    setter(Number(stripped));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Service title is required.');
      return;
    }
    if (!desc.trim()) {
      setError('Service description is required.');
      return;
    }
    if (durationMinutes <= 0) {
      setError('Duration must be greater than zero.');
      return;
    }
    if (!image.trim()) {
      setError('Please provide or upload a service cover image.');
      return;
    }

    if (!consultationModes.video.enabled && !consultationModes.call.enabled && !consultationModes['in-person'].enabled) {
      setError('Please enable at least one consultation mode (Video Call, Voice Call, or In-Person Meet).');
      return;
    }

    const effectiveStartingPrice = consultationModes.video.enabled
      ? consultationModes.video.price
      : priceNumber;

    setSaving(true);
    setError(null);
    try {
      await onSave({
        ...(service?.id ? { id: service.id } : {}),
        title: title.trim(),
        categoryKey,
        categoryTag: categoryTag.trim() || undefined,
        pandit: pandit.trim(),
        desc: desc.trim(),
        priceNumber: effectiveStartingPrice,
        price: effectiveStartingPrice === 0 ? '100% FREE' : `₹${effectiveStartingPrice.toLocaleString('en-IN')}`,
        durationMinutes,
        image: image.trim(),
        badge: badge.trim() || undefined,
        isSpecial,
        isActive,
        languages: languages.trim() || undefined,
        format: format.trim() || undefined,
        priceNote: priceNote.trim() || undefined,
        timeExtensionNote: timeExtensionNote.trim() || undefined,
        shastricSignificance: shastricSignificance.trim() || undefined,
        rating: rating.trim() || undefined,
        reviewCount: reviewCount.trim() || undefined,
        consultationModes,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save service. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const formContent = (
    <form
      ref={scrollRef as any}
      onSubmit={handleSubmit}
      data-lenis-prevent={fullPage ? undefined : 'true'}
      onWheel={fullPage ? undefined : (e) => e.stopPropagation()}
      className={
        fullPage
          ? 'p-5 sm:p-6 space-y-5 bg-[#FFFDF9] text-[13px] text-[#1F1A1C]'
          : 'p-3.5 sm:p-5 overflow-y-auto space-y-3.5 text-xs modal-scroll-container overscroll-contain flex-1 min-h-0 modal-scrollbar'
      }
    >
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2 text-xs font-semibold shadow-2xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className={fullPage ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : 'space-y-3.5'}>
        {/* LEFT COLUMN (Media, Core, Description) */}
        <div className={fullPage ? 'lg:col-span-6 space-y-4' : 'space-y-3.5'}>

            {/* Card 1: Service Image & Media Asset */}
            <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
                <span className="text-[11px] sm:text-[12px] font-medium text-[#77727A]">
                  Service Cover Image &amp; Visual
                </span>
                <span className="text-[11px] text-[#77727A] font-normal">
                  Upload Service Photo
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3.5 items-center">
                {/* Image Preview Thumbnail */}
                <div className="relative w-28 h-24 rounded-xl overflow-hidden border border-stone-200 bg-[#FFFDF9] shrink-0 shadow-2xs flex items-center justify-center">
                  {image.trim() ? (
                    <>
                      <img
                        src={image.startsWith('/api') ? `${backendUrl}${image}` : image}
                        alt="Service Preview"
                        className="w-full h-full object-cover"
                        onError={(e: any) => {
                          e.target.style.display = 'none';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setImage('')}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/95 hover:bg-[#5B1835] text-stone-700 hover:text-white border border-stone-200 shadow-xs flex items-center justify-center transition-colors cursor-pointer"
                        title="Remove image"
                        aria-label="Remove image"
                      >
                        <X className="w-3.5 h-3.5 stroke-[2.25]" />
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-stone-600 gap-1 p-1 text-center">
                      <ImageIcon className="w-6 h-6 stroke-1.5 text-[#64143B]/70" />
                      <span className="text-[10.5px] font-medium leading-tight">No image</span>
                    </div>
                  )}
                </div>

                {/* Upload Button (URL text hidden) */}
                <div className="flex-1 w-full space-y-2">
                  <div className="flex items-center gap-3 flex-wrap">
                    <label className="px-4 py-2.5 rounded-xl bg-[#FFFDF9] border border-stone-200 hover:bg-[#5B1835] hover:border-[#5B1835] hover:text-white active:scale-95 text-[#5B1835] font-semibold text-xs shadow-2xs flex items-center gap-2 cursor-pointer transition-all">
                      <Upload className="w-4 h-4" />
                      <span>{uploading ? 'Uploading...' : image.trim() ? 'Change Image' : 'Add Image'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                        onChange={handleFileUpload}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {uploadError && (
                <p className="text-[11px] text-rose-600 font-semibold">{uploadError}</p>
              )}
            </div>

            {/* Card 2: Core Details & Category */}
            <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="w-full max-w-[250px] space-y-1">
                  <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                    Service Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Kundali Making"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-medium text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                  />
                </div>

                <div className="w-full sm:flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                      Category *
                    </label>
                    <button
                      type="button"
                      onClick={() => setManageModalOpen(true)}
                      className="px-2.5 py-1 rounded-lg border border-[#5B1835]/30 bg-[#5B1835]/5 hover:bg-[#5B1835] text-[#5B1835] hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Manage
                    </button>
                  </div>

                  <select
                    value={categoryKey}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategoryKey(val);
                      const found = categoryOptions.find((c) => c.id === val);
                      if (found) {
                        setCategoryTag(found.label.toUpperCase());
                      }
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs cursor-pointer"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Spiritual Guide / Pandit *
                </label>
                <input
                  type="text"
                  required
                  value={pandit}
                  onChange={(e) => setPandit(e.target.value)}
                  placeholder="Dr. Pandit Vishal Dubey"
                  className="w-full max-w-[250px] px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-medium text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>
            </div>

            {/* Card 4: Detailed Description */}
            <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Comprehensive description of consultation coverage, remedies, chart analysis..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs leading-relaxed"
                />
              </div>
            </div>
        </div>

        {/* RIGHT COLUMN (Dakshina, Duration, Modes, Metadata) */}
        <div className={fullPage ? 'lg:col-span-6 space-y-4' : 'space-y-3.5'}>

            {/* Card 3: Dakshina & Duration */}
            <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
                <span className="text-[11px] sm:text-[12px] font-medium text-[#77727A]">
                  Dakshina &amp; Session Duration
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                    Dakshina Offering (INR) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={priceNumber === 0 ? '0' : priceNumber}
                    onChange={(e) =>
                      handleNumericInput(e.target.value, (val) => {
                        setPriceNumber(val);
                        setConsultationModes((prev) => ({
                          ...prev,
                          video: { ...prev.video, price: val },
                        }));
                      })
                    }
                    onFocus={(e) => {
                      if (priceNumber === 0) e.target.select();
                    }}
                    placeholder="1100"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-semibold text-[#64143B] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                    Duration (Minutes) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={durationMinutes === 0 ? '0' : durationMinutes}
                    onChange={(e) => handleNumericInput(e.target.value, setDurationMinutes)}
                    onFocus={(e) => {
                      if (durationMinutes === 0) e.target.select();
                    }}
                    placeholder="45"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-semibold text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                    Languages *
                  </label>
                  <input
                    type="text"
                    required
                    value={languages}
                    onChange={(e) => setLanguages(e.target.value)}
                    placeholder="Hindi / English"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-medium text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                    Format *
                  </label>
                  <input
                    type="text"
                    required
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    placeholder="1-on-1 Direct Call"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-medium text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                  />
                </div>
              </div>
            </div>

            {/* Consultation Mode Charges (1 Mode = 1 Price) */}
            <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
                <span className="text-[11px] sm:text-[12px] font-medium text-[#77727A]">
                  Consultation Modes &amp; Charges
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {([
                  { key: 'video', label: 'Video Call', hint: `Duration • ${durationMinutes} min` },
                  { key: 'call', label: 'Voice Call', hint: `Duration • ${durationMinutes} min` },
                  { key: 'in-person', label: 'In-Person Meet', hint: `Duration • ${durationMinutes} min` },
                ] as const).map((mode) => {
                  const cfg = consultationModes[mode.key];
                  return (
                    <div
                      key={mode.key}
                      className={`p-3 rounded-xl border transition-all space-y-2.5 bg-[#FFFDF9] ${
                        cfg.enabled
                          ? 'border-[#64143B]/35'
                          : 'border-stone-200 opacity-65'
                      }`}
                    >
                      <label className="flex items-center justify-between gap-2 cursor-pointer">
                        <div>
                          <div className="text-xs font-semibold text-[#29252A]">{mode.label}</div>
                          <div className="text-[10px] text-[#77727A]">{mode.hint}</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={cfg.enabled}
                          onChange={(e) =>
                            setConsultationModes((prev) => ({
                              ...prev,
                              [mode.key]: { ...prev[mode.key], enabled: e.target.checked },
                            }))
                          }
                          className="w-4 h-4 rounded border-[#E7E2E0] text-[#64143B] focus:ring-[#64143B] cursor-pointer"
                        />
                      </label>

                      <div>
                        <label className="text-[10px] font-medium text-[#77727A] block mb-1">
                          Price (₹)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          disabled={!cfg.enabled}
                          value={cfg.price === 0 ? '0' : cfg.price}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            handleNumericInput(e.target.value, (val) => {
                              setConsultationModes((prev) => ({
                                ...prev,
                                [mode.key]: { ...prev[mode.key], price: val },
                              }));
                              if (mode.key === 'video' && cfg.enabled) {
                                setPriceNumber(val);
                              }
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E2E0] bg-[#FFFDF9] text-xs font-semibold text-[#64143B] disabled:bg-stone-100"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
        </div>
      </div>

      {/* 3. Action Buttons Footer */}
      <div className="shrink-0 pt-2 pb-1 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#FFFDF9] hover:bg-stone-100 text-stone-700 text-[13px] font-semibold border border-stone-300 shadow-2xs transition-all cursor-pointer disabled:opacity-50 active:scale-95"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-[13px] font-semibold shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-all active:scale-95"
        >
          {saving ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-white" />
              <span>Saving Service...</span>
            </>
          ) : (
            <>
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{isEditing ? 'Save Changes' : 'Create Service'}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );

  const manageCategoryModal = manageModalOpen ? (
    <div
      data-lenis-prevent="true"
      onClick={() => setManageModalOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px] animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#FFFDF9] border border-stone-200 shadow-2xl overflow-hidden text-[#1F1A1C]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-[#1F1A1C] tracking-tight">
            Manage Categories
          </h3>
          <button
            type="button"
            onClick={() => setManageModalOpen(false)}
            className="w-7 h-7 rounded-full flex items-center justify-center text-stone-400 hover:text-[#5B1835] hover:bg-stone-100 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4 stroke-[2]" />
          </button>
        </div>

        {/* Add New Category Bar */}
        <div className="px-5 py-3.5 border-b border-stone-100 flex items-center gap-2">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomCategory();
              }
            }}
            placeholder="Add new category..."
            className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 bg-[#FFFDF9] text-[13px] text-[#1F1A1C] placeholder:text-stone-400 focus:outline-none focus:border-[#5B1835]"
            autoFocus
          />
          <button
            type="button"
            disabled={!newCategoryName.trim()}
            onClick={handleAddCustomCategory}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
              newCategoryName.trim()
                ? 'bg-[#5B1835] hover:bg-[#461128] text-white cursor-pointer shadow-xs'
                : 'bg-[#5B1835]/35 text-white/80 blur-[0.6px] cursor-not-allowed'
            }`}
          >
            Add
          </button>
        </div>

        {/* Existing Categories List */}
        <div className="px-5 py-2 max-h-[260px] overflow-y-auto divide-y divide-stone-100">
          {categoryOptions.map((cat) => {
            const isRowEditing = editingCatId === cat.id;
            return (
              <div key={cat.id} className="py-2.5 flex items-center justify-between gap-2">
                {isRowEditing ? (
                  <div className="flex-1 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={editingCatLabel}
                      onChange={(e) => setEditingCatLabel(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveEditedCategory(cat.id);
                        } else if (e.key === 'Escape') {
                          setEditingCatId(null);
                          setEditingCatLabel('');
                        }
                      }}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[#5B1835]/40 bg-[#FFFDF9] text-[13px] font-medium text-[#1F1A1C] focus:outline-none focus:border-[#5B1835]"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveEditedCategory(cat.id)}
                      className="p-1.5 rounded-lg bg-[#5B1835] text-white hover:bg-[#461128] cursor-pointer transition-colors"
                      title="Save"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.25]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(null);
                        setEditingCatLabel('');
                      }}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-[#5B1835] hover:bg-stone-100 cursor-pointer transition-colors"
                      title="Cancel"
                    >
                      <X className="w-3.5 h-3.5 stroke-[2]" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="text-[13px] font-medium text-[#1F1A1C] truncate">
                      {cat.label}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditingCatLabel(cat.label);
                        }}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-[#5B1835] hover:bg-[#5B1835]/5 transition-colors cursor-pointer"
                        title="Edit category"
                        aria-label={`Edit ${cat.label}`}
                      >
                        <Pencil className="w-3.5 h-3.5 stroke-[1.9]" />
                      </button>
                      <button
                        type="button"
                        disabled={categoryOptions.length <= 1}
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-[#5B1835] hover:bg-[#5B1835]/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        title="Delete category"
                        aria-label={`Delete ${cat.label}`}
                      >
                        <Trash2 className="w-3.5 h-3.5 stroke-[1.9]" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-stone-100 flex justify-end">
          <button
            type="button"
            onClick={() => setManageModalOpen(false)}
            className="px-4 py-1.5 rounded-xl bg-[#5B1835] hover:bg-[#461128] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  ) : null;

  if (fullPage) {
    return (
      <>
        <div className="font-admin space-y-4 text-[#1F1A1C] w-full min-w-0 animate-fadeIn">
        {/* Top-Left Back Button */}
        <div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-['Plus_Jakarta_Sans','Inter',sans-serif] text-[15px] font-semibold tracking-tight text-stone-700 hover:text-[#5B1835] hover:bg-stone-100/80 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4.5 h-4.5 stroke-[2.25]" />
            <span>Back</span>
          </button>
        </div>

        {/* Centered Container with comfortable width */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
          {/* Page Title & Cancel Row */}
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-['Plus_Jakarta_Sans','Outfit','Inter',sans-serif] text-[26px] font-semibold text-[#1F1A1C] tracking-tight">
              {isEditing ? 'Edit Service' : 'Add Service'}
            </h1>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full bg-[#FFFDF9] hover:bg-stone-50 border border-stone-300 text-stone-800 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {/* Full-Page Card Shell */}
          <div className="rounded-2xl bg-[#FFFDF9] border border-stone-200/90 shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-[#5B1835] text-white flex items-center justify-between">
              <h2 className="text-base font-semibold tracking-tight text-white">
                {isEditing ? 'Edit Service Details' : 'Create New Service'}
              </h2>
              {isEditing && service?.id && (
                <span className="text-xs text-white/85 font-mono">
                  #SRV-{String(service.id).slice(0, 8).toUpperCase()}
                </span>
              )}
            </div>
            {formContent}
          </div>
        </div>
        </div>
        {manageCategoryModal}
      </>
    );
  }

  return (
    <>
      <div
        data-lenis-prevent="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-fadeIn font-['Manrope',sans-serif] text-[#29252A]"
    >
      {/* Modal Dialog Container - Matching exact ivory rounded luxury shell */}
      <div
        data-lenis-prevent="true"
        onWheel={handleModalWheel}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl max-h-[calc(100dvh-24px)] flex flex-col rounded-3xl bg-[#FAF8F5] border border-[#E7E2E0] shadow-2xl overflow-hidden"
      >
        {/* 1. Header - Deep Burgundy Bar with White Semibold Title, Subtitle, & Circular Close Button */}
        <div className="px-5 sm:px-6 py-4 bg-[#64143B] text-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-white stroke-[1.75]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[20px] sm:text-[22px] font-semibold text-white tracking-tight leading-tight truncate">
                {isEditing ? 'Edit Consultation Service' : 'Add New Divine Service'}
              </h2>
              <p className="text-[12px] sm:text-[13px] text-white/80 truncate mt-0.5 font-normal">
                {isEditing
                  ? `Editing "${service?.title || 'Service'}" • Ref: #SRV-${(service?.id || '').slice(0, 8).toUpperCase()}`
                  : 'Configure Vedic consultation, duration, dakshina & availability'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Close modal (Esc)"
            aria-label="Close"
          >
            <X className="w-4 h-4 stroke-[2]" />
          </button>
        </div>

        {formContent}
      </div>
    </div>
    {manageCategoryModal}
    </>
  );
}
