'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  Award,
  BadgeCheck,
  Flame,
  RotateCcw,
  CheckCircle2,
  FileCheck2,
  QrCode,
  X,
  ExternalLink,
  Sparkles,
  Package,
} from 'lucide-react';
import { ProductItem, formatTitleCase } from '../data/products';
import { useLanguage } from '../context/LanguageContext';

interface ProductCertificationSectionProps {
  product: ProductItem;
  className?: string;
}

export const ProductCertificationSection: React.FC<ProductCertificationSectionProps> = ({
  product,
  className = '',
}) => {
  const { t, language } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);

  const prodName = language === 'hi' && product.nameHi ? product.nameHi : formatTitleCase(product.name);
  const rawId = (product.id || 'SULEMANI_HAKIK').toUpperCase().replace(/-/g, '_');
  const certId = `AV-GSL-2024-${rawId}`;

  // Derive mineral and astrological details
  const isSulemani = product.id.toLowerCase().includes('sulemani') || product.name.toLowerCase().includes('sulemani');
  const mineralName = isSulemani
    ? '100% Natural Agate'
    : product.name.toLowerCase().includes('tiger')
    ? '100% Natural Golden Tiger Eye'
    : product.name.toLowerCase().includes('tourmaline')
    ? '100% Natural Black Tourmaline'
    : '100% Natural Mineral Gemstone';

  const celestialBody = isSulemani
    ? 'Rahu & Saturn (Protection from Malevolent Transits)'
    : product.planet
    ? `${product.planet} (Vedic Planetary Alignment)`
    : 'Rahu & Saturn (Protection from Malevolent Transits)';

  return (
    <section
      id="product-certification"
      className={`mt-14 pt-10 border-t border-amber-200/60 bg-gradient-to-b from-[#FFFDF9] via-[#FAF7F2] to-[#FFFDF9] -mx-4 sm:-mx-6 px-4 sm:px-8 rounded-3xl py-10 shadow-xs ${className}`}
    >
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-10">
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
          {t('Sacred Consecration & Gemological Certification', 'सिद्ध प्राण-प्रतिष्ठा एवं जेमोलॉजिकल प्रमाणन')}
        </h2>
        <p className="text-xs sm:text-sm text-stone-600 leading-relaxed max-w-xl mx-auto">
          {t(
            'Every sacred item from AstroVD undergoes a strict dual validation: independent gemological mineral testing for natural purity and traditional Vedic Prana-Pratishtha consecration before dispatch.',
            'AstroVD का प्रत्येक सिद्ध उत्पाद दोहरे परीक्षण से गुजरता है: खनिज शुद्धता हेतु स्वतंत्र जेमोलॉजिकल जांच एवं वैदिक आचार्यों द्वारा विधिपूर्वक प्राण-प्रतिष्ठा।'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        
        {/* ================= LEFT: OFFICIAL GEMOLOGICAL CERTIFICATE PREVIEW CARD (MATCHING SCREENSHOT 3) ================= */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl bg-[#FFFDF9] border border-[#E5D7B7] shadow-sm p-6 sm:p-8 relative overflow-hidden">
          
          {/* Subtle Watermark Mandala Seal */}
          <div className="absolute -right-12 -bottom-12 w-48 h-48 opacity-[0.03] pointer-events-none border-8 border-[#492D2C] rounded-full" />

          {/* Certificate Header Banner */}
          <div className="border-b border-stone-200 pb-4 flex items-start justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold tracking-widest text-[#851D3F] uppercase block">
                {t('INDEPENDENT LAB GEMOLOGICAL TESTING', 'स्वतंत्र अधिकृत प्रयोगशाला जेमोलॉजिकल परीक्षण')}
              </span>
              <h3 className="font-serif text-base sm:text-lg font-bold text-stone-900">
                {t('Certificate of Authenticity & Prana-Pratishtha', 'शुद्धता एवं प्राण-प्रतिष्ठा प्रमाण पत्र')}
              </h3>
              <p className="text-[10.5px] text-stone-500 mt-0.5">
                {t('Affiliated with International Gem Society Standards', 'इंटरनेशनल जेम सोसाइटी मानकों से संबद्ध')}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t('Certified Authentic', 'प्रमाणित शुद्ध')}</span>
              </span>
            </div>
          </div>

          {/* Technical Examination Data Table */}
          <div className="py-5 space-y-3 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-500 font-medium">{t('Tested Specimen', 'परीक्षित उत्पाद')}</span>
              <span className="font-bold text-stone-900">{prodName} ({mineralName})</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-500 font-medium">{t('Mineral Identification', 'खनिज पहचान')}</span>
              <span className="font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 text-[11px]">
                {t('100% Natural, Unheated & Untreated', '100% प्राकृतिक, शुद्ध व अप्रसंस्कृत')}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-500 font-medium">{t('Bead Size / Dimension', 'आकार व माप')}</span>
              <span className="font-semibold text-stone-800">{product.beadSize || t('8mm Banded Black Agate', '8 मिमी प्राकृतिक मनके')}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-500 font-medium">{t('Chakra Activation', 'संबद्ध चक्र')}</span>
              <span className="font-semibold text-stone-800">{product.chakra || t('Root Chakra (Muladhara)', 'मूलाधार चक्र')}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-500 font-medium">{t('Ruling Celestial Body', 'स्वामी ग्रह')}</span>
              <span className="font-semibold text-stone-800">{celestialBody}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-stone-100">
              <span className="text-stone-500 font-medium">{t('Consecration Ritual', 'प्राण-प्रतिष्ठा विधि')}</span>
              <span className="font-semibold text-[#851D3F]">
                {t('108 Vedic Suktam Mantras Consecration', '108 वैदिक सूक्त पाठ द्वारा प्राण-प्रतिष्ठा')}
              </span>
            </div>
          </div>

          {/* Certificate Footer / Seal & Signature (Matching Screenshot 3) */}
          <div className="pt-4 border-t border-stone-200 flex items-center justify-between gap-4">
            
            {/* Golden Oval Dashed Vedic Seal */}
            <div className="flex items-center gap-3">
              <div className="px-3 py-1.5 rounded-full border-2 border-dashed border-[#D97706] bg-amber-50/80 flex items-center justify-center shrink-0 shadow-2xs">
                <span className="font-serif font-black text-[11px] tracking-wider text-[#92400E]">
                  VEDIC SEAL
                </span>
              </div>
              <div className="text-[10px] leading-tight">
                <span className="font-bold text-stone-900 block">{t('Vedic Shastra Samman Certified', 'वैदिक शास्त्र सम्मत प्रमाणित')}</span>
                <span className="text-stone-500">{t('Unique QR code & physical card included in parcel', 'विशिष्ट क्यूआर कोड एवं भौतिक कार्ड पार्सल में शामिल')}</span>
              </div>
            </div>

            {/* View Full Certificate Modal Trigger */}
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-stone-800 bg-white hover:bg-stone-50 border border-stone-300 flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-[#851D3F]" />
              <span>{t('View Full Certificate', 'View Full Certificate')}</span>
            </button>
          </div>
        </div>

        {/* ================= RIGHT: 4 SACRED VERIFICATION CARDS (MATCHING SCREENSHOT 3) ================= */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3.5">
          
          {/* Card 1: Govt. Accredited Lab Tested */}
          <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-2xs hover:border-emerald-300 transition-all flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0 border border-teal-200">
              <span className="text-lg">🔬</span>
            </div>
            <div className="space-y-1">
              <h4 className="font-serif font-bold text-xs sm:text-sm text-stone-900">
                {t('Independent Lab Certified', 'स्वतंत्र अधिकृत लैब द्वारा प्रमाणित')}
              </h4>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                {t(
                  'Zero synthetic dyes, glass, or plastic beads. Each batch is scientifically verified for refractometric density and crystalline structure.',
                  'Zero synthetic dyes, glass, or plastic beads. Each batch is scientifically verified for refractometric density and crystalline structure.'
                )}
              </p>
            </div>
          </div>

          {/* Card 2: Varanasi Prana Pratishtha Consecration */}
          <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-2xs hover:border-stone-300 hover:bg-[#FAF5F7]/60 hover:-translate-y-0.5 transition-all flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200">
              <span className="text-lg">🔥</span>
            </div>
            <div className="space-y-1">
              <h4 className="font-serif font-bold text-xs sm:text-sm text-stone-900">
                {t('Vedic Prana Pratishtha Consecration', 'वैदिक प्राण-प्रतिष्ठा अनुष्ठान')}
              </h4>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                {t(
                  'Energized by Vedic Acharyas with sacred purification rituals, dhoop, and planetary beej mantras before dispatch.',
                  'प्रेषण से पूर्व वैदिक आचार्यों द्वारा पवित्र मंत्रोच्चार, धूप एवं ग्रह बीज मंत्रों से अभिमंत्रित।'
                )}
              </p>
            </div>
          </div>

          {/* Card 3: Physical Laminated Card in Parcel */}
          <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-2xs hover:border-purple-300 transition-all flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 border border-purple-200">
              <span className="text-lg">📦</span>
            </div>
            <div className="space-y-1">
              <h4 className="font-serif font-bold text-xs sm:text-sm text-stone-900">
                {t('Physical Laminated Card in Parcel', 'Physical Laminated Card in Parcel')}
              </h4>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                {t(
                  'Your delivery box contains an official embossed certificate of authenticity card with a verifiable QR code linking to your report.',
                  'Your delivery box contains an official embossed certificate of authenticity card with a verifiable QR code linking to your report.'
                )}
              </p>
            </div>
          </div>

          {/* Card 4: Lifetime Authenticity Guarantee */}
          <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-2xs hover:border-blue-300 transition-all flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-200">
              <span className="text-lg">🛡️</span>
            </div>
            <div className="space-y-1">
              <h4 className="font-serif font-bold text-xs sm:text-sm text-stone-900">
                {t('Lifetime Authenticity Guarantee', 'Lifetime Authenticity Guarantee')}
              </h4>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                {t(
                  'Unconditional 100% refund guarantee if any authorized gemological testing laboratory disproves natural genuineness.',
                  'Unconditional 100% refund guarantee if any authorized gemological testing laboratory disproves natural genuineness.'
                )}
              </p>
            </div>
          </div>

        </div>

      </div>

      {/* ================= MODAL: FULL SAMPLE CERTIFICATE LIGHTBOX ================= */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-lg bg-[#FFFDF9] rounded-3xl border-2 border-[#D4AF37] shadow-2xl p-6 sm:p-8 space-y-5 animate-scaleUp">
            
            {/* Modal Close Button */}
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="text-center space-y-1">
              <span className="text-[10px] font-bold tracking-widest text-[#D97706] uppercase">
                {t('GOVERNMENT RECOGNIZED GEMOLOGICAL INSTITUTE', 'सरकारी मान्यता प्राप्त जेम टेस्टिंग संस्थान')}
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#492D2C]">
                {t('Laboratory Certificate of Authenticity', 'वैदिक शुद्धता एवं लैब प्रमाणपत्र')}
              </h3>
            </div>

            {/* Certificate Spec Sheet */}
            <div className="rounded-2xl bg-amber-50/50 border border-amber-200/80 p-4 space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2 pb-2 border-b border-amber-200/50">
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase font-bold">{t('Specimen', 'परीक्षित वस्तु')}</span>
                  <span className="font-bold text-stone-900">{prodName}</span>
                </div>
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase font-bold">{t('Mineral Group', 'खनिज वर्ग')}</span>
                  <span className="font-bold text-emerald-800">{mineralName}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pb-2 border-b border-amber-200/50">
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase font-bold">{t('Refractive Index', 'अपवर्तनांक सूचकांक')}</span>
                  <span className="font-semibold text-stone-800">1.544 - 1.553</span>
                </div>
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase font-bold">{t('Specific Gravity', 'विशिष्ट घनत्व')}</span>
                  <span className="font-semibold text-stone-800">2.60 - 2.65</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pb-2 border-b border-amber-200/50">
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase font-bold">{t('Optic Character', 'ऑप्टिक गुण')}</span>
                  <span className="font-semibold text-stone-800">{t('Aggregate / Microcrystalline', 'एग्रीगेट / सूक्ष्म क्रिस्टलीय')}</span>
                </div>
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase font-bold">{t('Hardness (Mohs)', 'कठोरता (मोह पैमाने पर)')}</span>
                  <span className="font-semibold text-stone-800">6.5 - 7.0 Mohs</span>
                </div>
              </div>

              <div className="pt-1">
                <span className="text-stone-400 block text-[10px] uppercase font-bold">{t('Sanctification Endorsement', 'वैदिक प्रतिष्ठा प्रमाणीकरण')}</span>
                <span className="font-bold text-[#851D3F]">
                  {t('Prana-Pratishtha performed with 108 Vedic Beej Mantras', '108 वैदिक बीज मंत्रोच्चार द्वारा सिद्ध')}
                </span>
              </div>
            </div>

            {/* QR Code and Tamper Evident Note */}
            <div className="flex items-center justify-between gap-4 p-3 rounded-2xl bg-stone-50 border border-stone-200 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white border border-stone-200 flex items-center justify-center p-1 shadow-2xs">
                  <QrCode className="w-10 h-10 text-stone-800" />
                </div>
                <div className="text-[11px]">
                  <span className="font-bold text-stone-900 block">{t('Tamper-Evident QR Code', 'सुरक्षित क्यूआर कोड')}</span>
                  <span className="text-stone-500">{t('Scan parcel card to view live digital report', 'डिजिटल रिपोर्ट देखने हेतु स्कैन करें')}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{t('Certified Genuine', 'प्रमाणित शुद्ध')}</span>
                </span>
              </div>
            </div>

            {/* Close Button in Footer */}
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="shine shine-lg w-full py-2.5 rounded-xl bg-[#851D3F] hover:bg-[#6e0f2b] text-white text-xs font-bold transition-all shadow-md cursor-pointer"
            >
              {t('Close Certificate View', 'प्रमाणपत्र बंद करें')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
