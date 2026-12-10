import React, { useEffect } from 'react';
import { useScrollLock } from '../../../lib/scrollLock';
import {
  Plus,
  Edit3,
  Ban,
  Sparkles,
  X,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Clock,
  Trash2,
} from 'lucide-react';

const HOUR_OPTIONS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINUTE_OPTIONS = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];
const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120];

function parseTimeParts(timeStr: string): { hour: string; minute: string; period: 'AM' | 'PM' } {
  const clean = (timeStr || '').trim().toUpperCase();
  const period: 'AM' | 'PM' = clean.includes('PM') ? 'PM' : 'AM';
  const match = clean.match(/(\d{1,2})(?::(\d{1,2}))?/);
  let hourNum = match ? parseInt(match[1], 10) : 10;
  let minNum = match && match[2] !== undefined ? parseInt(match[2], 10) : 0;

  if (Number.isNaN(hourNum) || hourNum < 1 || hourNum > 12) hourNum = 10;
  if (Number.isNaN(minNum) || minNum < 0 || minNum > 59) minNum = 0;

  return {
    hour: String(hourNum).padStart(2, '0'),
    minute: String(minNum).padStart(2, '0'),
    period,
  };
}

function formatSlotTime(hour: string, minute: string, period: 'AM' | 'PM') {
  return `${hour}:${minute} ${period}`;
}

