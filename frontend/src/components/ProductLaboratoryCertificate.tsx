'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import {
  Check,
  ExternalLink,
  Download,
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sparkles,
  Maximize2,
  Globe,
} from 'lucide-react';
import { ProductItem, formatTitleCase } from '../data/products';
import { useLanguage } from '../context/LanguageContext';

interface ProductLaboratoryCertificateProps {
  product: ProductItem;
  className?: string;
}

export const ProductLaboratoryCertificate: React.FC<ProductLaboratoryCertificateProps> = ({
  product,
  className = '',
}) => {
  const { t } = useLanguage();

  // When certificate is not uploaded, do not render this section (non-existent)
  if (!product.certificate || !product.certificate.imageUrl) {
    return null;
  }
  const cert = product.certificate;

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const openLightbox = () => {
    setZoomLevel(1);
    setLightboxOpen(true);
  };

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
    setZoomLevel(1);
    triggerRef.current?.focus();
  }, []);

  // Keyboard navigation: Escape to close and focus trapping
  useEffect(() => {
    if (!lightboxOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'Tab') {
        if (!modalRef.current) return;
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, closeLightbox]);

  // Handle scroll zoom inside modal
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setZoomLevel((prev) => Math.min(prev + 0.25, 3));
    } else {
      setZoomLevel((prev) => Math.max(prev - 0.25, 1));
    }
  };

  // Structured fields: report no., item, weight, colour, hardness, RI, SG, issued to
  const fields = [
    {
      key: 'reportNo',
      label: t('Report No.', 'रिपोर्ट संख्या'),
      value: <span className="font-mono tracking-wider font-bold text-[#0F1111]">{cert.reportNo}</span>,
    },
    {
      key: 'item',
      label: t('Item', 'उत्पाद विवरण'),
      value: cert.itemName,
    },
    {
      key: 'weight',
      label: t('Weight / Quantity', 'मात्रा / वजन'),
      value: cert.quantity || '1 pcs',
    },
    {
      key: 'colour',
      label: t('Colour', 'रंग'),
      value: cert.colour,
    },
    {
      key: 'hardness',
      label: t('Hardness (Mohs)', 'कठोरता (Hardness)'),
      value: cert.hardness,
    },
    {
      key: 'refractiveIndex',
      label: t('Refractive Index (RI)', 'अपवर्तनांक (RI)'),
      value: cert.refractiveIndex,
    },
    {
      key: 'specificGravity',
      label: t('Specific Gravity (SG)', 'विशिष्ट घनत्व (SG)'),
      value: cert.specificGravity,
    },
    {
      key: 'issuedTo',
      label: t('Issued To', 'जारीकर्ता'),
      value: cert.issuedTo,
    },
  ].filter((f) => Boolean(f.value));

  const imageAlt = `Laboratory report ${cert.reportNo} for ${cert.itemName}, issued by ${cert.labName}`;

  return (
    <section
      id="laboratory-certificate"
      className={`mt-10 sm:mt-14 p-6 sm:p-10 rounded-[16px] border border-[#EFE3D6] bg-[#FFF8EE] shadow-[0_2px_10px_rgba(60,30,20,0.06)] ${className}`}
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-5 border-b border-[#EFE3D6]">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-[#0B7C74]/10 text-[#0B7C74] flex items-center justify-center shrink-0 mt-0.5">
            <Check className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div>
            <h2 className="font-serif font-semibold text-[22px] sm:text-[26px] text-[#2B1B22] leading-tight">
              {t('Laboratory Certificate', 'जेमोलॉजिकल प्रयोगशाला प्रमाण पत्र')}
            </h2>
            {/* User requirement: Short line under heading */}
            <p className="text-[13.5px] sm:text-[14px] font-sans font-medium text-[#6B5B62] mt-1">
              {t(
                'Every piece ships with its original laboratory card.',
                'प्रत्येक सिद्ध उत्पाद अपने मूल प्रयोगशाला कार्ड के साथ भेजा जाता है।'
              )}
            </p>
          </div>
        </div>

        <a
          href={cert.verifyUrl || 'https://www.rcglonline.com'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#EFE3D6] text-xs font-semibold text-[#0B7C74] hover:border-[#0B7C74]/50 shadow-2xs transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#0B7C74]" />
          <span>{cert.labName || 'RC Gems Laboratory'}</span>
          <span className="text-stone-300 font-normal">|</span>
          <span className="text-[11px] underline">www.rcglonline.com</span>
          <ExternalLink className="w-3 h-3 opacity-70" />
        </a>
      </div>

      {/* Main Two-Column Layout (Desktop: large image on left ~560px wide, details on right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        
        {/* Left Column: Certificate Image shown large (~560px wide, readable at natural size) */}
        <div className="lg:col-span-6 w-full flex flex-col items-center space-y-3.5">
          <div
            onClick={openLightbox}
            className="group relative w-full max-w-[560px] aspect-[16/10.5] bg-white rounded-xl border border-[#EFE3D6] p-2 sm:p-2.5 overflow-hidden shadow-sm cursor-pointer hover:border-[#0B7C74]/50 transition-colors focus:outline-none"
            aria-label={t('Click to enlarge certificate image', 'प्रमाण पत्र बड़ा करके देखें')}
          >
            <div className="relative w-full h-full">
              <Image
                src={cert.imageUrl}
                alt={imageAlt}
                fill
                sizes="(max-width: 768px) 100vw, 560px"
                className="object-contain transition-transform duration-200 group-hover:scale-[1.01]"
                priority={false}
              />
            </div>
            
            {/* Subtle Zoom Hint overlay */}
            <div className="absolute bottom-3 right-3 bg-white/95 border border-[#EFE3D6] px-2.5 py-1 rounded-md text-[11px] font-sans font-semibold text-[#2B1B22] shadow-xs flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <ZoomIn className="w-3 h-3 text-[#0B7C74]" />
              <span>{t('View full size', 'पूर्ण आकार देखें')}</span>
            </div>
          </div>

          {/* User requirement: "View full size" button below image */}
          <button
            ref={triggerRef}
            type="button"
            onClick={openLightbox}
            className="w-full max-w-[560px] h-[44px] rounded-xl border border-[#2B1B22] text-[#2B1B22] hover:bg-white text-[13.5px] font-sans font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs active:scale-98"
          >
            <Maximize2 className="w-4 h-4 text-[#0B7C74]" />
            <span>{t('View full size', 'पूर्ण आकार देखें')}</span>
          </button>
        </div>

        {/* Right Column: Key Details Definition List as real text */}
        <div className="lg:col-span-6 w-full flex flex-col justify-between space-y-6">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
            {fields.map((f) => (
              <div key={f.key} className="border-b border-[#EFE3D6] pb-2">
                <dt className="text-[12px] font-sans font-semibold uppercase tracking-[0.05em] text-[#6B5B62]">
                  {f.label}
                </dt>
                <dd className="text-[15px] sm:text-[16px] font-sans font-semibold text-[#2B1B22] mt-0.5 break-words">
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Verification Portal and Download Actions */}
          <div className="space-y-4 pt-1">
            <div className="flex flex-wrap items-center gap-3.5">
              <a
                href={cert.verifyUrl || 'https://www.rcglonline.com'}
                target="_blank"
                rel="noopener noreferrer"
                className="h-[40px] px-4 rounded-xl border border-[#0B7C74]/30 bg-[#0B7C74]/5 hover:bg-[#0B7C74]/10 text-[#0B7C74] text-[13px] font-sans font-semibold inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#0B7C74]" />
                <span>{t('Verify on RCGL Portal (www.rcglonline.com)', 'RCGL पोर्टल पर सत्यापित करें')}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-70" />
              </a>

              {cert.pdfUrl && (
                <a
                  href={cert.pdfUrl}
                  download={`Certificate_${cert.reportNo || 'AstroVD'}.webp`}
                  className="h-[40px] px-4 rounded-xl border border-[#EFE3D6] bg-white hover:bg-stone-50 text-[#2B1B22] text-[13px] font-sans font-semibold inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#0B7C74]" />
                  <span>{t('Download certificate', 'प्रमाण पत्र डाउनलोड')}</span>
                </a>
              )}
            </div>

            <p className="text-[12.5px] sm:text-[13px] font-sans text-[#6B5B62] flex items-center gap-2 pt-2 border-t border-[#EFE3D6]/70">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0B7C74]" />
              <span>
                {t(
                  'Physical embossed certificate card with verifiable QR code included in your parcel.',
                  'सत्यापन योग्य क्यूआर कोड युक्त भौतिक लेमिनेटेड कार्ड आपके पार्सल में शामिल है।'
                )}
              </span>
            </p>
          </div>
        </div>

      </div>

      {/* Lightbox Modal (White 90% overlay, Esc closes, scroll/pinch zoom, focus trap) */}
      {lightboxOpen && (
        <div
          ref={modalRef}
          role="dialog"
          aria-modal="true"
          aria-label={imageAlt}
          className="fixed inset-0 z-50 bg-white/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8 animate-fadeIn"
          style={{ transitionDuration: '150ms' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
        >
          {/* Top Bar Controls */}
          <div className="absolute top-4 right-4 sm:top-6 sm:right-6 flex items-center gap-2 z-10">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(z + 0.3, 3))}
              className="p-2.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors shadow-sm cursor-pointer"
              aria-label="Zoom in"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(z - 0.3, 1))}
              className="p-2.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors shadow-sm cursor-pointer"
              aria-label="Zoom out"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel(1)}
              className="p-2.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors shadow-sm cursor-pointer"
              aria-label="Reset zoom"
              title="Reset zoom"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={closeLightbox}
              className="p-2.5 rounded-full bg-[#2B1B22] text-white hover:bg-stone-800 transition-colors shadow-md cursor-pointer ml-2"
              aria-label="Close"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Centered Image Container */}
          <div
            onWheel={handleWheel}
            className="relative max-w-[90vw] max-h-[90vh] overflow-auto flex items-center justify-center cursor-grab active:cursor-grabbing p-2"
          >
            <div
              style={{
                transform: `scale(${zoomLevel})`,
                transition: 'transform 150ms ease-out',
                transformOrigin: 'center center',
              }}
              className="relative max-w-[90vw] max-h-[85vh] rounded-xl shadow-2xl border border-stone-200/80 bg-white overflow-hidden"
            >
              <Image
                src={cert.imageUrl}
                alt={imageAlt}
                width={1600}
                height={1054}
                className="w-auto h-auto max-h-[85vh] max-w-[90vw] object-contain select-none"
                priority
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
