import React, { useState, useEffect } from 'react';
import { useScrollLock } from '../../../lib/scrollLock';
import {
  Mail,
  Send,
  X,
  AlertCircle,
  Clock,
  ShieldCheck,
  RefreshCw,
  Eye,
  EyeOff,
  Lock,
  User,
  Crown,
} from 'lucide-react';

interface GenerateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSuperadmin: boolean;
  genName: string;
  setGenName: (s: string) => void;
  genEmail: string;
  setGenEmail: (s: string) => void;
  genPassword: string;
  setGenPassword: (s: string) => void;
  genRole: 'USER' | 'ADMIN';
  setGenRole: (r: 'USER' | 'ADMIN') => void;
  lockedRole?: 'USER' | 'ADMIN';
  genDateOfBirth?: string;
  setGenDateOfBirth?: (s: string) => void;
  genTimeOfBirth?: string;
  setGenTimeOfBirth?: (s: string) => void;
  genPlaceOfBirth?: string;
  setGenPlaceOfBirth?: (s: string) => void;
  genZodiacSign?: string;
  setGenZodiacSign?: (s: string) => void;
  genWalletBalance?: number;
  setGenWalletBalance?: (n: number) => void;
  genError: string | null;
  genLoading: boolean;
  onGenerateProfile?: (e: React.FormEvent) => void;
  onInviteUser?: (e: React.FormEvent) => void;
  inviteSuccess?: { email: string; role: 'USER' | 'ADMIN'; name?: string } | null;
  onClearInviteSuccess?: () => void;
}

