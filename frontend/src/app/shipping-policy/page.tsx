'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { useLanguage } from '../../context/LanguageContext';
import { Truck, ArrowLeft } from 'lucide-react';

export default function ShippingPolicyPage() {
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
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-[#2B1B22]">
                {t('Shipping Policy', 'शिपिंग एवं डिलीवरी नीति')}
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
              {t('1. Consecration Period & Dispatch', '1. प्राण-प्रतिष्ठा समय एवं प्रेषण')}
            </h2>
            <p>
              {t(
                'Spiritual gemstones, bracelets, yantras, and malas require authentic Vedic Prana-Pratishtha and Gotra abhimantran in Varanasi prior to dispatch. Consecration requires 24 to 48 hours. Orders are carefully packaged with sacred Ganga Jal and dispatched via premium courier partners.',
                'प्रत्येक उत्पाद को प्रेषण से पूर्व वाराणसी में 24-48 घंटे वैदिक विधि से अभिमंत्रित किया जाता है। इसके पश्चात पावन गंगाजल युक्त सुरक्षित पैकेजिंग में प्रेषित किया जाता है।'
              )}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-semibold text-lg text-[#2B1B22]">
              {t('2. Domestic & Global Delivery Timelines', '2. डिलीवरी समय सीमा')}
            </h2>
            <p>
              {t(
                'Domestic shipments across India typically arrive within 3 to 6 business days following dispatch. International shipments to the US, UK, Canada, Australia, and UAE arrive within 7 to 12 business days.',
                'भारत में डिलीवरी सामान्यतः 3 से 6 कार्यदिवसों में एवं अंतरराष्ट्रीय स्तर पर 7 से 12 कार्यदिवसों में संपन्न होती है।'
              )}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-semibold text-lg text-[#2B1B22]">
              {t('3. Tracking Your Sacred Consignment', '3. पार्सल ट्रैकिंग')}
            </h2>
            <p>
              {t(
                'Upon dispatch, live tracking information and courier airway bill numbers are delivered directly to your registered WhatsApp number and email address.',
                'प्रेषण के तुरंत पश्चात ट्रैकिंग विवरण आपके पंजीकृत व्हाट्सएप एवं ईमेल पर प्रेषित कर दिया जाता है।'
              )}
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
