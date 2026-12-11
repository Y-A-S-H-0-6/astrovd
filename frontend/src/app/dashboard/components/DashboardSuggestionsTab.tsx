'use client';

import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Sparkles } from 'lucide-react';

interface DashboardSuggestionsTabProps {
  bookings: any[];
  highlightedBookingId?: string | null;
  onBack: () => void;
  t: (en: string, hi: string) => string;
}

export function extractBookingGuidance(booking: any): {
  suggestion: string | null;
  mantra: string | null;
} {
  const rawSuggestionFromNotes =
    typeof booking?.notes === 'string'
      ? booking.notes.match(/GurujiSuggestion:\s*([^|]+)/i)?.[1]?.trim() || null
      : null;
  const suggestion =
    booking?.gurujiSuggestion ||
    (rawSuggestionFromNotes ? rawSuggestionFromNotes.replace(/\s*;;\s*/g, '\n') : null);

  const rawMantraFromNotes =
    typeof booking?.notes === 'string'
      ? booking.notes.match(/RecommendedMantra:\s*([^|]+)/i)?.[1]?.trim() || null
      : null;
  const mantra =
    booking?.recommendedMantra ||
    (rawMantraFromNotes ? rawMantraFromNotes.replace(/\s*;;\s*/g, '\n') : null);

  return { suggestion, mantra };
}

const DashboardSuggestionsTab: React.FC<DashboardSuggestionsTabProps> = ({
  bookings,
  highlightedBookingId,
  onBack,
  t,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const guidanceItems = useMemo(() => {
    const items = (bookings || [])
      .map((booking) => {
        const { suggestion, mantra } = extractBookingGuidance(booking);
        if (!suggestion && !mantra) return null;
        return { booking, suggestion, mantra };
      })
      .filter(Boolean) as Array<{
      booking: any;
      suggestion: string | null;
      mantra: string | null;
    }>;

    if (!highlightedBookingId) return items;

    return [...items].sort((a, b) => {
      const aId = String(a.booking.id || a.booking._id || '');
      const bId = String(b.booking.id || b.booking._id || '');
      if (aId === highlightedBookingId) return -1;
      if (bId === highlightedBookingId) return 1;
      return 0;
    });
  }, [bookings, highlightedBookingId]);

  const handleCopyMantra = (id: string, text: string) => {
    if (!text) return;
    navigator?.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  return (
    <div className="space-y-5 font-['Plus_Jakarta_Sans','Inter',system-ui,sans-serif] animate-fadeIn">
      {/* Clean Header Row (No Box/Container) */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 text-xs font-semibold transition-all cursor-pointer active:scale-95 shrink-0 shadow-2xs"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-stone-600" />
          <span>{t('Back', 'वापस')}</span>
        </button>

        <h2 className="text-[20px] sm:text-[22px] font-semibold text-stone-900 flex items-center gap-2 tracking-tight">
          <Sparkles className="w-4.5 h-4.5 text-[#5B0D15] shrink-0" />
          <span>{t('Suggestions', 'सुझाव एवं उपाय')}</span>
        </h2>
      </div>

      {/* Suggestions List */}
      {guidanceItems.length === 0 ? (
        <div className="py-14 px-6 rounded-2xl bg-white border border-stone-200/80 text-center space-y-3 shadow-xs">
          <Sparkles className="w-7 h-7 text-stone-400 mx-auto" />
          <p className="text-sm font-semibold text-stone-800">
            {t('No Suggestions Yet', 'अभी कोई सुझाव उपलब्ध नहीं है')}
          </p>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-white text-xs font-semibold transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('Back', 'वापस')}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {guidanceItems.map(({ booking, suggestion, mantra }) => {
            const bId = String(booking.id || booking._id || '');
            const displayRef =
              booking.bookingRef || (bId ? `#${bId.slice(0, 8).toUpperCase()}` : '#BKG');
            const rawTitle =
              booking.serviceTitle || booking.service?.title || 'Vedic Consultation';
            const serviceTitle = String(rawTitle)
              .toLowerCase()
              .replace(/\b\w/g, (c) => c.toUpperCase());

            const lines = suggestion
              ? String(suggestion)
                  .split('\n')
                  .map((l) => l.trim())
                  .filter(Boolean)
              : [];

            return (
              <div
                key={bId}
                className="p-5 sm:p-6 rounded-2xl bg-white border border-stone-200/80 hover:border-stone-300 transition-all shadow-xs space-y-3.5"
              >
                {/* Booking ID + Consultation Name */}
                <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-stone-100">
                  <h3 className="text-[16px] sm:text-[17px] font-semibold text-stone-900 tracking-tight">
                    {serviceTitle}
                  </h3>
                  <span className="font-mono text-[11px] font-semibold text-stone-600 bg-stone-100 px-2.5 py-1 rounded-md border border-stone-200/80">
                    {displayRef}
                  </span>
                </div>

                {/* Suggestion Text */}
                {lines.length > 0 && (
                  <div className="space-y-2 text-[14px] text-stone-700 leading-relaxed">
                    {lines.length === 1 ? (
                      <p>{lines[0]}</p>
                    ) : (
                      <ul className="list-disc pl-5 space-y-1.5">
                        {lines.map((line, idx) => (
                          <li key={idx}>{line}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {/* Recommended Mantra (if provided) */}
                {mantra && (
                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3 flex-wrap">
                    <div className="space-y-0.5">
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-stone-500 block">
                        {t('Recommended Mantra', 'सुझाया गया मंत्र')}
                      </span>
                      <p className="font-serif text-[15px] font-semibold text-[#5B0D15]">
                        {mantra}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyMantra(bId, mantra)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200 hover:bg-stone-200/80 text-[11px] font-semibold text-stone-700 cursor-pointer transition-colors shrink-0"
                    >
                      {copiedId === bId ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3 text-stone-500" />
                      )}
                      <span>{copiedId === bId ? t('Copied', 'कॉपी हुआ') : t('Copy', 'कॉपी')}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DashboardSuggestionsTab;
