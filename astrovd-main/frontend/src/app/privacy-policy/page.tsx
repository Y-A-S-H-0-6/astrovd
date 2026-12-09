'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { useLanguage } from '../../context/LanguageContext';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

export default function PrivacyPolicyPage() {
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
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-[#2B1B22]">
                {t('Privacy Policy', 'गोपनीयता नीति')}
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
              {t('1. Commitment to Privacy & Kundli Sanctity', '1. गोपनीयता एवं कुंडली की पवित्रता')}
            </h2>
            <p>
              {t(
                'At AstroVD, we consider birth charts, planetary positions, personal concerns, and prayer requests as strictly sacred and confidential. Your date of birth, time, and place of birth are utilized exclusively for astrological computation and are never shared or sold to third parties.',
                'AstroVD में हम जन्म कुंडली, ग्रहीय गणना, व्यक्तिगत प्रश्नों एवं संकल्प विवरण को पूर्णतः गोपनीय व पवित्र मानते हैं। आपका जन्म विवरण केवल ज्योतिषीय फलादेश हेतु उपयोग किया जाता है।'
              )}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-semibold text-lg text-[#2B1B22]">
              {t('2. Information We Collect', '2. एकत्रित की जाने वाली जानकारी')}
            </h2>
            <p>
              {t(
                'We collect seeker information necessary to facilitate consultation appointments, dispatch consecrated items, and verify digital orders: Name, WhatsApp/phone number, email address, postal address (for physical items), and birth information.',
                'परामर्श सत्र आरक्षण एवं अभिमंत्रित सामग्री प्रेषण हेतु हम नाम, मोबाइल नंबर, ईमेल, डाक पता एवं जन्म विवरण सुरक्षित रूप से एकत्र करते हैं।'
              )}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-semibold text-lg text-[#2B1B22]">
              {t('3. Payment Security', '3. भुगतान सुरक्षा')}
            </h2>
            <p>
              {t(
                'All monetary transactions are processed securely through RBI-compliant encrypted gateways (Razorpay). AstroVD does not store card details, UPI PINs, or banking passwords on its servers.',
                'सभी वित्तीय लेनदेन रेज़रपे (Razorpay) के माध्यम से 256-बिट एन्क्रिप्शन द्वारा सुरक्षित रूप से संसाधित होते हैं।'
              )}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-semibold text-lg text-[#2B1B22]">
              {t('4. Contact for Privacy Grievances', '4. गोपनीयता संबंधी संपर्क')}
            </h2>
            <p>
              {t(
                'For queries regarding your personal data or to request data erasure, write to our grievance officer at contact@astrovd.com or call +91 98260 12345.',
                'व्यक्तिगत डेटा संबंधी किसी भी प्रश्न अथवा निवारण हेतु contact@astrovd.com पर संपर्क करें।'
              )}
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
