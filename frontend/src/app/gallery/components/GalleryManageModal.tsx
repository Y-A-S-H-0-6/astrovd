'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  MapPin,
  Calendar,
  Languages,
  Check,
  Tag,
  Layers,
} from 'lucide-react';
import { getAuthToken } from '../../../lib/auth';
import { translateEnToHi } from '../../../lib/translator';
import { useScrollLock } from '../../../lib/scrollLock';

export interface GalleryItemData {
  id: string;
  title: string;
  titleHi: string;
  category: 'pooja' | 'consultation' | 'yantra' | 'awards' | 'kashi';
  categoryLabel?: string;
  categoryLabelHi?: string;
  image: string;
  location: string;
  locationHi: string;
  date: string;
  dateHi: string;
  description: string;
  descriptionHi: string;
  isPublished?: boolean;
}

interface GalleryManageModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemToEdit: GalleryItemData | null;
  onSaved: (savedItem: GalleryItemData) => void;
}

export default function GalleryManageModal({
  isOpen,
  onClose,
  itemToEdit,
  onSaved,
}: GalleryManageModalProps) {
  useScrollLock(isOpen);

  const isEdit = Boolean(itemToEdit);

  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [category, setCategory] = useState<'pooja' | 'consultation' | 'yantra' | 'awards' | 'kashi'>('pooja');
  const [location, setLocation] = useState('Dashashwamedh Sanctum, Varanasi');
  const [locationHi, setLocationHi] = useState('दशाश्वमेध घाट, वाराणसी');
  const [date, setDate] = useState('Vedic Muhurta');
  const [dateHi, setDateHi] = useState('शुभ मुहूर्त');
  const [image, setImage] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionHi, setDescriptionHi] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  // Auto-translate state
  const [autoTranslateEnabled, setAutoTranslateEnabled] = useState(true);
  const [translatingFields, setTranslatingFields] = useState<Record<string, boolean>>({});

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const backendUrl = (
    process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api'
  ).replace(/\/api\/?$/, '');

  useEffect(() => {
    if (itemToEdit) {
      setTitle(itemToEdit.title || '');
      setTitleHi(itemToEdit.titleHi || '');
      setCategory(itemToEdit.category || 'pooja');
      setLocation(itemToEdit.location || 'Dashashwamedh Sanctum, Varanasi');
      setLocationHi(itemToEdit.locationHi || 'दशाश्वमेध घाट, वाराणसी');
      setDate(itemToEdit.date || 'Vedic Muhurta');
      setDateHi(itemToEdit.dateHi || 'शुभ मुहूर्त');
      setImage(itemToEdit.image || '');
      setDescription(itemToEdit.description || '');
      setDescriptionHi(itemToEdit.descriptionHi || '');
      setIsPublished(itemToEdit.isPublished !== false);
    } else {
      setTitle('');
      setTitleHi('');
      setCategory('pooja');
      setLocation('Dashashwamedh Sanctum, Varanasi');
      setLocationHi('दशाश्वमेध घाट, वाराणसी');
      setDate('Vedic Muhurta');
      setDateHi('शुभ मुहूर्त');
      setImage('');
      setDescription('');
      setDescriptionHi('');
      setIsPublished(true);
    }
    setFormError(null);
    setUploadError(null);
    setTranslatingFields({});
  }, [itemToEdit, isOpen]);

  // Translate specific field
  const translateField = useCallback(
    async (field: 'title' | 'location' | 'date' | 'description', sourceText?: string) => {
      const src = (sourceText !== undefined ? sourceText : (
        field === 'title' ? title :
        field === 'location' ? location :
        field === 'date' ? date :
        description
      )).trim();

      if (!src) return;

      setTranslatingFields((prev) => ({ ...prev, [field]: true }));
      try {
        const translated = await translateEnToHi(src);
        if (translated) {
          if (field === 'title') setTitleHi(translated);
          else if (field === 'location') setLocationHi(translated);
          else if (field === 'date') setDateHi(translated);
          else if (field === 'description') setDescriptionHi(translated);
        }
      } catch (err) {
        console.error(`Error auto-translating ${field}:`, err);
      } finally {
        setTranslatingFields((prev) => ({ ...prev, [field]: false }));
      }
    },
    [title, location, date, description]
  );

  const translateAllFields = async () => {
    await Promise.all([
      title.trim() ? translateField('title', title) : Promise.resolve(),
      location.trim() ? translateField('location', location) : Promise.resolve(),
      date.trim() ? translateField('date', date) : Promise.resolve(),
      description.trim() ? translateField('description', description) : Promise.resolve(),
    ]);
  };

  useEffect(() => {
    if (!autoTranslateEnabled || !title.trim()) return;
    if (isEdit && itemToEdit?.title === title) return;
    const timer = setTimeout(() => {
      translateField('title', title);
    }, 600);
    return () => clearTimeout(timer);
  }, [title, autoTranslateEnabled, isEdit, itemToEdit?.title, translateField]);

  const formRef = useRef<HTMLFormElement>(null);

  const handleFormWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
    if (
      formRef.current &&
      e.target !== formRef.current &&
      !formRef.current.contains(e.target as Node)
    ) {
      formRef.current.scrollTop += e.deltaY;
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const token = getAuthToken();
    if (!token) {
      setUploadError('Admin authentication required.');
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

    try {
      const formData = new FormData();
      formData.append('file', file);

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
      console.error('Gallery image upload error:', err);
      setUploadError(err.message || 'Error uploading photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setFormError('Photo title is required.');
      return;
    }
    if (!description.trim()) {
      setFormError('Description is required.');
      return;
    }
    if (!image.trim()) {
      setFormError('Please upload or provide a photo image.');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setFormError('Admin authentication required.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const categoryLabels: Record<string, { en: string; hi: string }> = {
      pooja: { en: 'Sacred Poojas & Havan', hi: 'वैदिक पूजा व महाहवन' },
      consultation: { en: 'Vedic Consultations', hi: 'वैदिक ज्योतिष परामर्श' },
      yantra: { en: 'Yantras & Gemstones', hi: 'सिद्ध यंत्र एवं रत्न' },
      awards: { en: 'Honors & Certifications', hi: 'राष्ट्रीय सम्मान एवं पुरस्कार' },
      kashi: { en: 'Temple Anushthan & Varanasi', hi: 'पावन अनुष्ठान व देवालय' },
    };

    const payload = {
      title: title.trim(),
      titleHi: titleHi.trim() || title.trim(),
      category,
      categoryLabel: categoryLabels[category]?.en || 'Sacred Moments',
      categoryLabelHi: categoryLabels[category]?.hi || 'पावन दर्शन',
      location: location.trim(),
      locationHi: locationHi.trim() || location.trim(),
      date: date.trim(),
      dateHi: dateHi.trim() || date.trim(),
      image: image.trim(),
      description: description.trim(),
      descriptionHi: descriptionHi.trim() || description.trim(),
      isPublished,
    };

    try {
      const endpoint = isEdit
        ? `${backendUrl}/api/content/gallery/${itemToEdit?.id}`
        : `${backendUrl}/api/content/gallery`;
      const method = isEdit ? 'PUT' : 'POST';

      let res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      // Dual-compatibility fallback
      if (isEdit && (res.status === 404 || res.status === 405)) {
        const retryRes = await fetch(endpoint, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        if (retryRes.ok || retryRes.status !== 404) {
          res = retryRes;
        }
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || `Failed to ${isEdit ? 'update' : 'create'} photo entry`);
      }

      onSaved(data);
      onClose();
    } catch (err: any) {
      console.error('Gallery entry save error:', err);
      setFormError(err.message || 'Error saving photo entry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-lenis-prevent="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-fadeIn font-['Manrope',sans-serif] text-[#29252A]"
    >
      {/* Modal Dialog Container - Matching exact ivory rounded luxury shell */}
      <div
        data-lenis-prevent="true"
        onWheel={handleFormWheel}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl max-h-[calc(100dvh-24px)] flex flex-col rounded-3xl bg-[#FAF8F5] border border-[#E7E2E0] shadow-2xl overflow-hidden"
      >
        {/* 1. Header - Deep Burgundy Bar with White Semibold Title, Subtitle, & Circular Close Button */}
        <div className="px-5 sm:px-6 py-4 bg-[#64143B] text-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-white flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5 text-white stroke-[1.75]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[20px] sm:text-[22px] font-semibold text-white tracking-tight leading-tight truncate">
                {isEdit ? 'Edit Gallery Photo & Details' : 'Add New Sacred Photo / Darshan'}
              </h2>
              <p className="text-[12px] sm:text-[13px] text-white/80 truncate mt-0.5 font-normal">
                {isEdit
                  ? `Editing "${itemToEdit?.title || 'Photo'}" • Ref: #GAL-${(itemToEdit?.id || '').slice(0, 8).toUpperCase()}`
                  : 'Manage sacred gallery moments, temple ceremonies & honors'}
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

        {/* 2. Form Body */}
        <form
          ref={formRef}
          data-lenis-prevent="true"
          onWheel={(e) => e.stopPropagation()}
          onSubmit={handleSubmit}
          className="p-3.5 sm:p-5 overflow-y-auto space-y-3.5 text-xs modal-scroll-container overscroll-contain flex-1 min-h-0 modal-scrollbar"
        >
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2 shadow-2xs">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Card 1: Photo Media Upload */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-white border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                  GALLERY PHOTO &amp; MEDIA ASSET
                </span>
              </div>
              <span className="text-[11px] text-[#77727A] font-normal">
                Direct Upload or Public URL
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3.5 items-center">
              <div className="relative w-32 h-24 rounded-xl overflow-hidden border border-[#E7E2E0] bg-[#FAF9F7] shrink-0 shadow-2xs flex items-center justify-center">
                {image.trim() ? (
                  <img
                    src={image.startsWith('/api') ? `${backendUrl}${image}` : image}
                    alt="Gallery Preview"
                    className="w-full h-full object-cover"
                    onError={(e: any) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-[#77727A] gap-1 p-1 text-center">
                    <ImageIcon className="w-6 h-6 stroke-1 text-[#C65A32]/60" />
                    <span className="text-[10px] font-medium leading-tight">No image</span>
                  </div>
                )}
              </div>

              <div className="flex-1 w-full space-y-2">
                <input
                  type="text"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="Enter image URL or upload image below..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />

                <div className="flex items-center gap-3 flex-wrap">
                  <label className="px-3.5 py-1.5 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] hover:bg-[#F5DDD2] text-[#C65A32] font-semibold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer transition-all">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload Image File'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                      onChange={handleFileUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                  <span className="text-[11px] text-[#77727A]">
                    Max 10MB (JPEG, PNG, WebP, GIF)
                  </span>
                </div>
              </div>
            </div>

            {uploadError && (
              <p className="text-[11px] text-rose-600 font-semibold">{uploadError}</p>
            )}
          </div>

          {/* Card 2: Photo Title & Categorization */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-white border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                  PHOTO TITLE &amp; CATEGORIZATION
                </span>
              </div>
              <button
                type="button"
                onClick={translateAllFields}
                className="px-2.5 py-1 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] text-[#C65A32] text-[11px] font-semibold flex items-center gap-1 hover:bg-[#F5DDD2] cursor-pointer transition-colors shadow-2xs"
                title="Translate all English fields to Hindi"
              >
                <Sparkles className="w-3 h-3 text-[#C65A32]" />
                <span>Auto-Translate All</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Title (English) *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Grand Temple Anushthan at Sanctum..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                    Title (Hindi - शीर्षक)
                  </label>
                  <button
                    type="button"
                    onClick={() => translateField('title')}
                    disabled={translatingFields.title}
                    className="text-[10px] text-[#64143B] hover:underline font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    {translatingFields.title ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin text-[#C65A32]" />
                        <span>Translating...</span>
                      </>
                    ) : (
                      <>
                        <Languages className="w-3 h-3 text-[#C65A32]" />
                        <span>Auto-Translate</span>
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  value={titleHi}
                  onChange={(e) => setTitleHi(e.target.value)}
                  placeholder="e.g. श्री पावन देवालय पावन अनुष्ठान..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Gallery Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs cursor-pointer"
                >
                  <option value="pooja">Sacred Poojas &amp; Havan (वैदिक पूजा व महाहवन)</option>
                  <option value="consultation">Vedic Consultations (वैदिक ज्योतिष परामर्श)</option>
                  <option value="kashi">Temple Anushthan &amp; Varanasi (पावन अनुष्ठान व देवालय)</option>
                  <option value="yantra">Yantras &amp; Gemstones (सिद्ध यंत्र एवं रत्न)</option>
                  <option value="awards">Honors &amp; Recognitions (राष्ट्रीय सम्मान व पुरस्कार)</option>
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                    Auspicious Date / Muhurta
                  </label>
                  <button
                    type="button"
                    onClick={() => translateField('date')}
                    disabled={translatingFields.date}
                    className="text-[10px] text-[#64143B] hover:underline font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <Languages className="w-3 h-3 text-[#C65A32]" />
                    <span>Auto-Translate</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  placeholder="e.g. Mahashivratri Muhurta"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* Card 3: Sacred Location */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-white border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                  SANCTUM LOCATION
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Location (English)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Dashashwamedh Sanctum, Varanasi"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                    Location (Hindi - स्थान)
                  </label>
                  <button
                    type="button"
                    onClick={() => translateField('location')}
                    disabled={translatingFields.location}
                    className="text-[10px] text-[#64143B] hover:underline font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <Languages className="w-3 h-3 text-[#C65A32]" />
                    <span>Auto-Translate</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={locationHi}
                  onChange={(e) => setLocationHi(e.target.value)}
                  placeholder="e.g. दशाश्वमेध घाट, वाराणसी"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* Card 4: Description & Narrative */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-white border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                  SPIRITUAL SIGNIFICANCE &amp; DESCRIPTION
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Description (English) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Spiritual significance and details of this event..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs leading-relaxed"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                    Description (Hindi - विवरण)
                  </label>
                  <button
                    type="button"
                    onClick={() => translateField('description')}
                    disabled={translatingFields.description}
                    className="text-[10px] text-[#64143B] hover:underline font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <Languages className="w-3 h-3 text-[#C65A32]" />
                    <span>Auto-Translate</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={descriptionHi}
                  onChange={(e) => setDescriptionHi(e.target.value)}
                  placeholder="विवरण (हिंदी)..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs leading-relaxed"
                />
              </div>
            </div>

            <div className="pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#29252A]">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="w-4 h-4 rounded border-[#E7E2E0] text-[#64143B] focus:ring-[#64143B] cursor-pointer"
                />
                <span>Publish immediately to public gallery</span>
              </label>
            </div>
          </div>

          {/* 3. Modal Actions Footer */}
          <div className="shrink-0 p-3 sm:px-6 bg-white border-t border-[#E7E2E0] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-[#F3F1EF] hover:bg-[#EAE7E4] text-[#4A454D] text-xs sm:text-[13px] font-semibold border border-[#E7E2E0] shadow-2xs transition-all cursor-pointer disabled:opacity-50 active:scale-95"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs sm:text-[13px] font-semibold shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-all active:scale-95"
            >
              {submitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                  <span>Saving Entry...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{isEdit ? 'Save Changes' : 'Publish to Gallery'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
