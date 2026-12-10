'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { useLanguage } from '../../context/LanguageContext';
import { FileText, ArrowLeft, ShieldAlert, Scale, CheckCircle2, MapPin, Phone } from 'lucide-react';

export default function TermsAndConditionsPage() {
  const { t, language } = useLanguage();

  const rules = [
    {
      num: 1,
      hi: 'आपके द्वारा पूछने / सलाह मांगने पर हमारे द्वारा बताए गए उपाय, बताई / करवाई गई पूजा और रत्न मात्र सलाह हैं।',
      en: 'Upon your inquiry or request for consultation, the remedies suggested, rituals (poojas) advised or performed, and gemstones recommended by us are strictly advisory in nature.',
    },
    {
      num: 2,
      hi: 'हमारे द्वारा बताए गए उपाय करना, पूजा करना / करवाना और बताए गए रत्न को धारण करना आपके स्व-विवेक और विश्वास पर निर्भर करता है।',
      en: 'Performing the suggested remedies, undergoing or commissioning rituals, and wearing the recommended gemstones depend entirely upon your own personal discretion and faith.',
    },
    {
      num: 3,
      hi: 'रत्न धारण करना, बताई गई पूजा / उपाय करना या करवाना अथवा हमसे करवाना, हमारे संस्थान की कोई बाध्यता नहीं है।',
      en: 'Wearing gemstones, undertaking remedies or rituals, or commissioning our institute to perform rituals on your behalf is completely voluntary without any obligation or compulsion.',
    },
    {
      num: 4,
      hi: 'बताई गई पूजा या उपाय की किसी भी प्रकार की कोई गारंटी नहीं है।',
      en: 'There is absolutely no guarantee, warranty, or promised timeline of any kind regarding the outcomes of any pooja, ritual, or astrological remedy.',
    },
    {
      num: 5,
      hi: 'बताए गए या दिए गए रत्न की किसी भी प्रकार की कोई गारंटी और एक्सचेंज पॉलिसी नहीं है।',
      en: 'There is no guarantee, return, or exchange policy of any kind for gemstones suggested, provided, or consecrated.',
    },
    {
      num: 6,
      hi: 'बताए गए उपाय करना, पूजा करना / करवाना और उक्त रत्न धारण करने से आपको अपनी इच्छा अनुसार फल नहीं मिलता है, तो उक्त विषय में हमारी अथवा हमारे संस्थान की किसी भी प्रकार की कोई जिम्मेदारी या जवाबदारी नहीं होगी।',
      en: 'If after performing the suggested remedies, rituals, or wearing gemstones you do not obtain results in accordance with your wishes, neither we nor our institute will hold any responsibility or legal liability whatsoever.',
    },
    {
      num: 7,
      hi: 'किसी भी विवाद की स्थिति में न्याय क्षेत्र इंदौर रहेगा।',
      en: 'In the event of any legal dispute or arbitration, the territorial jurisdiction shall strictly and exclusively remain Indore (M.P.), India.',
    },
  ];

  return (
    <div className="relative min-h-screen flex flex-col justify-between w-full bg-[#FFFBF4] text-[#2B1B22] selection:bg-[#F5C252]/30">
      <Navbar />

      <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-32 pb-16 flex-1 space-y-8">
        
        {/* Navigation & Title */}
        <div className="space-y-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#79243b] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('Back to Home', 'मुख्य पृष्ठ पर लौटें')}</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#79243b] text-[#F5C252] flex items-center justify-center border border-[#F5C252]/40 shadow-sm">
              <Scale className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[#2B1B22]">
                {t('Terms and Conditions & Astrological Disclaimer', 'नियम, शर्तें एवं ज्योतिषीय परामर्श सूचना')}
              </h1>
              <p className="text-xs text-[#79243b] font-medium mt-0.5">
                {t('Astro VD Jyotish & Vastu Research Center • Official Charter', 'Astro VD ज्योतिष एवं वास्तु रिसर्च सेंटर • अधिकृत नियम व शर्तें')}
              </p>
            </div>
          </div>
        </div>

        {/* Official Header Banner */}
        <div className="rounded-2xl bg-white border border-[#F5C252]/40 p-6 sm:p-7 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#F5C252]/20 pb-4">
            <div>
              <h2 className="font-serif font-bold text-lg sm:text-xl text-[#79243b]">
                DR. PT. VISHAL DUBEY
              </h2>
              <p className="text-xs text-[#79243b] font-semibold tracking-wide">
                ASTRO VD (Gold Medalist)
              </p>
              <p className="text-[11.5px] text-[#6B5B62] mt-0.5">
                B. Pharma, MBA, PGDIA & Master in Vedic Astrology & PhD in Vedic Astrology
              </p>
            </div>
            <div className="sm:text-right space-y-1 text-xs text-[#6B5B62]">
              <div className="flex items-center sm:justify-end gap-1.5 text-[#79243b] font-bold">
                <MapPin className="w-3.5 h-3.5 text-[#F5C252]" />
                <span>Astro VD ज्योतिष एवं वास्तु रिसर्च सेंटर</span>
              </div>
              <div className="flex items-center sm:justify-end gap-2 text-[11.5px]">
                <Phone className="w-3 h-3 text-[#79243b]" />
                <span>9630070007, 7771870007</span>
              </div>
            </div>
          </div>

          {/* Prominent Golden Disclaimer Box */}
          <div className="rounded-xl bg-[#79243b]/5 border-[1.5px] border-[#F5C252] p-4 sm:p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#79243b] font-bold text-xs uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4 text-[#F5C252]" />
              <span>{t('Statutory Disclaimer / परामर्श सूचना', 'सलाह एवं परामर्श सूचना')}</span>
            </div>
            <p className="font-serif text-sm sm:text-[15px] font-semibold text-[#79243b] leading-relaxed">
              &ldquo;बताए गए उपाय, पूजा और रत्न सलाह मात्र हैं। मानना/पूजा/विधान करना और कराना आपके विवेक विश्वास और सोच-समझ पर निर्भर है। हमारी ओर से कोई बाध्यता/गारंटी नहीं है। श्रद्धा और विश्वास हो तो ही करें।&rdquo;
            </p>
            <p className="text-xs text-[#6B5B62] italic leading-relaxed pt-1 border-t border-[#F5C252]/20">
              {t(
                'Translation: The remedies, poojas, and gemstones suggested are solely advice. Accepting/performing/getting rituals done depends upon your discretion, faith, and understanding. There is no obligation or guarantee from our side. Proceed only if you have faith and belief.',
                'अंग्रेजी अनुवाद: The remedies, poojas, and gemstones suggested are solely advice. Accepting/performing/getting rituals done depends upon your discretion, faith, and understanding. There is no obligation or guarantee from our side. Proceed only if you have faith and belief.'
              )}
            </p>
          </div>
        </div>

        {/* 7 Rules / नियम एवं शर्तें */}
        <div className="rounded-2xl bg-white border border-[#F5C252]/40 p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-[#F5C252]/20 pb-3">
            <h2 className="font-serif font-bold text-xl text-[#79243b] flex items-center gap-2">
              <span>📜</span>
              <span>{t('Official Terms & Conditions (नियम एवं शर्तें)', 'नियम एवं शर्तें (Terms & Conditions)')}</span>
            </h2>
            <span className="text-xs px-2.5 py-1 rounded-full bg-[#79243b]/10 text-[#79243b] font-semibold">
              {rules.length} {t('Clauses', 'धाराएं')}
            </span>
          </div>

          <div className="space-y-4">
            {rules.map((rule) => (
              <div
                key={rule.num}
                className="p-4 rounded-xl bg-[#FFFBF4] border border-[#F5C252]/30 space-y-2 hover:border-[#F5C252] transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#79243b] text-[#F5C252] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {rule.num}
                  </div>
                  <div className="space-y-1 flex-1">
                    <p className="text-[14.5px] font-medium text-[#2B1B22] leading-relaxed">
                      {rule.hi}
                    </p>
                    <p className="text-xs text-[#6B5B62] leading-relaxed">
                      {rule.en}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Consent Letter / सहमति पत्र */}
          <div className="mt-8 pt-6 border-t border-[#F5C252]/30 space-y-4">
            <h3 className="font-serif font-bold text-lg text-[#79243b] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#F5C252]" />
              <span>{t('Devotee Declaration & Consent (सहमति पत्र)', 'सहमति पत्र (Consent Letter)')}</span>
            </h3>
            <div className="p-5 rounded-xl bg-gradient-to-br from-[#79243b]/5 to-[#F5C252]/10 border border-[#F5C252]/40 text-xs sm:text-[13.5px] leading-relaxed text-[#4A3B42] space-y-3">
              <p className="font-medium text-[#2B1B22]">
                &ldquo;उपरोक्त नियम व शर्तों को पढ़कर एवं समझकर ही परामर्श अथवा सेवा प्राप्त करें। बताए गए उपाय, बताई / करवाई गई पूजा और रत्न की जिम्मेदारी आपकी स्वयं की है। इससे कुछ लाभ / आराम नहीं होता है तो इसके लिए संस्थान या व्यक्ति विशेष जिम्मेदार अथवा जवाबदार नहीं होंगे। सम्पूर्ण जवाबदारी / जिम्मेदारी आपकी रहेगी।&rdquo;
              </p>
              <p className="text-[12px] text-[#6B5B62] italic border-t border-[#F5C252]/20 pt-2">
                By availing consultations, reserving spiritual services, or acquiring consecrated items through AstroVD, you confirm that you have read, understood, and consented to all the above 7 terms and jurisdictional policies.
              </p>
            </div>
          </div>
        </div>

      </main>

      <Footer />
    </div>
  );
}
