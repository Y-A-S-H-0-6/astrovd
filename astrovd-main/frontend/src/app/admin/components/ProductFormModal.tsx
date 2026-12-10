'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useScrollLock } from '../../../lib/scrollLock';
import {
  X,
  Package,
  Save,
  RefreshCw,
  AlertCircle,
  IndianRupee,
  Layers,
  Sparkles,
  Tag,
  Image as ImageIcon,
  CheckCircle2,
  Upload,
  Languages,
  Check,
  ShieldCheck,
  Award,
  Plus,
  Trash2,
  Pencil,
  ArrowLeft,
  ChevronLeft,
} from 'lucide-react';
import { getAuthToken } from '../../../lib/auth';
import { translateEnToHi } from '../../../lib/translator';

const DEFAULT_PRODUCT_CATEGORIES: Array<{ id: string; labelEn: string; labelHi?: string }> = [
  { id: 'vastu', labelEn: 'Vastu Products', labelHi: 'वास्तु उत्पाद' },
  { id: 'navgraha', labelEn: 'Navgraha', labelHi: 'नवग्रह' },
  { id: 'malas', labelEn: 'Malas', labelHi: 'मालाएं' },
  { id: 'bracelets', labelEn: 'Bracelets', labelHi: 'ब्रेसलेट' },
  { id: 'gemstones', labelEn: 'Gemstones', labelHi: 'रत्न' },
  { id: 'trees', labelEn: 'Crystal Trees & Decor', labelHi: 'क्रिस्टल ट्री व गृह सज्जा' },
  { id: 'yantras', labelEn: 'Yantras & Kawach', labelHi: 'सिद्ध यंत्र एवं कवच' },
  { id: 'rudraksha', labelEn: 'Sacred Rudraksha', labelHi: 'सिद्ध रुद्राक्ष' },
  { id: 'dhyan', labelEn: 'Dhyan & Pooja Essentials', labelHi: 'ध्यान एवं पूजा सामग्री' },
];

export interface ProductSizeVariantForm {
  id: string;
  label: string;
  price: number;
  originalPrice?: number;
  subtitle: string;
  spec?: string;
}

export interface ProductCertificateForm {
  imageUrl: string;
  thumbUrl?: string;
  labName: string;
  labCity?: string;
  reportNo: string;
  itemName?: string;
  verifyUrl?: string;
}

export interface ProductFormData {
  id?: string;
  name: string;
  nameHi?: string;
  tag?: string;
  tagHi?: string;
  category: string;
  categoryLabel?: string;
  price: number;
  originalPrice?: number;
  stock: number;
  inStock?: boolean;
  isFeatured?: boolean;
  desc: string;
  descHi?: string;
  image: string;
  planet?: string;
  chakra?: string;
  mantra?: string;
  mantraSiddhiPrice?: number;
  dayToWear?: string;
  beadSize?: string;
  sizeVariants?: ProductSizeVariantForm[];
  certificate?: ProductCertificateForm;
}

interface ProductFormModalProps {
  isOpen: boolean;
  product?: any | null; // null if creating new
  onClose: () => void;
  onSave: (data: ProductFormData, productId?: string) => Promise<void>;
  fullPage?: boolean;
}

