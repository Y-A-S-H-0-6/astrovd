'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { useLanguage } from '../../context/LanguageContext';
import { RotateCcw, ArrowLeft } from 'lucide-react';

export default function RefundAndCancellationPage() {
  const { t } = useLanguage();

  return (
    <div className="relative min-h-screen flex flex-col justify-between w-full bg-[#FFF8EE] text-[#2B1B22] selection:bg-[#FF8A1F]/30">
      <Navbar />

      <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-32 pb-16 flex-1 space-y-8">
        <div className="space-y-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A34400] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('Back to Home', 'मुख्य पृष्ठ पर लौटें')}</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF1DC] text-[#A34400] flex items-center justify-center">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-[#2B1B22]">
                {t('Refund and Cancellation Policy', 'वापसी एवं रद्दीकरण नीति')}
              </h1>
              <p className="text-xs text-[#6B5B62] mt-0.5">
                {t('Last updated: November 2026', 'अंतिम अद्यतन: नवंबर 2026')}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#F1DFC9] p-6 sm:p-8 space-y-6 text-[15px] leading-relaxed text-[#4A3B42]">
          <section className="space-y-2">
            <h2 className="font-serif font-semibold text-lg text-[#2B1B22]">
              {t('1. Consultation Cancellations & Rescheduling', '1. परामर्श सत्र रद्दीकरण व पुनर्निर्धारण')}
            </h2>
            <p>
              {t(
                'Seekers may reschedule their appointment up to 12 hours prior to the scheduled slot at no additional charge. If cancelled at least 24 hours in advance, a 100% refund is initiated to the original payment source within 5-7 working days.',
                'परामर्श सत्र से 12 घंटे पूर्व तक आप निःशुल्क समय परिवर्तन कर सकते हैं। 24 घंटे पूर्व रद्दीकरण पर शत-प्रतिशत राशि वापस की जाती है।'
              )}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-semibold text-lg text-[#2B1B22]">
              {t('2. Personalized Consecration & Puja Rituals', '2. व्यक्तिगत अनुष्ठान एवं पूजा')}
            </h2>
            <p>
              {t(
                'Once an individualized puja, havan, or gemstone Prana-Pratishtha has commenced in Varanasi with personalized Gotra sankalp, samagri and brahmin dakshina are fully committed and non-refundable.',
                'एक बार वाराणसी में व्यक्तिगत नाम-गोत्र संकल्प के साथ अनुष्ठान अथवा प्राण-प्रतिष्ठा प्रारंभ होने के पश्चात सामग्री व दक्षिणा अहस्तांतरणीय है।'
              )}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-semibold text-lg text-[#2B1B22]">
              {t('3. Physical Items Damaged in Transit', '3. पारगमन में क्षतिग्रस्त सामग्री')}
            </h2>
            <p>
              {t(
                'In the rare event that a consecrated crystal or talisman is received damaged during transit, notify us within 48 hours of delivery with unboxing proof. A free replacement or full refund will be provided promptly.',
                'यदि कोई सामग्री पारगमन के दौरान क्षतिग्रस्त अवस्था में प्राप्त होती है, तो 48 घंटे के भीतर सूचित करने पर निःशुल्क पुनर्प्रेषण किया जाएगा।'
              )}
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
