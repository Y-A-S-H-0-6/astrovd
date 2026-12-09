import React, { useEffect } from 'react';
import { useScrollLock } from '../../../lib/scrollLock';
import {
  User,
  X,
  AlertCircle,
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Phone,
  Mail,
  Shield,
  Compass,
} from 'lucide-react';

interface EditAdminProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
  editName: string;
  setEditName: (s: string) => void;
  editPhone: string;
  setEditPhone: (s: string) => void;
  editDateOfBirth: string;
  setEditDateOfBirth: (s: string) => void;
  editTimeOfBirth: string;
  setEditTimeOfBirth: (s: string) => void;
  editPlaceOfBirth: string;
  setEditPlaceOfBirth: (s: string) => void;
  editZodiacSign: string;
  setEditZodiacSign: (s: string) => void;
  editError: string | null;
  editLoading: boolean;
  onSaveProfile: (e: React.FormEvent) => void;
}

const ZODIAC_OPTIONS = [
  { sign: 'Aries', rashi: 'Mesha (मेष)' },
  { sign: 'Taurus', rashi: 'Vrishabha (वृषभ)' },
  { sign: 'Gemini', rashi: 'Mithuna (मिथुन)' },
  { sign: 'Cancer', rashi: 'Karka (कर्क)' },
  { sign: 'Leo', rashi: 'Simha (सिंह)' },
  { sign: 'Virgo', rashi: 'Kanya (कन्या)' },
  { sign: 'Libra', rashi: 'Tula (तुला)' },
  { sign: 'Scorpio', rashi: 'Vrischika (वृश्चिक)' },
  { sign: 'Sagittarius', rashi: 'Dhanu (धनु)' },
  { sign: 'Capricorn', rashi: 'Makara (मकर)' },
  { sign: 'Aquarius', rashi: 'Kumbha (कुम्भ)' },
  { sign: 'Pisces', rashi: 'Meena (मीन)' },
];