export default function GenerateUserModal({
  isOpen,
  onClose,
  isSuperadmin,
  genName,
  setGenName,
  genEmail,
  setGenEmail,
  genPassword,
  setGenPassword,
  genRole,
  setGenRole,
  lockedRole,
  genWalletBalance,
  setGenWalletBalance,
  genError,
  genLoading,
  onGenerateProfile,
  onInviteUser,
  inviteSuccess,
  onClearInviteSuccess,
}: GenerateUserModalProps) {
  const [showPassword, setShowPassword] = useState(false);

  // Lock body scroll and prevent background scroll chaining
  useScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !genLoading) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, genLoading, onClose]);

  if (!isOpen) return null;

  return (
    <div
      data-lenis-prevent="true"
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overscroll-contain modal-backdrop-contain animate-fadeIn"
    >
      <div className="font-admin relative w-full max-w-lg bg-[#FFFDF9] rounded-2xl border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header - Restored previous signature rich background without golden borders */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#5B0D15] via-[#4A0A21] to-[#3B1E22] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 text-white flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white tracking-tight">
                {genRole === 'ADMIN'
                  ? 'Invite / Generate Admin via OTP'
                  : 'Invite / Generate User via OTP'}
              </h3>
              <p className="text-xs text-white/80 font-normal">
                Enter details to send a 6-digit OTP verification code
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content View */}
        {inviteSuccess ? (
          <div
            data-lenis-prevent="true"
            className="p-8 space-y-5 text-center modal-scroll-container overscroll-contain animate-fadeIn"
          >
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF3DF] text-[#7A1F3D] flex items-center justify-center shadow-xs">
              <Clock className="w-7 h-7 text-[#7A1F3D] animate-pulse" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#FEF3C7] text-[#D97706]">
                <Clock className="w-3.5 h-3.5" />
                <span>Pending verification</span>
              </span>

              <h4 className="text-lg font-semibold text-stone-900 mt-3">
                Invitation Dispatched
              </h4>
              <p className="text-xs text-stone-600 mt-1.5 max-w-sm mx-auto leading-relaxed">
                An invitation email with a 6-digit verification code has been dispatched to{' '}
                <span className="text-stone-900 font-medium font-mono">{inviteSuccess.email}</span> for the role of{' '}
                <span className="text-stone-900 font-medium">{inviteSuccess.role}</span>.
              </p>
              <div className="mt-4 p-3.5 rounded-2xl bg-[#FAF3E8] border border-stone-200 text-xs text-stone-600 max-w-sm mx-auto text-left space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">Status:</span>
                  <span className="font-medium text-[#D97706]">Pending verification</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">OTP Validity:</span>
                  <span className="font-medium text-[#DC2626]">1 minute (60s)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">Verification Page:</span>
                  <span className="font-mono text-[#7A1F3D] font-medium">/accept-invitation</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E7D8C4] flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <a
                href={`/accept-invitation?email=${encodeURIComponent(inviteSuccess.email)}&role=${encodeURIComponent(inviteSuccess.role)}${genPassword?.trim() ? `&pwd=${encodeURIComponent(genPassword.trim())}` : ''}`}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#7A1F3D] hover:bg-[#721522] text-white text-xs font-medium shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Enter OTP &amp; Activate Now &rarr;</span>
              </a>
              <button
                type="button"
                onClick={onClearInviteSuccess}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-stone-500" />
                <span>Reopen Invite</span>
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={onInviteUser || onGenerateProfile}
            data-lenis-prevent="true"
            className="p-6 overflow-y-auto space-y-4 modal-scroll-container overscroll-contain"
          >
            {genError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{genError}</span>
              </div>
            )}

            {/* 1. Full Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-stone-700 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-stone-400" />
                <span>Full Name</span>
                <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={genName}
                onChange={(e) => setGenName(e.target.value)}
                placeholder="e.g. Dr. Pandit Vishal Dubey"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FAF3E8] text-xs text-stone-800 placeholder:text-stone-400 focus:bg-[#FFFDF9] focus:outline-none focus:border-[#7A1F3D] focus:ring-2 focus:ring-[#7A1F3D]/10 transition-all font-normal"
                required
              />
            </div>

            {/* 2. Email Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-stone-700 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-stone-400" />
                <span>Email Address</span>
                <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                value={genEmail}
                onChange={(e) => setGenEmail(e.target.value)}
                placeholder="recipient@astrovd.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FAF3E8] text-xs text-stone-800 placeholder:text-stone-400 focus:bg-[#FFFDF9] focus:outline-none focus:border-[#7A1F3D] focus:ring-2 focus:ring-[#7A1F3D]/10 transition-all font-normal"
                required
              />
            </div>

            {/* 3. Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-stone-700 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-stone-400" />
                  <span>Password</span>
                  <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-stone-400 font-normal">Min 8 characters</span>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={genPassword}
                  onChange={(e) => setGenPassword(e.target.value)}
                  placeholder="Enter secure password (min 8 characters)"
                  minLength={8}
                  required
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-stone-200 bg-[#FAF3E8] text-xs text-stone-800 placeholder:text-stone-400 focus:bg-[#FFFDF9] focus:outline-none focus:border-[#7A1F3D] focus:ring-2 focus:ring-[#7A1F3D]/10 transition-all font-normal [&::-ms-reveal]:hidden [&::-ms-clear]:hidden"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer p-1"
                  title={showPassword ? 'Hide password' : 'Show password'}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-stone-400 font-normal">
                User will use this password alongside their email to log in after verifying the OTP.
              </p>
            </div>

            {/* 4. Assigned Role */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-stone-700 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-stone-400" />
                <span>Assigned Role</span>
                <span className="text-rose-500">*</span>
              </label>
              <select
                value={genRole}
                onChange={(e) => {
                  const r = e.target.value as 'ADMIN' | 'USER';
                  setGenRole(r);
                  if (r === 'ADMIN' && genWalletBalance === 150) {
                    setGenWalletBalance?.(250);
                  } else if (r === 'USER' && genWalletBalance === 250) {
                    setGenWalletBalance?.(150);
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FAF3E8] text-xs text-stone-800 focus:bg-[#FFFDF9] focus:outline-none focus:border-[#7A1F3D] focus:ring-2 focus:ring-[#7A1F3D]/10 transition-all font-normal cursor-pointer"
              >
                {(!lockedRole || lockedRole === 'USER') && (
                  <option value="USER">USER (Seeker / Devotee)</option>
                )}
                {(!lockedRole || lockedRole === 'ADMIN') && (
                  <option value="ADMIN">ADMIN (Astrologer / Administrator)</option>
                )}
              </select>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 border-t border-[#E7D8C4] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={genLoading}
                className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 hover:text-stone-900 text-xs font-medium cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={genLoading || !genEmail.trim() || !genName.trim() || !genPassword.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#7A1F3D] hover:bg-[#721522] disabled:opacity-50 text-white text-xs font-medium shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                {genLoading ? (
                  <span>Sending Invitation...</span>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Invitation Email</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