function TimePickerField({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const { hour, minute, period } = parseTimeParts(value);
  const minuteList = MINUTE_OPTIONS.includes(minute)
    ? MINUTE_OPTIONS
    : [...MINUTE_OPTIONS, minute].sort();

  const selectCls =
    'px-3 py-2.5 rounded-xl border border-[#DDD4C8] bg-[#FAF7F2]/60 disabled:bg-[#EFECE6] disabled:text-[#5E524C] text-xs font-semibold text-[#1C1513] focus:outline-none focus:ring-2 focus:ring-[#5B0D15]/25 focus:border-[#5B0D15] cursor-pointer disabled:cursor-not-allowed';

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1.5 flex-1">
        <select
          aria-label="Hour"
          disabled={disabled}
          value={hour}
          onChange={(e) => onChange(formatSlotTime(e.target.value, minute, period))}
          className={`flex-1 ${selectCls}`}
        >
          {HOUR_OPTIONS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span className="text-xs font-bold text-[#5E524C]">:</span>
        <select
          aria-label="Minute"
          disabled={disabled}
          value={minute}
          onChange={(e) => onChange(formatSlotTime(hour, e.target.value, period))}
          className={`flex-1 ${selectCls}`}
        >
          {minuteList.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>
      <div className="flex rounded-xl bg-[#FAF7F2] p-1 border border-[#DDD4C8] shrink-0">
        {(['AM', 'PM'] as const).map((p) => (
          <button
            key={p}
            type="button"
            disabled={disabled}
            onClick={() => onChange(formatSlotTime(hour, minute, p))}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              period === p
                ? 'bg-[#5B0D15] text-white shadow-xs'
                : 'text-[#5E524C] hover:text-[#1C1513]'
            }`}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

function DurationSelectField({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  const safeVal = Number.isFinite(value) && value >= 10 && value <= 180 ? value : 45;
  const options = DURATION_OPTIONS.includes(safeVal)
    ? DURATION_OPTIONS
    : [...DURATION_OPTIONS, safeVal].sort((a, b) => a - b);

  return (
    <select
      value={safeVal}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD4C8] bg-[#FAF7F2]/60 text-xs font-semibold text-[#1C1513] focus:outline-none focus:ring-2 focus:ring-[#5B0D15]/25 focus:border-[#5B0D15] cursor-pointer"
    >
      {options.map((mins) => (
        <option key={mins} value={mins}>
          {mins} mins
        </option>
      ))}
    </select>
  );
}

interface AvailabilityModalsProps {
  availabilityDate: string;
  createSlotModalOpen: boolean;
  setCreateSlotModalOpen: (b: boolean) => void;
  newSlotTime: string;
  setNewSlotTime: (s: string) => void;
  newSlotDuration: number;
  setNewSlotDuration: (n: number) => void;
  newSlotPublished: boolean;
  setNewSlotPublished: (b: boolean) => void;
  newSlotNotes: string;
  setNewSlotNotes: (s: string) => void;
  createSlotLoading: boolean;
  createSlotError: string | null;
  handleCreateSlot: (e: React.FormEvent) => void;
  editSlotModalOpen: boolean;
  setEditSlotModalOpen: (b: boolean) => void;
  slotToEdit: any | null;
  setSlotToEdit: (s: any | null) => void;
  editSlotTime: string;
  setEditSlotTime: (s: string) => void;
  editSlotDuration: number;
  setEditSlotDuration: (n: number) => void;
  editSlotPublished: boolean;
  setEditSlotPublished: (b: boolean) => void;
  editSlotNotes: string;
  setEditSlotNotes: (s: string) => void;
  editSlotLoading: boolean;
  editSlotError: string | null;
  handleUpdateSlot: (e: React.FormEvent) => void;
  blockDateModalOpen: boolean;
  setBlockDateModalOpen: (b: boolean) => void;
  blockDateReason: string;
  setBlockDateReason: (s: string) => void;
  blockDateLoading: boolean;
  handleBlockDate: (e: React.FormEvent) => void;
  initScheduleModalOpen: boolean;
  setInitScheduleModalOpen: (b: boolean) => void;
  initScheduleDays: number;
  setInitScheduleDays: (n: number) => void;
  initScheduleLoading: boolean;
  handleInitStandardSchedule: (e: React.FormEvent) => void;
  slotToDelete: any | null;
  setSlotToDelete: (s: any | null) => void;
  deleteSlotLoading: boolean;
  handleConfirmDeleteSlot: () => void;
  configureSlotsModalOpen: boolean;
  setConfigureSlotsModalOpen: (b: boolean) => void;
  configSlotCount: number;
  setConfigSlotCount: (n: number) => void;
  configSlotDuration: number;
  setConfigSlotDuration: (n: number) => void;
  configStartTime: string;
  setConfigStartTime: (s: string) => void;
  configGapMinutes: number;
  setConfigGapMinutes: (n: number) => void;
  configSlotsLoading: boolean;
  configSlotsError: string | null;
  handleConfigureSlots: (e: React.FormEvent) => void;
  blockedWeekdaysModalOpen: boolean;
  setBlockedWeekdaysModalOpen: (b: boolean) => void;
  blockedWeekdays: number[];
  setBlockedWeekdays: React.Dispatch<React.SetStateAction<number[]>>;
  blockedWeekdaysReason: string;
  setBlockedWeekdaysReason: (s: string) => void;
  blockedWeekdaysLoading: boolean;
  blockedWeekdaysError: string | null;
  handleSaveBlockedWeekdays: (e: React.FormEvent) => void;
}

export default function AvailabilityModals({
  availabilityDate,
  createSlotModalOpen,
  setCreateSlotModalOpen,
  newSlotTime,
  setNewSlotTime,
  newSlotDuration,
  setNewSlotDuration,
  newSlotPublished,
  setNewSlotPublished,
  newSlotNotes,
  setNewSlotNotes,
  createSlotLoading,
  createSlotError,
  handleCreateSlot,
  editSlotModalOpen,
  setEditSlotModalOpen,
  slotToEdit,
  setSlotToEdit,
  editSlotTime,
  setEditSlotTime,
  editSlotDuration,
  setEditSlotDuration,
  editSlotPublished,
  setEditSlotPublished,
  editSlotNotes,
  setEditSlotNotes,
  editSlotLoading,
  editSlotError,
  handleUpdateSlot,
  blockDateModalOpen,
  setBlockDateModalOpen,
  blockDateReason,
  setBlockDateReason,
  blockDateLoading,
  handleBlockDate,
  initScheduleModalOpen,
  setInitScheduleModalOpen,
  initScheduleDays,
  setInitScheduleDays,
  initScheduleLoading,
  handleInitStandardSchedule,
  slotToDelete,
  setSlotToDelete,
  deleteSlotLoading,
  handleConfirmDeleteSlot,
  configureSlotsModalOpen,
  setConfigureSlotsModalOpen,
  configSlotCount,
  setConfigSlotCount,
  configSlotDuration,
  setConfigSlotDuration,
  configStartTime,
  setConfigStartTime,
  configGapMinutes,
  setConfigGapMinutes,
  configSlotsLoading,
  configSlotsError,
  handleConfigureSlots,
  blockedWeekdaysModalOpen,
  setBlockedWeekdaysModalOpen,
  blockedWeekdays,
  setBlockedWeekdays,
  blockedWeekdaysReason,
  setBlockedWeekdaysReason,
  blockedWeekdaysLoading,
  blockedWeekdaysError,
  handleSaveBlockedWeekdays,
}: AvailabilityModalsProps) {
  const isAnyModalOpen = Boolean(
    createSlotModalOpen ||
      editSlotModalOpen ||
      blockDateModalOpen ||
      initScheduleModalOpen ||
      slotToDelete ||
      configureSlotsModalOpen ||
      blockedWeekdaysModalOpen
  );

  // Lock body scroll and prevent background scroll chaining
  useScrollLock(isAnyModalOpen);

  useEffect(() => {
    if (!isAnyModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (createSlotModalOpen) setCreateSlotModalOpen(false);
        if (editSlotModalOpen) {
          setEditSlotModalOpen(false);
          setSlotToEdit(null);
        }
        if (blockDateModalOpen) setBlockDateModalOpen(false);
        if (initScheduleModalOpen) setInitScheduleModalOpen(false);
        if (configureSlotsModalOpen) setConfigureSlotsModalOpen(false);
        if (blockedWeekdaysModalOpen) setBlockedWeekdaysModalOpen(false);
        if (slotToDelete && !deleteSlotLoading) setSlotToDelete(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isAnyModalOpen,
    createSlotModalOpen,
    editSlotModalOpen,
    blockDateModalOpen,
    initScheduleModalOpen,
    slotToDelete,
    deleteSlotLoading,
    setCreateSlotModalOpen,
    setEditSlotModalOpen,
    setSlotToEdit,
    setBlockDateModalOpen,
    setInitScheduleModalOpen,
    setSlotToDelete,
  ]);

  return (
    <>
      {/* CREATE SLOT MODAL */}
      {createSlotModalOpen && (
        <div
          data-lenis-prevent="true"
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain modal-backdrop-contain animate-fadeIn"
        >
          <div className="relative w-full max-w-md rounded-2xl bg-white border border-[#E8E1D7] shadow-2xl overflow-hidden text-[#1C1513] modal-scroll-container font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
            <div className="px-6 py-4 bg-gradient-to-r from-[#3D0810] via-[#5B0D15] to-[#2B050B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Plus className="w-4 h-4 text-[#F3C969]" />
                <h3 className="font-['Playfair_Display',Georgia,serif] font-semibold text-lg text-white">
                  Create Custom Slot
                </h3>
              </div>
              <button
                onClick={() => setCreateSlotModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/15 text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSlot} className="p-6 space-y-4">
              {createSlotError && (
                <div className="p-3.5 rounded-xl bg-[#FDF7F8] border border-[#E8C9D0] text-[#4A1219] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#5B0D15]" />
                  <span>{createSlotError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                  Selected Date
                </label>
                <input
                  type="date"
                  disabled
                  value={availabilityDate}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD4C8] bg-[#EFECE6] text-[#5E524C] text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                  Start Time
                </label>
                <TimePickerField value={newSlotTime} onChange={setNewSlotTime} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                  Duration (Minutes)
                </label>
                <DurationSelectField value={newSlotDuration} onChange={setNewSlotDuration} />
              </div>

              <div className="flex items-center gap-2.5 pt-0.5">
                <input
                  type="checkbox"
                  id="newSlotPublished"
                  checked={newSlotPublished}
                  onChange={(e) => setNewSlotPublished(e.target.checked)}
                  className="rounded accent-[#5B0D15] focus:ring-[#5B0D15]"
                />
                <label htmlFor="newSlotPublished" className="text-xs font-medium text-[#1C1513] cursor-pointer">
                  Publish immediately (visible for booking)
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                  Admin Notes <span className="font-normal text-[#786D67]">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={newSlotNotes}
                  onChange={(e) => setNewSlotNotes(e.target.value)}
                  placeholder="e.g. Morning consultation slot"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD4C8] bg-[#FAF7F2]/60 text-xs font-medium text-[#1C1513] placeholder:text-[#8A7C75] focus:outline-none focus:ring-2 focus:ring-[#5B0D15]/25 focus:border-[#5B0D15]"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2.5 border-t border-[#EFEAE2]">
                <button
                  type="button"
                  onClick={() => setCreateSlotModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDD4C8] bg-white hover:bg-[#FAF7F2] text-[#5E524C] text-xs font-semibold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSlotLoading}
                  className="px-5 py-2 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {createSlotLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5 text-[#F3C969]" />}
                  <span>Create Slot</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT SLOT MODAL */}
      {editSlotModalOpen && slotToEdit && (
        <div
          data-lenis-prevent="true"
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain modal-backdrop-contain animate-fadeIn"
        >
          <div className="relative w-full max-w-md rounded-2xl bg-white border border-[#E8E1D7] shadow-2xl overflow-hidden text-[#1C1513] modal-scroll-container font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
            <div className="px-6 py-4 bg-gradient-to-r from-[#3D0810] via-[#5B0D15] to-[#2B050B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Edit3 className="w-4 h-4 text-[#F3C969]" />
                <h3 className="font-['Playfair_Display',Georgia,serif] font-semibold text-lg text-white">
                  Edit Consultation Slot
                </h3>
              </div>
              <button
                onClick={() => {
                  setEditSlotModalOpen(false);
                  setSlotToEdit(null);
                }}
                className="p-1.5 rounded-full hover:bg-white/15 text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateSlot} className="p-6 space-y-4">
              {editSlotError && (
                <div className="p-3.5 rounded-xl bg-[#FDF7F8] border border-[#E8C9D0] text-[#4A1219] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#5B0D15]" />
                  <span>{editSlotError}</span>
                </div>
              )}

              {slotToEdit.isBooked && (
                <div className="p-3.5 rounded-xl bg-[#FDF7F8] border border-[#E8C9D0] text-[#4A1219] text-xs leading-relaxed">
                  <strong>Active booking confirmed:</strong> Start time is locked to preserve the customer appointment. You can still update duration, notes, or visibility.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                  Start Time
                </label>
                <TimePickerField
                  value={editSlotTime}
                  onChange={setEditSlotTime}
                  disabled={slotToEdit.isBooked}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                  Duration (Minutes)
                </label>
                <DurationSelectField value={editSlotDuration} onChange={setEditSlotDuration} />
              </div>

              <div className="flex items-center gap-2.5 pt-0.5">
                <input
                  type="checkbox"
                  id="editSlotPublished"
                  checked={editSlotPublished}
                  onChange={(e) => setEditSlotPublished(e.target.checked)}
                  className="rounded accent-[#5B0D15] focus:ring-[#5B0D15]"
                />
                <label htmlFor="editSlotPublished" className="text-xs font-medium text-[#1C1513] cursor-pointer">
                  Published (visible for booking)
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                  Admin Notes <span className="font-normal text-[#786D67]">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={editSlotNotes}
                  onChange={(e) => setEditSlotNotes(e.target.value)}
                  placeholder="Remarks or instructions"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD4C8] bg-[#FAF7F2]/60 text-xs font-medium text-[#1C1513] placeholder:text-[#8A7C75] focus:outline-none focus:ring-2 focus:ring-[#5B0D15]/25 focus:border-[#5B0D15]"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2.5 border-t border-[#EFEAE2]">
                <button
                  type="button"
                  onClick={() => {
                    setEditSlotModalOpen(false);
                    setSlotToEdit(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-[#DDD4C8] bg-white hover:bg-[#FAF7F2] text-[#5E524C] text-xs font-semibold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSlotLoading}
                  className="px-5 py-2 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {editSlotLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 text-[#F3C969]" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BLOCK DATE MODAL */}
      {blockDateModalOpen && (
        <div
          data-lenis-prevent="true"
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain modal-backdrop-contain animate-fadeIn"
        >
          <div className="relative w-full max-w-md rounded-2xl bg-white border border-[#E8E1D7] shadow-2xl overflow-hidden text-[#1C1513] modal-scroll-container font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
            <div className="px-6 py-4 bg-gradient-to-r from-[#3D0810] via-[#5B0D15] to-[#2B050B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Ban className="w-4 h-4 text-[#F3C969]" />
                <h3 className="font-['Playfair_Display',Georgia,serif] font-semibold text-lg text-white">
                  Block Date
                </h3>
              </div>
              <button
                onClick={() => setBlockDateModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/15 text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBlockDate} className="p-6 space-y-4">
              <div className="p-3.5 rounded-xl bg-[#FDF7F8] border border-[#E8C9D0] text-[#4A1219] text-xs leading-relaxed">
                New consultation bookings will be paused for <strong>{availabilityDate}</strong>. Existing confirmed appointments will remain unaffected.
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                  Reason <span className="font-normal text-[#786D67]">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={blockDateReason}
                  onChange={(e) => setBlockDateReason(e.target.value)}
                  placeholder="e.g. Holiday, Festival, or Personal Leave"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD4C8] bg-[#FAF7F2]/60 text-xs font-medium text-[#1C1513] placeholder:text-[#8A7C75] focus:outline-none focus:ring-2 focus:ring-[#5B0D15]/25 focus:border-[#5B0D15]"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2.5 border-t border-[#EFEAE2]">
                <button
                  type="button"
                  onClick={() => setBlockDateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDD4C8] bg-white hover:bg-[#FAF7F2] text-[#5E524C] text-xs font-semibold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={blockDateLoading}
                  className="px-5 py-2 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {blockDateLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Ban className="w-3.5 h-3.5 text-[#F3C969]" />}
                  <span>Block Date</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INITIALIZE STANDARD SCHEDULE MODAL */}
      {initScheduleModalOpen && (
        <div
          data-lenis-prevent="true"
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain modal-backdrop-contain animate-fadeIn"
        >
          <div className="relative w-full max-w-md rounded-3xl bg-[#FFFDF9] border border-amber-300 shadow-2xl overflow-hidden text-[#3B1E22] modal-scroll-container">
            <div className="px-6 py-4 bg-gradient-to-r from-[#5B0D15] via-[#7B121C] to-[#3B1E22] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-300" />
                <h3 className="font-serif font-bold text-lg text-amber-100">Initialize Vedic Schedule</h3>
              </div>
              <button
                onClick={() => setInitScheduleModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleInitStandardSchedule} className="p-6 space-y-4">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs leading-relaxed">
                This will automatically create standard consultation slots (<strong>10:00 AM, 11:30 AM, 02:00 PM, 03:30 PM, 05:00 PM, 06:30 PM</strong>) for consecutive days starting from <strong>{availabilityDate}</strong> without overwriting existing bookings.
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Start Date:
                </label>
                <input
                  type="date"
                  disabled
                  value={availabilityDate}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-100 text-stone-600 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Number of Consecutive Days to Initialize (1 - 14):
                </label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  required
                  value={initScheduleDays}
                  onChange={(e) => setInitScheduleDays(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-[#FFFDF9] text-xs font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#5B0D15]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setInitScheduleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 bg-[#FFFDF9] hover:bg-stone-50 text-stone-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={initScheduleLoading}
                  className="px-5 py-2 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-amber-100 text-xs font-bold shadow transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {initScheduleLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
                  <span>Initialize {initScheduleDays} Day(s)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* DELETE SLOT CONFIRMATION MODAL */}
      {slotToDelete && (
        <div
          data-lenis-prevent="true"
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overscroll-contain modal-backdrop-contain animate-fadeIn"
        >
          <div className="relative w-full max-w-md bg-[#FFFDF9] rounded-3xl border border-rose-200 shadow-2xl overflow-hidden flex flex-col modal-scroll-container">
            {/* Header */}
            <div className="px-6 py-5 bg-gradient-to-r from-rose-900 via-rose-800 to-[#5B0D15] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-200 border border-rose-300/40 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5 text-rose-300" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-bold text-rose-100">
                    Delete Consultation Slot
                  </h3>
                  <p className="text-[11px] text-rose-200">
                    Are you sure you want to delete this slot?
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSlotToDelete(null)}
                disabled={deleteSlotLoading}
                className="p-1.5 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-amber-200/80 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-stone-500 font-medium">Date:</span>
                  <span className="font-bold text-[#3B1E22]">{slotToDelete.date}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-500 font-medium">Time Window:</span>
                  <span className="font-mono font-bold text-base text-[#5B0D15]">{slotToDelete.startTime}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-500 font-medium">Duration:</span>
                  <span className="font-semibold text-stone-800">{slotToDelete.durationMinutes} minutes</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-500 font-medium">Visibility:</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      slotToDelete.isPublished
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-stone-100 text-stone-600 border border-stone-200'
                    }`}
                  >
                    {slotToDelete.isPublished ? 'Published to Seekers' : 'Unpublished (Draft)'}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1">
                <p className="font-bold flex items-center gap-1.5 text-rose-950">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-700" />
                  <span>Important Confirmation</span>
                </p>
                <p className="text-[11px] text-rose-800 leading-relaxed">
                  This consultation window will be permanently removed from the schedule. Seekers will no longer be able to view or reserve this slot.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSlotToDelete(null)}
                  disabled={deleteSlotLoading}
                  className="px-5 py-2.5 rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteSlot}
                  disabled={deleteSlotLoading}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-700 to-rose-900 hover:opacity-95 disabled:opacity-50 text-white text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  {deleteSlotLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Deleting Slot...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Yes, Delete Slot</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIGURE DAY SLOTS MODAL (SLOT COUNT & DURATION) */}
      {configureSlotsModalOpen && (
        <div
          data-lenis-prevent="true"
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain modal-backdrop-contain animate-fadeIn"
        >
          <div className="relative w-full max-w-md rounded-2xl bg-white border border-[#E8E1D7] shadow-2xl overflow-hidden text-[#1C1513] modal-scroll-container font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
            <div className="px-6 py-4 bg-gradient-to-r from-[#3D0810] via-[#5B0D15] to-[#2B050B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Edit3 className="w-4 h-4 text-[#F3C969]" />
                <h3 className="font-['Playfair_Display',Georgia,serif] font-semibold text-lg text-white">
                  Edit Default Slots
                </h3>
              </div>
              <button
                onClick={() => setConfigureSlotsModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/15 text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfigureSlots} className="p-6 space-y-4">
              {configSlotsError && (
                <div className="p-3.5 rounded-xl bg-[#FDF7F8] border border-[#E8C9D0] text-[#4A1219] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#5B0D15]" />
                  <span>{configSlotsError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                    Number of Slots
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    required
                    value={configSlotCount}
                    onChange={(e) => setConfigSlotCount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD4C8] bg-[#FAF7F2]/60 text-xs font-semibold text-[#1C1513] focus:outline-none focus:ring-2 focus:ring-[#5B0D15]/25 focus:border-[#5B0D15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                    Slot Duration (Mins)
                  </label>
                  <DurationSelectField value={configSlotDuration} onChange={setConfigSlotDuration} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                  First Slot Start Time
                </label>
                <TimePickerField value={configStartTime} onChange={setConfigStartTime} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                  Break Between Slots (Minutes)
                </label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  required
                  value={configGapMinutes}
                  onChange={(e) => setConfigGapMinutes(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD4C8] bg-[#FAF7F2]/60 text-xs font-medium text-[#1C1513] focus:outline-none focus:ring-2 focus:ring-[#5B0D15]/25 focus:border-[#5B0D15]"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#FDF7F8] border border-[#E8C9D0] text-[#4A1219] text-xs leading-relaxed">
                These settings apply as the default schedule across all dates. Existing booked slots are always preserved.
              </div>

              <div className="pt-3 flex justify-end gap-2.5 border-t border-[#EFEAE2]">
                <button
                  type="button"
                  onClick={() => setConfigureSlotsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDD4C8] bg-white hover:bg-[#FAF7F2] text-[#5E524C] text-xs font-semibold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={configSlotsLoading}
                  className="px-5 py-2 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {configSlotsLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 text-[#F3C969]" />}
                  <span>Save Slot Settings</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BLOCK WEEKLY DAYS MODAL (RECURRING WEEKDAYS) */}
      {blockedWeekdaysModalOpen && (
        <div
          data-lenis-prevent="true"
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto overscroll-contain modal-backdrop-contain animate-fadeIn"
        >
          <div className="relative w-full max-w-md rounded-2xl bg-white border border-[#E8E1D7] shadow-2xl overflow-hidden text-[#1C1513] modal-scroll-container font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
            <div className="px-6 py-4 bg-gradient-to-r from-[#3D0810] via-[#5B0D15] to-[#2B050B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Ban className="w-4 h-4 text-[#F3C969]" />
                <h3 className="font-['Playfair_Display',Georgia,serif] font-semibold text-lg text-white">
                  Block Weekly Days
                </h3>
              </div>
              <button
                onClick={() => setBlockedWeekdaysModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/15 text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBlockedWeekdays} className="p-6 space-y-4">
              {blockedWeekdaysError && (
                <div className="p-3.5 rounded-xl bg-[#FDF7F8] border border-[#E8C9D0] text-[#4A1219] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#5B0D15]" />
                  <span>{blockedWeekdaysError}</span>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-[#FDF7F8] border border-[#E8C9D0] text-[#4A1219] text-xs leading-relaxed">
                Selected weekdays will be blocked automatically every week across the admin schedule and booking page.
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-2">
                  Select Days to Block Every Week
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {[
                    { day: 0, label: 'Sun' },
                    { day: 1, label: 'Mon' },
                    { day: 2, label: 'Tue' },
                    { day: 3, label: 'Wed' },
                    { day: 4, label: 'Thu' },
                    { day: 5, label: 'Fri' },
                    { day: 6, label: 'Sat' },
                  ].map(({ day, label }) => {
                    const isSelected = blockedWeekdays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() =>
                          setBlockedWeekdays((prev) =>
                            prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
                          )
                        }
                        className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#5B0D15] border-[#5B0D15] text-white shadow-xs'
                            : 'bg-[#FAF7F2]/60 border-[#DDD4C8] text-[#1C1513] hover:bg-[#FAF7F2]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1513] mb-1.5">
                  Reason <span className="font-normal text-[#786D67]">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={blockedWeekdaysReason}
                  onChange={(e) => setBlockedWeekdaysReason(e.target.value)}
                  placeholder="e.g. Weekly Off (Every Sunday)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD4C8] bg-[#FAF7F2]/60 text-xs font-medium text-[#1C1513] placeholder:text-[#8A7C75] focus:outline-none focus:ring-2 focus:ring-[#5B0D15]/25 focus:border-[#5B0D15]"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2.5 border-t border-[#EFEAE2]">
                <button
                  type="button"
                  onClick={() => setBlockedWeekdaysModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDD4C8] bg-white hover:bg-[#FAF7F2] text-[#5E524C] text-xs font-semibold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={blockedWeekdaysLoading}
                  className="px-5 py-2 rounded-xl bg-[#5B0D15] hover:bg-[#480a11] text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {blockedWeekdaysLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 text-[#F3C969]" />}
                  <span>Save Blocked Days</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