export default function EditAdminProfileModal({
  isOpen,
  onClose,
  currentUser,
  editName,
  setEditName,
  editPhone,
  setEditPhone,
  editDateOfBirth,
  setEditDateOfBirth,
  editTimeOfBirth,
  setEditTimeOfBirth,
  editPlaceOfBirth,
  setEditPlaceOfBirth,
  editZodiacSign,
  setEditZodiacSign,
  editError,
  editLoading,
  onSaveProfile,
}: EditAdminProfileModalProps) {
  // Lock body scroll and prevent background scroll chaining
  useScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !editLoading) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, editLoading, onClose]);

  if (!isOpen) return null;

  return (
    <div
      data-lenis-prevent="true"
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overscroll-contain modal-backdrop-contain animate-fadeIn"
    >
      <div className="relative w-full max-w-2xl bg-[#FAF8F5] rounded-3xl border border-[#E7E2E0] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] font-['Manrope',sans-serif] text-[#29252A]">
        {/* Header with Deep Plum / Burgundy */}
        <div className="px-5 sm:px-6 py-4 bg-[#64143B] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0 border border-white/10">
              <User className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-white truncate">
                Edit Your Profile
              </h2>
              <p className="text-xs text-white/70 truncate">
                Update personal identity and astrological birth details
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={editLoading}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/90 hover:text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={onSaveProfile}
          data-lenis-prevent="true"
          className="p-4 sm:p-6 overflow-y-auto space-y-4 modal-scroll-container overscroll-contain text-[#29252A]"
        >
          {/* Account Overview Card */}
          <div className="bg-[#FFFDF9] border border-[#E7E2E0] rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#FAF0EB] border border-[#F5DDD2] flex items-center justify-center text-[#C65A32] shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-[#77727A] uppercase tracking-wider">
                  Account Email
                </div>
                <div className="text-xs sm:text-[13px] font-semibold text-[#29252A] truncate">
                  {currentUser?.email || 'admin@astrovd.com'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF0EB] text-[#C65A32] font-semibold text-[11px] uppercase tracking-wider border border-[#F5DDD2]">
                <Shield className="w-3 h-3 text-[#C65A32]" />
                <span>{currentUser?.role || 'Administrator'}</span>
              </span>
            </div>
          </div>

          {/* Error Message */}
          {editError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{editError}</span>
            </div>
          )}

          {/* Section 1: Personal Identification */}
          <div className="bg-[#FFFDF9] border border-[#E7E2E0] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#64143B] uppercase tracking-wider">
              <div className="w-6 h-6 rounded-md bg-[#FAF0EB] flex items-center justify-center text-[#C65A32]">
                <User className="w-3.5 h-3.5" />
              </div>
              <span>Personal Identification</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Full Name */}
              <div>
                <label className="block text-[11px] font-semibold text-[#77727A] uppercase tracking-wider mb-1.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Your Full Name"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 transition-all shadow-2xs"
                />
              </div>

              {/* Mobile / WhatsApp */}
              <div>
                <label className="block text-[11px] font-semibold text-[#77727A] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Phone className="w-3 h-3 text-[#C65A32]" />
                  <span>Mobile / WhatsApp Number</span>
                </label>
                <div className="relative flex items-center rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] overflow-hidden focus-within:border-[#64143B] focus-within:ring-1 focus-within:ring-[#64143B]/20 transition-all shadow-2xs">
                  <span className="pl-3.5 pr-2 text-xs font-semibold text-[#77727A] select-none shrink-0 border-r border-[#E7E2E0] bg-white/60 py-2.5">
                    🇮🇳 +91
                  </span>
                  <input
                    type="tel"
                    value={editPhone.replace(/^\+91\s*/, '')}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setEditPhone(raw ? (raw.startsWith('+91') ? raw : `+91 ${raw.trim()}`) : '');
                    }}
                    placeholder="98260 12345"
                    className="w-full px-3 py-2.5 text-xs sm:text-[13px] font-medium text-[#29252A] outline-none bg-transparent"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Astrological Birth Profile */}
          <div className="bg-[#FFFDF9] border border-[#E7E2E0] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#64143B] uppercase tracking-wider">
              <div className="w-6 h-6 rounded-md bg-[#FAF0EB] flex items-center justify-center text-[#C65A32]">
                <Compass className="w-3.5 h-3.5" />
              </div>
              <span>Astrological Birth Details (Kundali & Lagna)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Date of Birth */}
              <div>
                <label className="block text-[11px] font-semibold text-[#77727A] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-[#C65A32]" />
                  <span>Date of Birth</span>
                </label>
                <input
                  type="date"
                  value={editDateOfBirth}
                  onChange={(e) => setEditDateOfBirth(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 transition-all shadow-2xs"
                />
              </div>

              {/* Time of Birth */}
              <div>
                <label className="block text-[11px] font-semibold text-[#77727A] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#C65A32]" />
                  <span>Time of Birth</span>
                </label>
                <input
                  type="time"
                  value={editTimeOfBirth}
                  onChange={(e) => setEditTimeOfBirth(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 transition-all shadow-2xs"
                />
              </div>

              {/* Place of Birth */}
              <div>
                <label className="block text-[11px] font-semibold text-[#77727A] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#C65A32]" />
                  <span>Place of Birth (City, State)</span>
                </label>
                <input
                  type="text"
                  value={editPlaceOfBirth}
                  onChange={(e) => setEditPlaceOfBirth(e.target.value)}
                  placeholder="e.g. Varanasi, Uttar Pradesh"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 transition-all shadow-2xs"
                />
              </div>

              {/* Vedic Zodiac Sign / Rashi */}
              <div>
                <label className="block text-[11px] font-semibold text-[#77727A] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#C65A32]" />
                  <span>Vedic Zodiac Sign (Rashi)</span>
                </label>
                <select
                  value={editZodiacSign}
                  onChange={(e) => setEditZodiacSign(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E2E0] bg-[#FAF9F7] text-xs sm:text-[13px] font-medium text-[#29252A] focus:outline-none focus:border-[#64143B] focus:ring-1 focus:ring-[#64143B]/20 transition-all shadow-2xs"
                >
                  {ZODIAC_OPTIONS.map((item) => (
                    <option key={item.sign} value={item.sign}>
                      {item.sign} — {item.rashi}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Pinned Action Footer */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E7E2E0]">
            <button
              type="button"
              onClick={onClose}
              disabled={editLoading}
              className="px-5 py-2.5 rounded-xl border border-[#E7E2E0] bg-[#F3F1EF] hover:bg-[#EBE7E4] text-[#4A454D] text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={editLoading}
              className="px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs sm:text-[13px] font-semibold shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 active:scale-[0.99]"
            >
              {editLoading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Save Profile</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
