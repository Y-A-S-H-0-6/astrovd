'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  FileText,
  User,
  Tag,
  Clock,
  Calendar,
  Layers,
  Languages,
  Check,
} from 'lucide-react';
import { getAuthToken } from '../../../lib/auth';
import { useScrollLock } from '../../../lib/scrollLock';

export interface BlogPostItem {
  id: string;
  title: string;
  titleHi: string;
  category: string;
  categoryHi: string;
  author: string;
  authorHi: string;
  authorRole: string;
  authorRoleHi: string;
  date: string;
  dateHi: string;
  readTime: string;
  readTimeHi: string;
  image: string;
  excerpt: string;
  excerptHi: string;
  content: string[];
  contentHi: string[];
  keyTakeaways: string[];
  keyTakeawaysHi: string[];
  isPublished?: boolean;
}

interface BlogManageModalProps {
  isOpen: boolean;
  onClose: () => void;
  postToEdit: BlogPostItem | null;
  onSaved: (savedPost: BlogPostItem) => void;
}

export default function BlogManageModal({
  isOpen,
  onClose,
  postToEdit,
  onSaved,
}: BlogManageModalProps) {
  useScrollLock(isOpen);

  const isEdit = Boolean(postToEdit);

  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [category, setCategory] = useState('Vedic Jyotish');
  const [categoryHi, setCategoryHi] = useState('वैदिक ज्योतिष');
  const [author, setAuthor] = useState('Dr. Pandit Vishal Dubey');
  const [authorHi, setAuthorHi] = useState('डॉ. पंडित विशाल दुबे');
  const [authorRole, setAuthorRole] = useState('PhD, Jyotishacharya');
  const [authorRoleHi, setAuthorRoleHi] = useState('पीएचडी, ज्योतिषाचार्य');
  const [date, setDate] = useState('');
  const [dateHi, setDateHi] = useState('');
  const [readTime, setReadTime] = useState('6 min read');
  const [readTimeHi, setReadTimeHi] = useState('6 मिनट पठन');
  const [image, setImage] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [excerptHi, setExcerptHi] = useState('');
  const [contentText, setContentText] = useState('');
  const [contentTextHi, setContentTextHi] = useState('');
  const [takeawaysText, setTakeawaysText] = useState('');
  const [takeawaysTextHi, setTakeawaysTextHi] = useState('');
  const [isPublished, setIsPublished] = useState(true);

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
    if (postToEdit) {
      setTitle(postToEdit.title || '');
      setTitleHi(postToEdit.titleHi || '');
      setCategory(postToEdit.category || 'Vedic Jyotish');
      setCategoryHi(postToEdit.categoryHi || 'वैदिक ज्योतिष');
      setAuthor(postToEdit.author || 'Dr. Pandit Vishal Dubey');
      setAuthorHi(postToEdit.authorHi || 'डॉ. पंडित विशाल दुबे');
      setAuthorRole(postToEdit.authorRole || 'PhD, Jyotishacharya');
      setAuthorRoleHi(postToEdit.authorRoleHi || 'पीएचडी, ज्योतिषाचार्य');
      setDate(postToEdit.date || '');
      setDateHi(postToEdit.dateHi || '');
      setReadTime(postToEdit.readTime || '6 min read');
      setReadTimeHi(postToEdit.readTimeHi || '6 मिनट पठन');
      setImage(postToEdit.image || '');
      setExcerpt(postToEdit.excerpt || '');
      setExcerptHi(postToEdit.excerptHi || '');
      setContentText(Array.isArray(postToEdit.content) ? postToEdit.content.join('\n\n') : '');
      setContentTextHi(Array.isArray(postToEdit.contentHi) ? postToEdit.contentHi.join('\n\n') : '');
      setTakeawaysText(Array.isArray(postToEdit.keyTakeaways) ? postToEdit.keyTakeaways.join('\n') : '');
      setTakeawaysTextHi(Array.isArray(postToEdit.keyTakeawaysHi) ? postToEdit.keyTakeawaysHi.join('\n') : '');
      setIsPublished(postToEdit.isPublished !== false);
    } else {
      setTitle('');
      setTitleHi('');
      setCategory('Vedic Jyotish');
      setCategoryHi('वैदिक ज्योतिष');
      setAuthor('Dr. Pandit Vishal Dubey');
      setAuthorHi('डॉ. पंडित विशाल दुबे');
      setAuthorRole('PhD, Jyotishacharya');
      setAuthorRoleHi('पीएचडी, ज्योतिषाचार्य');
      const now = new Date();
      setDate(now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
      setDateHi('आज');
      setReadTime('6 min read');
      setReadTimeHi('6 मिनट पठन');
      setImage('');
      setExcerpt('');
      setExcerptHi('');
      setContentText('');
      setContentTextHi('');
      setTakeawaysText('');
      setTakeawaysTextHi('');
      setIsPublished(true);
    }
    setFormError(null);
    setUploadError(null);
  }, [postToEdit, isOpen]);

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

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const token = getAuthToken();
    if (!token) {
      setUploadError('Admin authentication required to upload image.');
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      setUploadError('Invalid format. Please upload JPEG, PNG, WebP, GIF, or SVG.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File size exceeds 10MB limit.');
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
      console.error('Upload error:', err);
      setUploadError(err.message || 'Failed to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setFormError('Article Title (English) is required.');
      return;
    }
    if (!excerpt.trim()) {
      setFormError('Article Excerpt (English summary) is required.');
      return;
    }
    if (!image.trim()) {
      setFormError('Please upload or provide an article cover image.');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setFormError('Admin authentication token missing. Please sign in as Admin.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const contentParagraphs = contentText
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);

    const contentParagraphsHi = contentTextHi
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);

    const takeawaysList = takeawaysText
      .split('\n')
      .map((t) => t.trim())
      .filter(Boolean);

    const takeawaysListHi = takeawaysTextHi
      .split('\n')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title: title.trim(),
      titleHi: titleHi.trim() || title.trim(),
      category: category.trim(),
      categoryHi: categoryHi.trim() || category.trim(),
      author: author.trim(),
      authorHi: authorHi.trim() || author.trim(),
      authorRole: authorRole.trim(),
      authorRoleHi: authorRoleHi.trim() || authorRole.trim(),
      date: date.trim() || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      dateHi: dateHi.trim() || 'आज',
      readTime: readTime.trim() || '5 min read',
      readTimeHi: readTimeHi.trim() || '5 मिनट पठन',
      image: image.trim(),
      excerpt: excerpt.trim(),
      excerptHi: excerptHi.trim() || excerpt.trim(),
      content: contentParagraphs.length > 0 ? contentParagraphs : [excerpt.trim()],
      contentHi: contentParagraphsHi.length > 0 ? contentParagraphsHi : [excerptHi.trim() || excerpt.trim()],
      keyTakeaways: takeawaysList,
      keyTakeawaysHi: takeawaysListHi,
      isPublished,
    };

    try {
      const endpoint = isEdit
        ? `${backendUrl}/api/content/blog/${postToEdit?.id}`
        : `${backendUrl}/api/content/blog`;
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
        throw new Error(data.message || `Failed to ${isEdit ? 'update' : 'create'} blog article`);
      }

      onSaved(data);
      onClose();
    } catch (err: any) {
      console.error('Save blog post error:', err);
      setFormError(err.message || 'Error saving blog post.');
    } finally {
      setSubmitting(false);
    }
  };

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
              <FileText className="w-5 h-5 text-white stroke-[1.75]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[20px] sm:text-[22px] font-semibold text-white tracking-tight leading-tight truncate">
                {isEdit ? 'Edit Sacred Discourse / Article' : 'Compose New Sacred Article'}
              </h2>
              <p className="text-[12px] sm:text-[13px] text-white/80 truncate mt-0.5 font-normal">
                {isEdit
                  ? `Editing "${postToEdit?.title || 'Article'}" • Ref: #BLOG-${(postToEdit?.id || '').slice(0, 8).toUpperCase()}`
                  : 'Compose and publish Vedic knowledge, astrology discourses & rituals'}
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

        {/* 2. Scrollable Form Body */}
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

          {/* Card 1: Article Cover Image & Visual */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-white border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                  ARTICLE COVER IMAGE &amp; VISUAL ASSET
                </span>
              </div>
              <span className="text-[11px] text-[#77727A] font-normal">
                Direct Upload or Public URL
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3.5 items-center">
              {/* Image Preview Thumbnail */}
              <div className="relative w-32 h-24 rounded-xl overflow-hidden border border-[#E7E2E0] bg-[#FAF9F7] shrink-0 shadow-2xs flex items-center justify-center">
                {image.trim() ? (
                  <img
                    src={image.startsWith('/api') ? `${backendUrl}${image}` : image}
                    alt="Cover Preview"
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

              {/* URL Input & Upload Button */}
              <div className="flex-1 w-full space-y-2">
                <input
                  type="text"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="Enter image URL or upload image file below..."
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
                    Max 10MB (JPEG, PNG, WebP, GIF, SVG)
                  </span>
                </div>
              </div>
            </div>

            {uploadError && (
              <p className="text-[11px] text-rose-600 font-semibold">{uploadError}</p>
            )}
          </div>

          {/* Card 2: Article Title & Taxonomy */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-white border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                  ARTICLE HEADLINE &amp; TAXONOMY
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Article Title (English) *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Major Planetary Transits of 2026..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Article Title (Hindi - शीर्षक)
                </label>
                <input
                  type="text"
                  value={titleHi}
                  onChange={(e) => setTitleHi(e.target.value)}
                  placeholder="उदा. 2026 के प्रमुख ग्रह गोचर एवं उनका प्रभाव..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Category *
                </label>
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. Vedic Jyotish"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Read Time
                </label>
                <input
                  type="text"
                  value={readTime}
                  onChange={(e) => setReadTime(e.target.value)}
                  placeholder="e.g. 6 min read"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Date Display
                </label>
                <input
                  type="text"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  placeholder="e.g. Oct 23, 2026"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* Card 3: Author & Credentials */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-white border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                  AUTHOR &amp; SPIRITUAL CREDENTIALS
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Author Name
                </label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Dr. Pandit Vishal Dubey"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                  Author Role / Credentials
                </label>
                <input
                  type="text"
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  placeholder="e.g. PhD, Jyotishacharya"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* Card 4: Short Excerpt & Key Takeaways */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-white border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                  SHORT EXCERPT &amp; CORE TAKEAWAYS
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                Short Excerpt (English summary) *
              </label>
              <textarea
                rows={2}
                required
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="2-3 sentences summarizing the discourse..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs leading-relaxed"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] sm:text-[12px] font-medium text-[#77727A] block">
                Key Takeaways (One bullet point per line)
              </label>
              <textarea
                rows={2}
                value={takeawaysText}
                onChange={(e) => setTakeawaysText(e.target.value)}
                placeholder="One core takeaway per line..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs leading-relaxed"
              />
            </div>
          </div>

          {/* Card 5: Full Article Content */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-white border border-[#E7E2E0] shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E7E2E0]/70">
              <div className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#C65A32] stroke-[2] shrink-0" />
                <span className="text-[11px] sm:text-[12px] font-semibold text-[#64143B] uppercase tracking-wider">
                  FULL ARTICLE BODY &amp; DISCOURSE
                </span>
              </div>
              <span className="text-[11px] text-[#77727A] font-normal">
                Separate paragraphs with blank lines
              </span>
            </div>

            <div className="space-y-1">
              <textarea
                rows={6}
                value={contentText}
                onChange={(e) => setContentText(e.target.value)}
                placeholder="Detailed discourse text. Write paragraphs separated by blank lines..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] text-[#29252A] placeholder:text-[#A09A9D] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 shadow-2xs leading-relaxed font-sans"
              />
            </div>

            <div className="pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#29252A]">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="w-4 h-4 rounded border-[#E7E2E0] text-[#64143B] focus:ring-[#64143B] cursor-pointer"
                />
                <span>Publish immediately (active and visible to seekers)</span>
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
                  <span>Saving Article...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{isEdit ? 'Save Changes' : 'Activate & Save Article'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
