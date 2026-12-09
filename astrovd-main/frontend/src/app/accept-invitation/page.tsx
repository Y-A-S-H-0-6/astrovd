'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Footer } from '../../components/Footer';
import { PageHeader } from '../../components/PageHeader';
import {
  Mail,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  KeyRound,
  RotateCw,
  Clock,
  Crown,
  User,
  ArrowRight,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { setAuthSession } from '../../lib/auth';

function AcceptInvitationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();

  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'USER'>('USER');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // 1-minute (60 seconds) validity countdown timer - same as signup OTP
  const [timeLeft, setTimeLeft] = useState(60);
  const [isExpired, setIsExpired] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(60);

  // Read query params from URL (prefilled when navigated from invite action or email link)
  useEffect(() => {
    const queryEmail = searchParams.get('email');
    const queryRole = searchParams.get('role');
    const queryOtp = searchParams.get('otp');
    const queryPwd = searchParams.get('pwd');

    if (queryEmail) {
      setEmail(queryEmail);
      if (typeof window !== 'undefined') {
        const storedPwd = sessionStorage.getItem('astrovd_invite_pwd_' + queryEmail.toLowerCase());
        if (storedPwd) {
          setPassword(storedPwd);
        } else if (queryPwd) {
          setPassword(queryPwd);
        }
      } else if (queryPwd) {
        setPassword(queryPwd);
      }
    }
    const normalizedRole = queryRole?.toUpperCase();
    if (normalizedRole === 'USER' || normalizedRole === 'ADMIN') {
      setRole(normalizedRole);
    }
    if (queryOtp) {
      setOtp(queryOtp.slice(0, 6));
    }
  }, [searchParams]);

  // 1-minute countdown timer effect
  useEffect(() => {
    if (timeLeft <= 0) {
      setIsExpired(true);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const backendBase = (
    process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api'
  ).replace(/\/api\/?$/, '');

  // Submit OTP Verification & Activate Account
  const handleVerifyAndActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();

    if (!cleanEmail) {
      setError(t('Email address is required.', 'ईमेल पता आवश्यक है।'));
      return;
    }
    if (cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      setError(t('Please enter a valid 6-digit numeric verification code.', 'कृपया 6-अंकीय मान्य सत्यापन कोड दर्ज करें।'));
      return;
    }
    if (isExpired && timeLeft === 0) {
      setError(t('Verification code has expired. Please click Resend Code to get a new one.', 'सत्यापन कोड समाप्त हो गया है। नया कोड पाने के लिए कोड पुनः भेजें पर क्लिक करें।'));
      return;
    }

    setLoading(true);

    try {
      const storedPwd = typeof window !== 'undefined' ? sessionStorage.getItem('astrovd_invite_pwd_' + cleanEmail) : null;
      const finalPassword = password.trim() || storedPwd || searchParams.get('pwd') || 'Password@2026';

      const res = await fetch(`${backendBase}/api/auth/accept-invitation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          otp: cleanOtp,
          password: finalPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const msg = Array.isArray(data.message)
          ? data.message.join(' • ')
          : data.message || 'Invalid or expired verification code. Please check and retry.';
        setError(msg);
        setLoading(false);
        return;
      }

      const activeUser = data.user || { email: cleanEmail, role };
      const userRole = activeUser.role || role;

      setSuccessMsg(
        t(
          `Account verified & activated successfully! Welcome to AstroVD as ${userRole}.`,
          `खाता सफलतापूर्वक सत्यापित और सक्रिय हुआ! AstroVD में आपका स्वागत है (${userRole})।`
        )
      );

      // Save token and session in browser
      if (data.accessToken) {
        localStorage.setItem('astro_token', data.accessToken);
      }
      if (data.user) {
        setAuthSession(data.accessToken, data.user);
      }

      // Automatically redirect after brief celebration
      setTimeout(() => {
        if (userRole === 'ADMIN' || userRole === 'SUPERADMIN') {
          router.replace('/admin');
        } else {
          router.replace('/dashboard');
        }
      }, 900);
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please check network connection and try again.');
      setLoading(false);
    }
  };

  // Resend OTP code with fresh 1-minute validity
  const handleResendCode = async () => {
    if (resendCooldown > 0 || resending) return;
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError(t('Please enter your email address to resend code.', 'कृपया कोड पुनः भेजने के लिए अपना ईमेल पता दर्ज करें।'));
      return;
    }

    setError('');
    setSuccessMsg('');
    setResending(true);

    try {
      // Try dedicated invitation resend first, fallback to standard resend-email-otp
      let res = await fetch(`${backendBase}/api/auth/resend-invitation-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });

      if (!res.ok && res.status === 404) {
        res = await fetch(`${backendBase}/api/auth/resend-email-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail }),
        });
      }

      const data = await res.json();

      if (!res.ok) {
        const msg = Array.isArray(data.message)
          ? data.message.join(' • ')
          : data.message || 'Failed to resend verification code.';
        setError(msg);
        setResending(false);
        return;
      }

      // Reset timers for fresh 1-minute expiration
      setTimeLeft(60);
      setIsExpired(false);
      setResendCooldown(60);
      setOtp('');

      setSuccessMsg(
        t(
          'A fresh 6-digit verification code (valid for 1 minute) has been dispatched to your email!',
          'आपके ईमेल पर एक नया 6-अंकीय सत्यापन कोड (1 मिनट के लिए मान्य) भेजा गया है!'
        )
      );
    } catch (err: any) {
      setError(err.message || 'Network error resending code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-2xl relative overflow-hidden">
        {/* Top Gold Accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-600 via-amber-400 to-[#5B0D15]" />

        {/* Heading */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-[#5B0D15] to-[#7B121C] text-amber-200 flex items-center justify-center shadow-lg shadow-rose-950/20 border border-amber-300/40">
            <ShieldCheck className="w-7 h-7 text-amber-300" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-[#5B0D15]">
            {t('Verify OTP & Activate', 'OTP सत्यापित करें व खाता सक्रिय करें')}
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            {t(
              'Enter the 6-digit verification code sent to your email to activate your account.',
              'अपना खाता सक्रिय करने के लिए अपने ईमेल पर भेजा गया 6-अंकीय सत्यापन कोड दर्ज करें।'
            )}
          </p>
        </div>

        {/* Status Alerts */}
        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* OTP Verification Form (Identical to Signup Page) */}
        <form onSubmit={handleVerifyAndActivate} className="space-y-4">
          {/* Target Email Box */}
          <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 text-center">
            <span className="text-[11px] text-stone-500 block mb-0.5">
              {t('Verification code sent to:', 'सत्यापन कोड भेजा गया:')}
            </span>
            <span className="text-xs font-bold text-stone-900 break-all font-mono">
              {email || 'recipient@astrovd.com'}
            </span>
            <div className="mt-1 flex items-center justify-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  role === 'ADMIN'
                    ? 'bg-purple-100 text-purple-900 border border-purple-200'
                    : 'bg-amber-100 text-amber-900 border border-amber-200'
                }`}
              >
                {role === 'ADMIN' ? (
                  <Crown className="w-3 h-3 text-purple-700" />
                ) : (
                  <User className="w-3 h-3 text-amber-700" />
                )}
                <span>Role: {role}</span>
              </span>
            </div>
          </div>

          {/* 6-Digit OTP Field (Large font, centered, tracking) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 block text-center">
              {t('Enter 6-Digit Verification Code', '6-अंकीय सत्यापन कोड दर्ज करें')}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                autoFocus
                disabled={loading}
                value={otp}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setOtp(val);
                  if (error) setError('');
                }}
                className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-white border text-stone-900 text-center font-mono text-xl tracking-[0.4em] font-bold focus:outline-none shadow-sm transition-all ${
                  isExpired
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                    : 'border-stone-300 focus:border-[#D4AF37] focus:ring-2 focus:ring-amber-500/20'
                }`}
                placeholder="••••••"
              />
            </div>

            {/* 1-Minute Live Countdown Timer */}
            <div className="flex items-center justify-center gap-1.5 pt-1 text-xs font-medium">
              <Clock className={`w-3.5 h-3.5 ${isExpired ? 'text-rose-600' : 'text-amber-700 animate-pulse'}`} />
              {isExpired ? (
                <span className="text-rose-700 font-semibold">
                  {t('OTP code expired (1 min over). Please resend.', 'OTP कोड समाप्त हो गया (1 मिनट समाप्त)। कृपया पुनः भेजें।')}
                </span>
              ) : (
                <span className="text-stone-600">
                  {t('Code valid for:', 'कोड मान्य समय:')}{' '}
                  <strong className="font-mono text-[#5B0D15] font-bold text-sm">
                    {formatTime(timeLeft)}
                  </strong>
                  <span className="text-[10px] text-stone-400 ml-1 font-normal">
                    (1 min validity)
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Big Action Button: Verify & Activate */}
          <button
            type="submit"
            disabled={loading || otp.length !== 6 || (isExpired && timeLeft === 0)}
            className={`shine shine-lg w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-[#5B0D15] via-[#7B121C] to-[#480A10] hover:from-[#7B121C] hover:to-[#5B0D15] text-amber-100 font-serif font-bold text-sm shadow-xl shadow-rose-950/20 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${loading ? 'shine--loading' : ''}`}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                <span>{t('Activating Account...', 'खाता सक्रिय हो रहा है...')}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-amber-300" />
                <span>
                  {t(
                    `Verify & Activate as ${role}`,
                    `${role} के रूप में सत्यापित व सक्रिय करें`
                  )}
                </span>
              </>
            )}
          </button>

          {/* Bottom Resend & Back Row */}
          <div className="flex items-center justify-between pt-2 text-xs border-t border-stone-100">
            <Link
              href="/admin"
              className="text-stone-500 hover:text-stone-800 underline cursor-pointer"
            >
              ← {t('Back to Dashboard', 'डैशबोर्ड पर वापस')}
            </Link>

            <button
              type="button"
              disabled={resending || resendCooldown > 0}
              onClick={handleResendCode}
              className="text-[#8B2635] hover:text-[#5B0D15] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RotateCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>
                {resendCooldown > 0
                  ? t(`Resend in ${resendCooldown}s`, `${resendCooldown}s में पुनः भेजें`)
                  : t('Resend Code', 'कोड पुनः भेजें')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AcceptInvitationPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-stone-800">
      <PageHeader
        breadcrumb="Account Activation"
        title="Account Invitation Activation"
        subtitle="Verify your 6-digit OTP code to activate your AstroVD platform account"
      />
      <main className="flex-1 flex items-center justify-center py-10 px-4">
        <Suspense
          fallback={
            <div className="p-12 text-center text-xs text-stone-500">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-amber-600" />
              Loading invitation verification...
            </div>
          }
        >
          <AcceptInvitationContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
