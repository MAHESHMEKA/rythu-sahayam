import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { AlertBanner, Button, Card, Input } from '../../components/ui';
import { envConfig } from '../../config/env';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import type { UserRole } from '../../types';

type LoginTab = 'phone_otp' | 'phone_password' | 'email_password';

export function LoginPage() {
  const { t } = useTranslation();
  const {
    signIn,
    signInDemoRole,
    requestPhoneOtp,
    verifyPhoneOtp,
    signInWithGoogle,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const fromPath =
    (location.state as { from?: string } | null)?.from || '/dashboard';

  const [activeTab, setActiveTab] = useState<LoginTab>('phone_otp');

  // Phone + OTP state
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  // Phone + Password state
  const [phonePwdNumber, setPhonePwdNumber] = useState('');
  const [phonePwdPassword, setPhonePwdPassword] = useState('');
  const [showPhonePassword, setShowPhonePassword] = useState(false);

  // Email + Password fallback state
  const [email, setEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [showEmailPassword, setShowEmailPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigateAfterLogin = (role: UserRole) => {
    if (
      (role === 'scheme_editor' || role === 'admin' || role === 'super_admin') &&
      fromPath.startsWith('/admin')
    ) {
      navigate(fromPath, { replace: true });
      return;
    }
    navigate(fromPath === '/admin' ? '/dashboard' : fromPath, {
      replace: true,
    });
  };

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setOtpMessage(null);
    if (!otpPhone.trim()) {
      setError(t('validation.invalidPhone'));
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await requestPhoneOtp(otpPhone);
      setOtpSent(true);
      setOtpMessage(result.message);
      setDevOtpPreview(result.devOtpPreview ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('validation.invalidPhone'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!otpCode.trim() || otpCode.trim().length < 4) {
      setError(t('validation.invalidOtp'));
      return;
    }
    setIsSubmitting(true);
    try {
      const session = await verifyPhoneOtp(otpPhone, otpCode.trim());
      navigateAfterLogin(session.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('validation.invalidOtp'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhonePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!phonePwdNumber.trim()) {
      setError(t('validation.invalidPhone'));
      return;
    }
    if (!phonePwdPassword) {
      setError(t('validation.requiredField'));
      return;
    }
    setIsSubmitting(true);
    try {
      const session = await signIn({
        phone: phonePwdNumber,
        password: phonePwdPassword,
      });
      navigateAfterLogin(session.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.networkError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError(t('validation.invalidEmail'));
      return;
    }
    if (!emailPassword) {
      setError(t('validation.requiredField'));
      return;
    }
    setIsSubmitting(true);
    try {
      const session = await signIn({
        email: email.trim(),
        password: emailPassword,
      });
      navigateAfterLogin(session.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.networkError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.networkError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoRole = async (role: UserRole) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const session = await signInDemoRole(role);
      if (
        role === 'scheme_editor' ||
        role === 'admin' ||
        role === 'super_admin'
      ) {
        navigate('/admin', { replace: true });
      } else {
        navigateAfterLogin(session.role);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.networkError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rs-container py-8 sm:py-12 max-w-lg">
      <Card padding="lg">
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#161E18] font-display">
            {t('auth.signInTitle')}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#434E46]">
            {t('auth.signInSubtitle')}
          </p>
        </div>

        {/* Prominent Guest Browsing Link */}
        <div className="mt-5 rounded-[12px] bg-[#EEFBF3] border border-[#BBF7D0] p-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs sm:text-sm font-medium text-[#14532D] flex items-center gap-2">
            <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('home.heroExploreCta')}</span>
          </span>
          <Link
            to="/schemes"
            className="min-h-[40px] px-3 rounded-[8px] bg-white border border-[#BBF7D0] text-xs sm:text-sm font-bold text-[#0E4D24] hover:bg-[#DCFCE7] inline-flex items-center gap-1.5"
          >
            <span>{t('nav.exploreSchemes')}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* 2 Primary Mobile Login Tabs */}
        <div
          role="tablist"
          aria-label={t('auth.signInTitle')}
          className="mt-6 grid grid-cols-2 gap-2 rounded-[12px] bg-[#F5F1E8] p-1.5 border border-[#E5E0D5]"
        >
          {(
            [
              {
                id: 'phone_otp',
                label: t('auth.tabPhoneOtp'),
                Icon: Smartphone,
              },
              {
                id: 'phone_password',
                label: t('auth.tabPhonePassword'),
                Icon: Phone,
              },
            ] as const
          ).map(({ id, label, Icon }) => {
            const selected = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => {
                  setActiveTab(id);
                  setError(null);
                }}
                className={[
                  'min-h-[44px] px-3 py-2 rounded-[10px] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
                  selected
                    ? 'bg-[#0E4D24] text-white shadow-xs'
                    : 'text-[#161E18] hover:bg-white/70',
                ].join(' ')}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mt-4">
            <AlertBanner variant="error">{error}</AlertBanner>
          </div>
        )}

        {/* Tab 1: Mobile + OTP */}
        {activeTab === 'phone_otp' && (
          <div className="mt-6 space-y-4">
            {!otpSent ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <Input
                  type="tel"
                  inputMode="numeric"
                  label={t('auth.phoneLabel')}
                  placeholder={t('auth.phonePlaceholder')}
                  helperText={t('auth.phoneHint')}
                  value={otpPhone}
                  onChange={(e) => setOtpPhone(e.target.value)}
                  leftIcon={
                    <span className="text-sm font-bold text-[#161E18]">+91</span>
                  }
                  className="pl-12"
                  required
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  isLoading={isSubmitting}
                >
                  {t('auth.sendOtpButton')}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {devOtpPreview && (
                  <AlertBanner
                    variant="warning"
                    title={t('auth.devOtpNoticeTitle')}
                  >
                    <p>{t('auth.devOtpNoticeText')}</p>
                    <p className="mt-1.5 font-mono text-base font-extrabold text-[#161E18]">
                      DEV MODE ONLY OTP: {devOtpPreview}
                    </p>
                  </AlertBanner>
                )}

                {!devOtpPreview && otpMessage && (
                  <AlertBanner variant="info">{otpMessage}</AlertBanner>
                )}

                <Input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  label={t('auth.otpLabel')}
                  placeholder={t('auth.otpPlaceholder')}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  leftIcon={
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                  }
                  required
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  isLoading={isSubmitting}
                >
                  {t('auth.verifyOtpButton')}
                </Button>

                <div className="flex items-center justify-between gap-2 text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode('');
                      setDevOtpPreview(null);
                    }}
                    className="min-h-[44px] text-[#434E46] hover:underline cursor-pointer"
                  >
                    {t('common.back')}
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={(e) => void handleRequestOtp(e)}
                    className="min-h-[44px] font-semibold text-[#0E4D24] hover:underline cursor-pointer"
                  >
                    {t('auth.resendOtpButton')}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Tab 2: Mobile + Password */}
        {activeTab === 'phone_password' && (
          <form
            onSubmit={handlePhonePasswordSubmit}
            className="mt-6 space-y-4"
          >
            <Input
              type="tel"
              inputMode="numeric"
              label={t('auth.phoneLabel')}
              placeholder={t('auth.phonePlaceholder')}
              helperText={t('auth.phoneHint')}
              value={phonePwdNumber}
              onChange={(e) => setPhonePwdNumber(e.target.value)}
              leftIcon={
                <span className="text-sm font-bold text-[#161E18]">+91</span>
              }
              className="pl-12"
              required
            />

            <div className="relative">
              <Input
                type={showPhonePassword ? 'text' : 'password'}
                label={t('auth.passwordLabel')}
                placeholder={t('auth.passwordPlaceholder')}
                value={phonePwdPassword}
                onChange={(e) => setPhonePwdPassword(e.target.value)}
                className="pr-12"
                required
              />
              <button
                type="button"
                onClick={() => setShowPhonePassword((prev) => !prev)}
                aria-label={
                  showPhonePassword ? 'Hide password' : 'Show password'
                }
                className="absolute right-2 top-[34px] min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[8px] text-[#59645C] hover:text-[#161E18] cursor-pointer"
              >
                {showPhonePassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isSubmitting}
            >
              {isSubmitting ? t('auth.signingIn') : t('auth.signInButton')}
            </Button>
          </form>
        )}

        {/* Secondary Email + Password Fallback */}
        {activeTab === 'email_password' && (
          <form
            onSubmit={handleEmailPasswordSubmit}
            className="mt-6 space-y-4"
          >
            <Input
              type="email"
              label={t('auth.emailLabel')}
              placeholder={t('auth.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
              required
            />

            <div className="relative">
              <Input
                type={showEmailPassword ? 'text' : 'password'}
                label={t('auth.passwordLabel')}
                placeholder={t('auth.passwordPlaceholder')}
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                className="pr-12"
                required
              />
              <button
                type="button"
                onClick={() => setShowEmailPassword((prev) => !prev)}
                aria-label={
                  showEmailPassword ? 'Hide password' : 'Show password'
                }
                className="absolute right-2 top-[34px] min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[8px] text-[#59645C] hover:text-[#161E18] cursor-pointer"
              >
                {showEmailPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs sm:text-sm font-semibold text-[#0E4D24] hover:underline min-h-[36px] inline-flex items-center"
              >
                {t('auth.forgotPasswordLink')}
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isSubmitting}
            >
              {isSubmitting ? t('auth.signingIn') : t('auth.signInButton')}
            </Button>
          </form>
        )}

        {/* Secondary link to toggle Email login without cluttering mobile tabs */}
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => {
              setActiveTab((prev) =>
                prev === 'email_password' ? 'phone_otp' : 'email_password'
              );
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#434E46] hover:text-[#0E4D24] hover:underline cursor-pointer min-h-[36px]"
          >
            {activeTab === 'email_password' ? (
              <>
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign in with Mobile Number instead</span>
              </>
            ) : (
              <>
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign in with Email instead</span>
              </>
            )}
          </button>
        </div>

        {/* Optional Google OAuth (strictly gated by envConfig.enableGoogleAuth) */}
        {envConfig.enableGoogleAuth && (
          <div className="mt-5">
            <div className="relative flex items-center justify-center my-4">
              <span className="w-full border-t border-[#E5E0D5]" />
              <span className="px-3 bg-white text-xs font-medium text-[#59645C] uppercase">
                {t('auth.googleDivider')}
              </span>
              <span className="w-full border-t border-[#E5E0D5]" />
            </div>

            <Button
              variant="outline"
              size="md"
              fullWidth
              disabled={isSubmitting}
              onClick={() => void handleGoogleLogin()}
            >
              {t('auth.googleSignInButton')}
            </Button>
          </div>
        )}

        {/* Create Account Prompt */}
        <div className="mt-6 pt-5 border-t border-[#EFEAE0] text-center text-sm text-[#434E46]">
          <span>{t('auth.noAccountPrompt')} </span>
          <Link
            to="/register"
            className="font-bold text-[#0E4D24] hover:underline"
          >
            {t('auth.createAccountLink')}
          </Link>
        </div>

        {/* Demo Quick Role Buttons (strictly shown ONLY in Demo Mode) */}
        {envConfig.isDemoMode && (
          <div className="mt-6 rounded-[14px] border border-[#E6C775] bg-[#FDF6D3] p-4 space-y-3">
            <div className="flex items-start gap-2">
              <ShieldCheck
                className="h-5 w-5 text-[#9A4D06] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-bold text-[#5C2D04]">
                  {t('auth.demoRolesTitle')}
                </h2>
                <p className="text-xs text-[#78350F]">
                  {t('auth.demoRolesSubtitle')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => void handleDemoRole('farmer')}
              >
                {t('auth.demoFarmerRole')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => void handleDemoRole('scheme_editor')}
              >
                {t('auth.demoEditorRole')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => void handleDemoRole('admin')}
              >
                {t('auth.demoAdminRole')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => void handleDemoRole('super_admin')}
              >
                {t('auth.demoSuperAdminRole')}
              </Button>
            </div>
          </div>
        )}
      </Card>
    </section>
  );
}

export default LoginPage;