export default function ProductFormModal({
  isOpen,
  product,
  onClose,
  onSave,
  fullPage = false,
}: ProductFormModalProps) {
  useScrollLock(isOpen && !fullPage);

  const isEditing = Boolean(product);

  const [name, setName] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [tag, setTag] = useState('');
  const [category, setCategory] = useState('bracelets');
  const [categories, setCategories] = useState<Array<{ id: string; labelEn: string; labelHi?: string }>>(DEFAULT_PRODUCT_CATEGORIES);
  const [manageModalOpen, setManageModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatLabel, setEditingCatLabel] = useState('');
  const [price, setPrice] = useState<number>(1399);
  const [originalPrice, setOriginalPrice] = useState<number>(2599);
  const [stock, setStock] = useState<number>(45);
  const [inStock, setInStock] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [desc, setDesc] = useState('');
  const [descHi, setDescHi] = useState('');
  const [image, setImage] = useState('');
  const [planet, setPlanet] = useState('Sun & Mars');
  const [chakra, setChakra] = useState('Solar Plexus (Manipura)');
  const [mantra, setMantra] = useState('ॐ सूर्याय नमः');
  const [mantraSiddhiPrice, setMantraSiddhiPrice] = useState<number>(251);
  const [beadSize, setBeadSize] = useState('8mm Natural Beads');

  // Bead Size Variants State
  const [enableSizeVariants, setEnableSizeVariants] = useState(false);
  const [sizeVariants, setSizeVariants] = useState<ProductSizeVariantForm[]>([
    { id: '8mm', label: '8mm Standard', price: 1399, originalPrice: 2599, subtitle: 'Daily Office & Home Wear', spec: '8mm Natural Beads' },
    { id: '10mm', label: '10mm Elevated', price: 1698, originalPrice: 3150, subtitle: 'Deep Sadhana & Meditation', spec: '10mm High-Vibration Beads' },
    { id: '12mm', label: '12mm Master', price: 1998, originalPrice: 3712, subtitle: 'Heavy Planetary Affliction', spec: '12mm Master Tantra Beads' },
  ]);

  // Lab Certificate State
  const [certImageUrl, setCertImageUrl] = useState('');
  const [certLabName, setCertLabName] = useState('RC Gems Laboratory');
  const [certLabCity, setCertLabCity] = useState('Jaipur');
  const [certReportNo, setCertReportNo] = useState('');
  const [certVerifyUrl, setCertVerifyUrl] = useState('');
  const [uploadingCert, setUploadingCert] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isTranslatingName, setIsTranslatingName] = useState(false);
  const [isTranslatingDesc, setIsTranslatingDesc] = useState(false);

  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, backendUrl]);

  const handleCertFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const token = getAuthToken();
    if (!token) {
      setUploadError('Admin authorization token required.');
      return;
    }
    setUploadingCert(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch(`${backendUrl}/api/content/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Certificate upload failed');
      setCertImageUrl(data.url);
    } catch (err: any) {
      setUploadError(err.message || 'Error uploading certificate image.');
    } finally {
      setUploadingCert(false);
    }
  };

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
      console.error('Product image upload error:', err);
      setUploadError(err.message || 'Error uploading product image.');
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (product) {
      setName(product.name || '');
      setNameHi(product.nameHi || '');
      setTag(product.tag || '');
      setCategory(product.category || 'bracelets');
      setPrice(typeof product.price === 'number' ? product.price : 1399);
      setOriginalPrice(typeof product.originalPrice === 'number' ? product.originalPrice : Math.round((product.price || 1399) * 1.5));
      setStock(typeof product.stock === 'number' ? product.stock : 50);
      setInStock(product.inStock !== false);
      setIsFeatured(Boolean(product.isFeatured));
      setDesc(product.desc || '');
      setDescHi(product.descHi || '');
      setImage(product.image || '');
      setPlanet(product.planet || 'Sun & Mars');
      setChakra(product.chakra || 'Solar Plexus (Manipura)');
      setMantra(product.mantra || 'ॐ सूर्याय नमः');
      setMantraSiddhiPrice(
        typeof product.mantraSiddhiPrice === 'number' && product.mantraSiddhiPrice >= 0
          ? product.mantraSiddhiPrice
          : 251
      );
      setBeadSize(product.beadSize || '8mm Natural Beads');

      if (Array.isArray(product.sizeVariants) && product.sizeVariants.length > 0) {
        setEnableSizeVariants(true);
        setSizeVariants(product.sizeVariants);
      } else {
        setEnableSizeVariants(false);
        setSizeVariants([
          { id: '8mm', label: '8mm Standard', price: product.price || 1399, originalPrice: product.originalPrice || 2599, subtitle: 'Daily Office & Home Wear', spec: '8mm Natural Beads' },
          { id: '10mm', label: '10mm Elevated', price: (product.price || 1399) + 299, originalPrice: (product.originalPrice || 2599) + 551, subtitle: 'Deep Sadhana & Meditation', spec: '10mm High-Vibration Beads' },
          { id: '12mm', label: '12mm Master', price: (product.price || 1399) + 599, originalPrice: (product.originalPrice || 2599) + 1113, subtitle: 'Heavy Planetary Affliction', spec: '12mm Master Tantra Beads' },
        ]);
      }

      setCertImageUrl(product.certificate?.imageUrl || '');
      setCertLabName(product.certificate?.labName || 'RC Gems Laboratory');
      setCertLabCity(product.certificate?.labCity || 'Jaipur');
      setCertReportNo(product.certificate?.reportNo || '');
      setCertVerifyUrl(product.certificate?.verifyUrl || '');
    } else {
      setName('');
      setNameHi('');
      setTag('');
      setCategory('vastu');
      setPrice(1399);
      setOriginalPrice(2599);
      setStock(50);
      setInStock(true);
      setIsFeatured(false);
      setDesc('');
      setDescHi('');
      setImage('');
      setPlanet('');
      setChakra('');
      setMantra('');
      setMantraSiddhiPrice(251);
      setBeadSize('');
      setEnableSizeVariants(true);
      setSizeVariants([
        { id: '8mm', label: '8mm Standard', price: 1399, originalPrice: 2599, subtitle: 'Daily Office & Home Wear', spec: '8mm Natural Beads' },
        { id: '10mm', label: '10mm Elevated', price: 1698, originalPrice: 3150, subtitle: 'Deep Sadhana & Meditation', spec: '10mm High-Vibration Beads' },
        { id: '12mm', label: '12mm Master', price: 1998, originalPrice: 3712, subtitle: 'Heavy Planetary Affliction', spec: '12mm Master Tantra Beads' },
      ]);
      setCertImageUrl('');
      setCertLabName('RC Gems Laboratory');
      setCertLabCity('Jaipur');
      setCertReportNo('');
      setCertVerifyUrl('');
    }
    setManageModalOpen(false);
    setNewCategoryName('');
    setEditingCatId(null);
    setEditingCatLabel('');
    setError(null);
  }, [product, isOpen]);

  const handleAddCustomCategory = () => {
    const label = newCategoryName.trim();
    if (!label) return;
    const slug =
      label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || `cat_${Date.now()}`;

    setCategories((prev) => {
      if (prev.some((c) => c.id === slug)) return prev;
      return [...prev, { id: slug, labelEn: label }];
    });
    setCategory(slug);
    setNewCategoryName('');
  };

  const handleSaveEditedCategory = (id: string) => {
    const trimmed = editingCatLabel.trim();
    if (!trimmed) return;
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, labelEn: trimmed } : c))
    );
    setEditingCatId(null);
    setEditingCatLabel('');
  };

  const handleDeleteCategory = (id: string) => {
    setCategories((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (category === id && next.length > 0) {
        setCategory(next[0].id);
      }
      return next;
    });
    if (editingCatId === id) {
      setEditingCatId(null);
      setEditingCatLabel('');
    }
  };

  // Auto-translate product name from English to Hindi (debounced)
  useEffect(() => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (isEditing && product?.name === name) return;

    const timer = setTimeout(async () => {
      setIsTranslatingName(true);
      try {
        const translated = await translateEnToHi(trimmed);
        if (translated) {
          setNameHi(translated);
        }
      } catch (err) {
        console.error('Error auto-translating product name:', err);
      } finally {
        setIsTranslatingName(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [name, isEditing, product?.name]);

  const handleTranslateNameNow = async (text?: string) => {
    const src = (text !== undefined ? text : name).trim();
    if (!src) return;
    setIsTranslatingName(true);
    try {
      const translated = await translateEnToHi(src);
      if (translated) {
        setNameHi(translated);
      }
    } catch (err) {
      console.error('Error translating product name:', err);
    } finally {
      setIsTranslatingName(false);
    }
  };

  // Auto-translate product description from English to Hindi (debounced)
  useEffect(() => {
    const trimmed = desc.trim();
    if (!trimmed) return;
    if (isEditing && product?.desc === desc) return;

    const timer = setTimeout(async () => {
      setIsTranslatingDesc(true);
      try {
        const translated = await translateEnToHi(trimmed);
        if (translated) {
          setDescHi(translated);
        }
      } catch (err) {
        console.error('Error auto-translating description:', err);
      } finally {
        setIsTranslatingDesc(false);
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [desc, isEditing, product?.desc]);

  const handleTranslateDescNow = async (text?: string) => {
    const src = (text !== undefined ? text : desc).trim();
    if (!src) return;
    setIsTranslatingDesc(true);
    try {
      const translated = await translateEnToHi(src);
      if (translated) {
        setDescHi(translated);
      }
    } catch (err) {
      console.error('Error translating description:', err);
    } finally {
      setIsTranslatingDesc(false);
    }
  };

  const handleNumericInput = (val: string, setter: (n: number) => void) => {
    const digitsOnly = val.replace(/\D/g, '');
    if (!digitsOnly) {
      setter(0);
      return;
    }
    const stripped = digitsOnly.replace(/^0+(?=\d)/, '');
    setter(Number(stripped));
  };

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Product name is required.');
      return;
    }
    if (!desc.trim()) {
      setError('Product description is required.');
      return;
    }
    if (price <= 0) {
      setError('Price must be greater than zero.');
      return;
    }
    if (!image.trim()) {
      setError('Please upload or provide a product image.');
      return;
    }

    setSaving(true);
    setError(null);
    const selectedCategoryObj = categories.find((c) => c.id === category);
    try {
      await onSave(
        {
          ...(product?.id ? { id: product.id } : {}),
          name: name.trim(),
          nameHi: nameHi.trim() || undefined,
          category,
          categoryLabel: selectedCategoryObj?.labelEn || undefined,
          price,
          stock,
          inStock: stock > 0,
          isFeatured: product?.isFeatured ?? false,
          desc: desc.trim(),
          descHi: descHi.trim() || undefined,
          image: image.trim(),
          planet: planet.trim() || undefined,
          chakra: chakra.trim() || undefined,
          mantra: mantra.trim() || undefined,
          mantraSiddhiPrice:
            Number.isFinite(Number(mantraSiddhiPrice)) && Number(mantraSiddhiPrice) >= 0
              ? Number(mantraSiddhiPrice)
              : 251,
          beadSize: beadSize.trim() || undefined,
          sizeVariants: enableSizeVariants
            ? sizeVariants
                .filter((v) => v.label.trim() && Number(v.price) > 0)
                .map((v) => ({
                  id: v.id.trim() || v.label.toLowerCase().replace(/[^a-z0-9]+/g, ''),
                  label: v.label.trim(),
                  price: Number(v.price),
                  subtitle: v.subtitle.trim(),
                  spec: v.spec?.trim() || undefined,
                }))
            : [],
          certificate:
            certImageUrl.trim() || certReportNo.trim()
              ? {
                  imageUrl: certImageUrl.trim(),
                  thumbUrl: certImageUrl.trim(),
                  labName: certLabName.trim() || 'RC Gems Laboratory',
                  labCity: certLabCity.trim() || 'Jaipur',
                  reportNo: certReportNo.trim(),
                  itemName: name.trim(),
                  verifyUrl: certVerifyUrl.trim() || undefined,
                }
              : undefined,
        },
        product?.id,
      );
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save product details.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const formContent = (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      data-lenis-prevent={fullPage ? undefined : 'true'}
      onWheel={fullPage ? undefined : handleFormWheel}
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
          {/* Card 1: Product Media & Visual Assets */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-stone-200/90 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-stone-200/70">
              <span className="text-[11px] sm:text-[12px] font-medium text-[#77727A]">
                {fullPage ? 'Product Reference & Media' : 'Product Media & Visual Asset'}
              </span>
              <span className="text-[11px] text-stone-600 font-medium">
                Upload Product Photo
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-center">
              {/* Image Preview Thumbnail */}
              <div className="relative w-28 h-24 rounded-xl overflow-hidden border border-stone-200 bg-[#FFFDF9] shrink-0 shadow-2xs flex items-center justify-center">
                {image.trim() ? (
                  <>
                    <img
                      src={image.startsWith('/api') ? `${backendUrl}${image}` : image}
                      alt="Product Preview"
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
              <p className="text-[11.5px] text-rose-600 font-semibold">{uploadError}</p>
            )}
          </div>

          {/* Card 2: Core Identification & Category */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Product Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => {
                    if (name.trim() && !nameHi.trim()) {
                      handleTranslateNameNow(name);
                    }
                  }}
                  placeholder="e.g. TIGER EYE BRACELET"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-medium text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                    Product Name (Hindi)
                  </label>
                  {isTranslatingName ? (
                    <span className="text-[10px] text-[#C65A32] font-semibold flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3 h-3 text-[#C65A32] animate-spin" />
                      <span>Translating...</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleTranslateNameNow()}
                      disabled={!name.trim() || isTranslatingName}
                      className="text-[10px] text-[#64143B] hover:underline font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                      title="Auto-translate name from English"
                    >
                      <Languages className="w-3 h-3 text-[#C65A32]" />
                      <span>Auto-translate</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={nameHi}
                  onChange={(e) => setNameHi(e.target.value)}
                  placeholder="उदा. टाइगर आई सिद्ध ब्रेसलेट"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-medium text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="w-full sm:w-fit sm:min-w-[250px] max-w-full space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                    Spiritual Category *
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
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs cursor-pointer"
                >
                  {categories.length > 0 ? (
                    categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.labelEn} {cat.labelHi ? `(${cat.labelHi})` : ''}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="vastu">Vastu Products (वास्तु उत्पाद)</option>
                      <option value="navgraha">Navgraha (नवग्रह)</option>
                      <option value="malas">Malas (मालाएं)</option>
                      <option value="bracelets">Bracelets (ब्रेसलेट)</option>
                      <option value="gemstones">Gemstones (रत्न)</option>
                      <option value="trees">Crystal Trees &amp; Decor (क्रिस्टल ट्री व गृह सज्जा)</option>
                      <option value="yantras">Yantras &amp; Kawach (सिद्ध यंत्र एवं कवच)</option>
                      <option value="rudraksha">Sacred Rudraksha (सिद्ध रुद्राक्ष)</option>
                      <option value="dhyan">Dhyan &amp; Pooja Essentials (ध्यान एवं पूजा सामग्री)</option>
                    </>
                  )}
                </select>
              </div>
            </div>
          </div>

          {/* Card 3: Sacred Description & Narrative (Moved right below Core Identification) */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                Description (English) *
              </label>
              <textarea
                rows={2}
                required
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                onBlur={() => {
                  if (desc.trim() && !descHi.trim()) {
                    handleTranslateDescNow(desc);
                  }
                }}
                placeholder="Comprehensive spiritual description of the consecrated gemstone bracelet..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs leading-relaxed"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Description (Hindi)
                </label>
                {isTranslatingDesc ? (
                  <span className="text-[10px] text-[#C65A32] font-semibold flex items-center gap-1 animate-pulse">
                    <Sparkles className="w-3 h-3 text-[#C65A32] animate-spin" />
                    <span>Translating...</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleTranslateDescNow()}
                    disabled={!desc.trim() || isTranslatingDesc}
                    className="text-[10px] text-[#64143B] hover:underline font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    title="Auto-translate description from English"
                  >
                    <Languages className="w-3 h-3 text-[#C65A32]" />
                    <span>Auto-translate</span>
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                value={descHi}
                onChange={(e) => setDescHi(e.target.value)}
                placeholder="प्राकृतिक रत्न का आध्यात्मिक महत्व एवं लाभ..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs leading-relaxed"
              />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (Lab Certificate on top, Pricing & Bead Size Variants below) */}
        <div className={fullPage ? 'lg:col-span-6 space-y-4' : 'space-y-3.5'}>
          {/* Lab Certificate & Authenticity */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-stone-200/90 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <span className="text-[11px] sm:text-[12px] font-medium text-[#77727A]">
                Lab Certificate &amp; Authenticity
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3.5 items-center">
              <div className="relative w-28 h-24 rounded-xl overflow-hidden border border-stone-200 bg-[#FFFDF9] shrink-0 shadow-2xs flex items-center justify-center">
                {certImageUrl.trim() ? (
                  <>
                    <img
                      src={certImageUrl.startsWith('/api') ? `${backendUrl}${certImageUrl}` : certImageUrl}
                      alt="Certificate Preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCertImageUrl('')}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/95 hover:bg-[#5B1835] text-stone-700 hover:text-white border border-stone-200 shadow-xs flex items-center justify-center transition-colors cursor-pointer"
                      title="Remove certificate image"
                      aria-label="Remove certificate image"
                    >
                      <X className="w-3.5 h-3.5 stroke-[2.25]" />
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-stone-600 gap-1 p-1 text-center">
                    <ShieldCheck className="w-6 h-6 stroke-1.5 text-[#64143B]/70" />
                    <span className="text-[10.5px] font-medium leading-tight">No Cert</span>
                  </div>
                )}
              </div>

              <div className="flex-1 w-full space-y-2">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFDF9] border border-stone-200 hover:bg-[#5B1835] hover:border-[#5B1835] hover:text-white active:scale-95 text-[#5B1835] font-semibold text-xs shadow-2xs cursor-pointer transition-all">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingCert ? 'Uploading...' : certImageUrl.trim() ? 'Change Certificate Image' : 'Upload Certificate Image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleCertFileUpload}
                    disabled={uploadingCert}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Pricing & Stock Inventory */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-stone-200/90 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <span className="text-[11px] sm:text-[12px] font-medium text-[#77727A]">
                Pricing &amp; Inventory Control
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Selling Price (₹) *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  value={price}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) =>
                    handleNumericInput(e.target.value, (newPrice) => {
                      setPrice(newPrice);
                      setSizeVariants((prev) =>
                        prev.map((v, i) => ({
                          ...v,
                          price: i === 0 ? newPrice : newPrice + i * 299,
                        }))
                      );
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-medium font-sans tabular-nums text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Mantra Siddhi Price (₹)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={mantraSiddhiPrice}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => handleNumericInput(e.target.value, setMantraSiddhiPrice)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-medium font-sans tabular-nums text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Inventory Stock Count *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  value={stock}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => handleNumericInput(e.target.value, setStock)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FFFDF9] text-xs sm:text-[13px] font-medium font-sans tabular-nums text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* Bead Size Variants & Pricing (No MRP) */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-[#FFFDF9] border border-stone-200/90 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70 gap-2 flex-wrap">
              <span className="text-[11px] sm:text-[12px] font-medium text-[#77727A]">
                Bead Size Variants &amp; Pricing
              </span>
              <label className="inline-flex items-center gap-2 cursor-pointer text-[11.5px] font-medium text-[#29252A]">
                <input
                  type="checkbox"
                  checked={enableSizeVariants}
                  onChange={(e) => setEnableSizeVariants(e.target.checked)}
                  className="w-4 h-4 rounded border-[#E7E2E0] text-[#64143B] focus:ring-[#64143B] cursor-pointer"
                />
                <span>Enable Bead Size Options</span>
              </label>
            </div>

            {enableSizeVariants ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {sizeVariants.map((variant, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#E7E2E0] space-y-2 relative"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-[10.5px] font-medium text-[#77727A]">Size Label</label>
                        <button
                          type="button"
                          onClick={() => setSizeVariants((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1 rounded text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Remove size"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={variant.label}
                        onChange={(e) => {
                          const next = [...sizeVariants];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setSizeVariants(next);
                        }}
                        placeholder="e.g. 8mm Standard"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E2E0] bg-[#FFFDF9] text-xs font-medium text-[#29252A] focus:outline-none focus:border-[#64143B]"
                      />
                      <div className="space-y-1">
                        <label className="text-[10.5px] font-medium text-[#77727A] block">Price (₹)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={variant.price}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            handleNumericInput(e.target.value, (val) => {
                              const next = [...sizeVariants];
                              next[idx] = { ...next[idx], price: val };
                              setSizeVariants(next);
                              if (idx === 0) setPrice(val);
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E7E2E0] bg-[#FFFDF9] text-xs font-medium font-sans tabular-nums text-[#29252A] focus:outline-none focus:border-[#64143B]"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSizeVariants((prev) => [
                      ...prev,
                      {
                        id: `size-${prev.length + 1}`,
                        label: '',
                        price: price || 1399,
                        subtitle: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF0EB] border border-[#F5DDD2] hover:bg-[#F5DDD2] text-[#C65A32] font-semibold text-xs cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Size Variant</span>
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-[#77727A]">
                Bead size selector is disabled for this product (single base price will be shown).
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 3. Action Buttons Footer */}
      <div className="shrink-0 pt-4 pb-1 border-t border-stone-200 flex items-center justify-end gap-3">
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
              <span>Saving Product...</span>
            </>
          ) : (
            <>
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{isEditing ? 'Save Changes' : 'Create Product'}</span>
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
          {categories.map((cat) => {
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
                      {cat.labelEn}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditingCatLabel(cat.labelEn);
                        }}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-[#5B1835] hover:bg-[#5B1835]/5 transition-colors cursor-pointer"
                        title="Edit category"
                        aria-label={`Edit ${cat.labelEn}`}
                      >
                        <Pencil className="w-3.5 h-3.5 stroke-[1.9]" />
                      </button>
                      <button
                        type="button"
                        disabled={categories.length <= 1}
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-[#5B1835] hover:bg-[#5B1835]/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        title="Delete category"
                        aria-label={`Delete ${cat.labelEn}`}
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
              {isEditing ? 'Edit Product' : 'Add Product'}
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
                {isEditing ? 'Edit Product Details' : 'Create New Product'}
              </h2>
              {isEditing && product?.id && (
                <span className="text-xs text-white/85 font-mono">
                  #PROD-{String(product.id).slice(0, 8).toUpperCase()}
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
      <div
        data-lenis-prevent="true"
        onWheel={handleFormWheel}
        className="relative w-full max-w-3xl max-h-[calc(100dvh-24px)] flex flex-col rounded-3xl bg-[#FAF8F5] border border-[#E7E2E0] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 bg-[#64143B] text-white flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-white flex items-center justify-center shrink-0">
              <Package className="w-5 h-5 text-white stroke-[1.75]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[20px] sm:text-[22px] font-semibold text-white tracking-tight leading-tight truncate">
                {isEditing ? 'Edit Sacred Store Product' : 'Add New Sacred Store Product'}
              </h2>
              <p className="text-[12px] sm:text-[13px] text-white/80 truncate mt-0.5 font-normal">
                {isEditing
                  ? `Editing "${product?.name || 'Product'}" • Ref: #PROD-${(product?.id || '').slice(0, 8).toUpperCase()}`
                  : 'Configure energized gemstone bracelet, inventory & spiritual details'}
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
