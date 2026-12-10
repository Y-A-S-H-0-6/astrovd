import React, { useState } from 'react';
import {
  Calendar,
  Ban,
  Lock,
  Unlock,
  Plus,
  Phone,
  Eye,
  EyeOff,
  Edit3,
  Trash2,
  RefreshCw,
  Clock,
  X,
} from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { useScrollLock } from '../../../lib/scrollLock';
import { isSlotTimePassed } from '../../../lib/slotTime';

interface AdminSlotManagementTabProps {
  availabilityDate: string;
  setAvailabilityDate: (d: string) => void;
  availabilityData: any;
  availabilityLoading: boolean;
  fetchAvailability: (d: string) => void;
  handleUnblockDate: () => void;
  handleTogglePublishSlot: (slot: any) => void;
  handleOpenEditSlot: (slot: any) => void;
  handleDeleteSlot: (slot: any) => void;
  setBlockDateModalOpen: (b: boolean) => void;
  handleOpenBlockedWeekdays: () => void;
  setCreateSlotModalOpen: (b: boolean) => void;
  handleOpenConfigureSlots: () => void;
  setInitScheduleModalOpen: (b: boolean) => void;
  setInitScheduleDays: (days: number) => void;
}

export default function AdminSlotManagementTab({
  availabilityDate,
  setAvailabilityDate,
  availabilityData,
  availabilityLoading,
  fetchAvailability,
  handleUnblockDate,
  handleTogglePublishSlot,
  handleOpenEditSlot,
  handleDeleteSlot,
  setBlockDateModalOpen,
  handleOpenBlockedWeekdays,
  setCreateSlotModalOpen,
  handleOpenConfigureSlots,
  setInitScheduleModalOpen,
  setInitScheduleDays,
}: AdminSlotManagementTabProps) {
  const { t, language } = useLanguage();
  const [unblockConfirmOpen, setUnblockConfirmOpen] = useState(false);
  const [unblockLoading, setUnblockLoading] = useState(false);
  useScrollLock(unblockConfirmOpen);

  const formattedDate = availabilityDate
    ? new Date(`${availabilityDate}T00:00:00`).toLocaleDateString(
        language === 'hi' ? 'hi-IN' : 'en-IN',
        { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }
      )
    : '';

  return (
    <div className="font-admin space-y-4 sm:space-y-5 text-stone-900 w-full min-w-0">
      {/* Control Bar: Date Selector, Action Controls & Sanctuary Status */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-stone-200/80 shadow-xs space-y-3.5">
        {/* Top Row: Date Picker & Sanctuary Status */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-amber-700 stroke-[1.75]" />
              <span className="text-[12px] sm:text-[12.5px] font-medium text-stone-700">
                {t('Date:', 'दिनांक:')}
              </span>
            </div>

            <input
              type="date"
              value={availabilityDate}
              onChange={(e) => {
                setAvailabilityDate(e.target.value);
                fetchAvailability(e.target.value);
              }}
              className="px-3 py-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] text-[12px] sm:text-[12.5px] font-medium text-stone-800 focus:outline-none focus:border-stone-400 shadow-2xs"
            />
          </div>

          {/* Sanctuary Blocked Pill (only shown when date is blocked) */}
          {availabilityData?.isBlocked && (
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200/80 text-rose-700 text-[11px] font-medium shadow-2xs">
                <Ban className="w-3.5 h-3.5 text-rose-600 stroke-[1.75] shrink-0" />
                <span>
                  {t('Sanctuary Blocked', 'परामर्श अवरुद्ध')} (
                  {availabilityData.blockedReason || t('Holiday', 'अवकाश')})
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Row: Harmonized Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
          <div className="flex flex-wrap items-center gap-2">
            {availabilityData?.isBlocked ? (
              availabilityData?.isWeekdayBlocked && !availabilityData?.isDateBlocked ? (
                <button
                  type="button"
                  onClick={handleOpenBlockedWeekdays}
                  className="px-3.5 py-1.5 rounded-xl border border-rose-600 bg-rose-600 hover:bg-rose-700 text-white font-medium text-[12px] shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Unlock className="w-3.5 h-3.5 text-white stroke-[1.75]" />
                  <span>{t('Manage Weekly Off', 'साप्ताहिक अवकाश बदलें')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setUnblockConfirmOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl border border-rose-600 bg-rose-600 hover:bg-rose-700 text-white font-medium text-[12px] shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Unlock className="w-3.5 h-3.5 text-white stroke-[1.75]" />
                  <span>{t('Unblock This Date', 'दिनांक अनब्लॉक करें')}</span>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => setBlockDateModalOpen(true)}
                className="px-3.5 py-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 text-stone-700 font-medium text-[12px] shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                title={t('Mark this date as holiday / sanctuary closed', 'इस तिथि को अवकाश के रूप में ब्लॉक करें')}
              >
                <Lock className="w-3.5 h-3.5 text-stone-500 stroke-[1.75]" />
                <span>{t('Block Date', 'दिनांक ब्लॉक करें')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenBlockedWeekdays}
              className="px-3.5 py-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 text-stone-700 font-medium text-[12px] shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              title={t('Block recurring days of the week (e.g. every Sunday or Saturday)', 'सप्ताह के दिन (जैसे हर रविवार या शनिवार) ब्लॉक करें')}
            >
              <Ban className="w-3.5 h-3.5 text-rose-600 stroke-[1.75]" />
              <span>{t('Block Days', 'दिन ब्लॉक करें')}</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateSlotModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 text-stone-700 font-medium text-[12px] shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Plus className="w-3.5 h-3.5 text-amber-700 stroke-[1.75]" />
              <span>{t('Create Custom Slot', 'कस्टम स्लॉट बनाएं')}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenConfigureSlots}
              className="px-3.5 py-1.5 rounded-xl border border-amber-300 bg-[#FFF8EB] hover:bg-amber-100/70 text-[#5B0D15] font-medium text-[12px] shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              title={t('Edit default number of slots and slot duration across all dates', 'सभी तिथियों के लिए डिफ़ॉल्ट स्लॉट की संख्या और अवधि संपादित करें')}
            >
              <Edit3 className="w-3.5 h-3.5 text-[#5B0D15] stroke-[1.75]" />
              <span>{t('Edit Default Slots', 'डिफ़ॉल्ट स्लॉट संपादित करें')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => fetchAvailability(availabilityDate)}
            className="p-2 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 text-stone-600 transition-all cursor-pointer shadow-2xs disabled:opacity-50"
            title={t('Refresh slot schedule', 'स्लॉट सूची रीफ्रेश करें')}
          >
            <RefreshCw
              className={`w-4 h-4 stroke-[1.75] ${
                availabilityLoading ? 'animate-spin text-[#5B0D15]' : 'text-stone-500'
              }`}
            />
          </button>
        </div>
      </div>

      {/* CONSULTATION SLOT INVENTORY */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-stone-200/80 shadow-xs space-y-4">
        {/* Section Header with Stats Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="space-y-0.5">
            <h3 className="text-[19px] sm:text-[20px] font-semibold text-stone-900 flex items-center gap-2 tracking-tight">
              <Calendar className="w-4.5 h-4.5 text-amber-700 stroke-[1.75]" />
              <span>
                {t(
                  'Consultation Slot Inventory & Availability',
                  'परामर्श स्लॉट सूची एवं उपलब्धता'
                )}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#5B0D15] bg-[#FFF8EB] px-3 py-0.5 rounded-full border border-[#E5B84B] shadow-2xs">
                <Calendar className="w-3 h-3 text-[#B8821B] stroke-[2]" />
                <span>{formattedDate || availabilityDate}</span>
              </span>
            </h3>
            <p className="text-[12px] sm:text-[12.5px] text-stone-500 font-normal">
              {t(
                'Live slot inventory and timing schedule for Dr. Pandit Vishal Dubey.',
                'डॉ. पंडित विशाल दुबे के लिए लाइव स्लॉट सूची और समय सारिणी।'
              )}
            </p>
          </div>

          {/* Clean Metric Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-stone-100 text-stone-700 border border-stone-200/70">
              {t('Total:', 'कुल:')}{' '}
              <strong className="font-semibold">{availabilityData?.totalSlots || 0}</strong>
            </span>
            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200/70">
              {t('Booked:', 'बुक:')}{' '}
              <strong className="font-semibold">{availabilityData?.bookedCount || 0}</strong>
            </span>
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-medium border ${
                availabilityData?.isBlocked
                  ? 'bg-stone-50 text-stone-500 border-stone-200/70'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
              }`}
            >
              {t('Available:', 'उपलब्ध:')}{' '}
              <strong className="font-semibold">
                {availabilityData?.isBlocked
                  ? 0
                  : Math.max(
                      0,
                      availabilityData?.slots?.filter((s: any) => s.isPublished && !s.isBooked)
                        .length || 0
                    )}
              </strong>
            </span>
          </div>
        </div>

        {availabilityLoading ? (
          <div className="py-20 text-center text-xs text-stone-500 space-y-3">
            <RefreshCw className="w-7 h-7 animate-spin mx-auto text-[#5B0D15] stroke-[1.75]" />
            <p className="font-medium">
              {t(`Loading slots for ${availabilityDate}...`, `${availabilityDate} के स्लॉट लोड हो रहे हैं...`)}
            </p>
          </div>
        ) : !availabilityData?.slots || availabilityData.slots.length === 0 ? (
          <div className="py-16 text-center text-xs text-stone-500 space-y-3 max-w-md mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center mx-auto border border-amber-200/80 shadow-2xs">
              <Calendar className="w-7 h-7 text-[#5B0D15] stroke-[1.75]" />
            </div>
            <h4 className="font-semibold text-base text-stone-800">
              {t('No slots for this date', 'इस तिथि के लिए कोई स्लॉट नहीं')}
            </h4>
            <p className="text-stone-400 leading-relaxed">
              {t(
                'No slots for this date. Create a custom slot above to open availability.',
                'इस तिथि के लिए कोई स्लॉट नहीं है। उपलब्धता खोलने के लिए ऊपर कस्टम स्लॉट बनाएं।'
              )}
            </p>
            <button
              type="button"
              onClick={() => setCreateSlotModalOpen(true)}
              className="mt-2 px-5 py-2.5 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-white font-medium text-xs shadow-2xs transition-all inline-flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4 text-amber-200 stroke-[1.75]" />
              <span>{t('Create Custom Slot', 'कस्टम स्लॉट बनाएं')}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availabilityData.slots.map((slot: any) => {
              const isDateBlocked = Boolean(availabilityData?.isBlocked);
              const isBooked = slot.isBooked;
              const isPublished = isDateBlocked ? false : Boolean(slot.isPublished);
              const isPastSlot =
                !isBooked && isSlotTimePassed(slot.date || availabilityDate, slot.startTime);
              const isUnavailable = !isBooked && !isPublished;
              const isDimmed = isUnavailable || isPastSlot;

              const timeParts = (slot.startTime || '').trim().split(' ');
              const timeDigits = timeParts[0] || slot.startTime;
              const timePeriod = timeParts[1] || '';

              return (
                <div
                  key={slot.id}
                  className={`rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-2xs relative group ${
                    isBooked
                      ? 'bg-rose-50/20 border-rose-200/80 hover:border-rose-300'
                      : isDimmed
                      ? 'bg-stone-50/80 border-stone-200'
                      : isPublished && !availabilityData?.isBlocked
                      ? 'bg-[#FFFDF9] border-stone-200/80 hover:border-amber-400/80'
                      : 'bg-stone-50/70 border-stone-200/80'
                  }`}
                >
                  {/* Card Header: Slot Time */}
                  <div className="p-3.5 pb-2.5 bg-stone-50/40 border-b border-stone-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Clock
                        className={`w-3.5 h-3.5 stroke-[1.75] shrink-0 ${
                          isDimmed ? 'text-stone-400' : 'text-amber-700'
                        }`}
                      />
                      <div
                        className={`flex items-baseline gap-1 ${
                          isDimmed ? 'opacity-50 blur-[0.5px]' : ''
                        }`}
                      >
                        <span className="font-sans font-semibold text-[15px] sm:text-base text-stone-900 group-hover:text-[#5B0D15] transition-colors tabular-nums">
                          {timeDigits}
                        </span>
                        {timePeriod && (
                          <span className="font-sans font-medium text-[11px] text-stone-500 uppercase tracking-wide">
                            {timePeriod}
                          </span>
                        )}
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium bg-stone-100 text-stone-600 border border-stone-200/60 ${
                          isDimmed ? 'opacity-50 blur-[0.5px]' : ''
                        }`}
                      >
                        {slot.durationMinutes}m
                      </span>
                    </div>

                    <div>
                      {isBooked ? (
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-rose-50 text-rose-700 border border-rose-200/80 uppercase tracking-wide flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                          {t('Booked', 'बुक')}
                        </span>
                      ) : isPastSlot ? (
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-stone-100 text-stone-500 border border-stone-200/80 uppercase tracking-wide flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-stone-400" />
                          {t('Time Passed', 'समय बीत चुका')}
                        </span>
                      ) : isPublished && !availabilityData?.isBlocked ? (
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 uppercase tracking-wide flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {t('Available', 'उपलब्ध')}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-amber-50 text-amber-800 border border-amber-200/80 uppercase tracking-wide flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          {t('Unpublished', 'अप्रकाशित')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Unavailable / Time Passed Central Indicator */}
                  {isDimmed && (
                    <div className="absolute inset-x-0 top-[38%] flex items-center justify-center pointer-events-none z-10">
                      <span className="px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-stone-900/80 text-white shadow-2xs backdrop-blur-xs flex items-center gap-1.5 border border-white/20">
                        {isPastSlot ? (
                          <>
                            <Clock className="w-3 h-3 stroke-[1.75] text-stone-300" />
                            <span>{t('Time Passed', 'समय बीत चुका')}</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3 h-3 stroke-[1.75] text-amber-300" />
                            <span>{t('Unpublished', 'अप्रकाशित')}</span>
                          </>
                        )}
                      </span>
                    </div>
                  )}

                  {/* Card Body: Meaningful Slot Context */}
                  <div
                    className={`p-3.5 space-y-2 flex-1 transition-all duration-200 ${
                      isDimmed ? 'filter blur-[1.5px] opacity-55 select-none' : ''
                    }`}
                  >
                    {isBooked && slot.booking ? (
                      <div className="p-2.5 rounded-xl bg-[#FFFDF9] border border-rose-200/70 space-y-1 shadow-2xs">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-medium text-stone-900 text-xs truncate">
                            {slot.booking.customerName || 'Devotee Seeker'}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[9px] font-medium bg-amber-50 text-amber-800 border border-amber-200/80 uppercase">
                            {slot.booking.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-600 truncate flex items-center gap-1.5">
                          <Phone className="w-3 h-3 stroke-[1.75] text-emerald-600 shrink-0" />
                          <span>{slot.booking.customerPhone || 'Contact verified'}</span>
                        </p>
                      </div>
                    ) : (
                      <p className="text-[12px] text-stone-500 leading-relaxed">
                        {slot.notes ? (
                          <span className="italic text-stone-700">{slot.notes}</span>
                        ) : isPublished && !availabilityData?.isBlocked ? (
                          <span>
                            Standard 1-on-1 consultation slot open for devotee bookings.
                          </span>
                        ) : (
                          <span className="text-amber-800/90 italic font-normal">
                            {t(
                              'Unpublished — Hidden from devotee booking catalogue.',
                              'अप्रकाशित — सार्वजनिक बुकिंग से छिपा हुआ।'
                            )}
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  {/* Card Footer: Structured Action Controls */}
                  <div className="px-3.5 py-2.5 bg-stone-50/60 border-t border-stone-100 flex items-center justify-between gap-2 z-20 relative">
                    <button
                      type="button"
                      disabled={isDateBlocked}
                      onClick={() => handleTogglePublishSlot(slot)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-medium transition cursor-pointer active:scale-95 ${
                        isDateBlocked
                          ? 'opacity-50 cursor-not-allowed border-stone-200 bg-stone-100 text-stone-500'
                          : isPublished
                          ? 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 shadow-2xs'
                          : 'border-stone-200 bg-stone-100 hover:bg-stone-200 text-stone-600 shadow-2xs'
                      }`}
                      title={
                        isDateBlocked || availabilityData?.isBlocked
                          ? 'Date is blocked. Unblock the date first to manage individual slots.'
                          : isPublished
                          ? 'Currently Available. Click to unpublish.'
                          : 'Currently Unpublished. Click to publish.'
                      }
                    >
                      {isPublished && !availabilityData?.isBlocked ? (
                        <>
                          <EyeOff className="w-3 h-3 stroke-[1.75] text-stone-500" />
                          <span>{t('Unpublish', 'अप्रकाशित करें')}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3 stroke-[1.75] text-emerald-600" />
                          <span>{t('Publish', 'प्रकाशित करें')}</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditSlot(slot)}
                        className="p-1.5 rounded-xl border border-stone-200 bg-[#FFFDF9] hover:bg-stone-50 text-stone-600 transition-colors cursor-pointer shadow-2xs"
                        title={t('Edit slot timing or notes', 'स्लॉट समय या विवरण संपादित करें')}
                      >
                        <Edit3 className="w-3.5 h-3.5 stroke-[1.75]" />
                      </button>

                      <button
                        type="button"
                        disabled={!slot.canDelete}
                        onClick={() => handleDeleteSlot(slot)}
                        className={`p-1.5 rounded-xl border transition-all ${
                          slot.canDelete
                            ? 'border-stone-200 bg-[#FFFDF9] hover:border-rose-200 hover:bg-rose-50 text-stone-500 hover:text-rose-600 cursor-pointer shadow-2xs'
                            : 'border-stone-200 bg-stone-100 text-stone-300 cursor-not-allowed opacity-50'
                        }`}
                        title={
                          slot.canDelete
                            ? t('Delete slot permanently', 'स्लॉट स्थायी रूप से हटाएं')
                            : t(
                                'Cannot delete: active booking confirmed on this slot',
                                'हटाया नहीं जा सकता: इस स्लॉट पर बुकिंग मौजूद है'
                              )
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5 stroke-[1.75]" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* UNBLOCK DATE CONFIRMATION MODAL */}
      {unblockConfirmOpen && (
        <div
          data-lenis-prevent="true"
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overscroll-contain modal-backdrop-contain animate-fadeIn"
          onClick={() => !unblockLoading && setUnblockConfirmOpen(false)}
        >
          <div
            className="relative w-full max-w-md bg-[#FFFDF9] rounded-3xl border border-rose-200 shadow-2xl overflow-hidden flex flex-col modal-scroll-container"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 bg-gradient-to-r from-rose-900 via-rose-800 to-[#5B0D15] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-200 border border-rose-300/40 flex items-center justify-center shrink-0">
                  <Unlock className="w-5 h-5 text-rose-300" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-bold text-rose-100">
                    {t('Unblock Date', 'दिनांक अनब्लॉक करें')}
                  </h3>
                  <p className="text-[11px] text-rose-200">
                    {t('Are you sure to unblock the date?', 'क्या आप वाकई यह दिनांक अनब्लॉक करना चाहते हैं?')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUnblockConfirmOpen(false)}
                disabled={unblockLoading}
                className="p-1.5 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-amber-200/80 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-stone-500 font-medium">{t('Selected Date:', 'चयनित दिनांक:')}</span>
                  <span className="font-mono font-bold text-base text-[#5B0D15]">
                    {availabilityDate}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-500 font-medium">{t('Current Status:', 'वर्तमान स्थिति:')}</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                    <Ban className="w-3 h-3 text-rose-600" />
                    <span>
                      {t('Blocked', 'ब्लॉक')} ({availabilityData?.blockedReason || 'Holiday / Closed'})
                    </span>
                  </span>
                </div>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed">
                {t(
                  'Are you sure to unblock the date? Unblocking this date will reopen the sanctuary for bookings. You can then publish specific consultation slots for seekers.',
                  'इस दिनांक को अनब्लॉक करने से परामर्श बुकिंग फिर से खुल जाएगी।'
                )}
              </p>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setUnblockConfirmOpen(false)}
                  disabled={unblockLoading}
                  className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-100 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                >
                  {t('Cancel', 'रद्द करें')}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setUnblockLoading(true);
                    try {
                      await handleUnblockDate();
                      setUnblockConfirmOpen(false);
                    } catch {
                      // Handled by notification
                    } finally {
                      setUnblockLoading(false);
                    }
                  }}
                  disabled={unblockLoading}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95"
                >
                  {unblockLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>{t('Unblocking...', 'अनब्लॉक हो रहा है...')}</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-4 h-4" />
                      <span>{t('Yes, Unblock Date', 'हाँ, अनब्लॉक करें')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
