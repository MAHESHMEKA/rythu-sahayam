import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Mail, Phone, ShieldCheck, UserPlus } from 'lucide-react';
import { AlertBanner, Button, Card, Input } from '../../components/ui';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';

type RegisterStep = 'form' | 'otp' | 'email_sent';

export function RegisterPage() {
  const { lang, t } = useTranslation();
  const { signUpWithVerification, verifyPhoneOtp, requestPhoneOtp } = useAuth();
  const navigate = useNavigate();

  const [useEmailMode, setUseEmailMode] = useState(false);
  const [step, setStep] = useState<RegisterStep>('form');

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otpCode, setOtpCode] = useState('');
  const [registeredPhone, setRegisteredPhone] = useState('');
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmitForm = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!displayName.trim()) {
      setError(t('validation.requiredField'));
      return;
    }

    if (useEmailMode) {
      if (!email.trim() || !email.includes('@')) {
        setError(t('validation.invalidEmail'));
        return;
      }
    } else if (!phone.trim()) {
      setError(t('validation.invalidPhone'));
      return;
    }

    if (password.length < 8) {
      setError(t('validation.passwordTooShort'));
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signUpWithVerification({
        display_name: displayName.trim(),
        phone: useEmailMode ? undefined : phone.trim(),
        email: useEmailMode ? email.trim() : undefined,
        password,
        preferred_language: lang,
      });

      if (result.status === 'authenticated' && result.session) {
        navigate('/dashboard', { replace: true });
        return;
      }

      if (result.status === 'otp_required') {
        setRegisteredPhone(result.phone ?? phone.trim());
        setDevOtpPreview(result.devOtpPreview ?? null);
        setInfoMessage(result.message ?? null);
        setStep('otp');
        return;
      }

      setInfoMessage(result.message ?? null);
      setStep('email_sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.networkError'));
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
      await verifyPhoneOtp(registeredPhone || phone.trim(), otpCode.trim());
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('validation.invalidOtp'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await requestPhoneOtp(registeredPhone || phone.trim());
      setDevOtpPreview(res.devOtpPreview ?? null);
      setInfoMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.networkError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rs-container py-8 sm:py-12 max-w-lg">
      <Card padding="lg">
        <div className="flex items-center gap-3">
          <span className="h-11 w-11 rounded-[10px] bg-[#EEFBF3] text-[#0E4D24] flex items-center justify-center shrink-0">
            <UserPlus className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#161E18] font-display">
              {t('auth.registerTitle')}
            </h1>
            <p className="mt-1 text-sm text-[#434E46]">
              {t('auth.registerSubtitle')}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <AlertBanner variant="success" title={t('about.noSensitiveDataTitle')}>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('auth.privacyRegistrationNotice')}</span>
            </span>
          </AlertBanner>
        </div>

        {error && (
          <div className="mt-4">
            <AlertBanner variant="error">{error}</AlertBanner>
          </div>
        )}

        {step === 'form' && (
          <form onSubmit={handleSubmitForm} className="mt-6 space-y-4">
            <Input
              label={t('auth.fullNameLabel')}
              placeholder={t('auth.fullNamePlaceholder')}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />

            {!useEmailMode ? (
              <Input
                type="tel"
                inputMode="numeric"
                label={t('auth.phoneLabel')}
                placeholder={t('auth.phonePlaceholder')}
                helperText={t('auth.phoneHint')}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                leftIcon={
                  <span className="text-sm font-bold text-[#161E18]">+91</span>
                }
                className="pl-12"
                required
              />
            ) : (
              <Input
                type="email"
                label={t('auth.emailLabel')}
                placeholder={t('auth.emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
                required
              />
            )}

            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                label={t('auth.passwordLabel')}
                placeholder={t('auth.passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-12"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-[34px] min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[8px] text-[#59645C] hover:text-[#161E18] cursor-pointer"
              >
                {showPassword ? (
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
              {isSubmitting
                ? t('auth.registering')
                : useEmailMode
                  ? t('auth.registerButton')
                  : t('auth.sendOtpButton')}
            </Button>

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => {
                  setUseEmailMode((prev) => !prev);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#434E46] hover:text-[#0E4D24] hover:underline cursor-pointer min-h-[36px]"
              >
                {useEmailMode ? (
                  <>
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Register with Mobile Number instead</span>
                  </>
                ) : (
                  <>
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Prefer Email? Register with Email</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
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

            {!devOtpPreview && infoMessage && (
              <AlertBanner variant="info">{infoMessage}</AlertBanner>
            )}

            <Input
              type="text"
              inputMode="numeric"
              maxLength={6}
              label={t('auth.otpLabel')}
              placeholder={t('auth.otpPlaceholder')}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              leftIcon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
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
                  setStep('form');
                  setOtpCode('');
                  setError(null);
                }}
                className="min-h-[44px] text-[#434E46] hover:underline cursor-pointer"
              >
                {t('common.back')}
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleResendOtp()}
                className="min-h-[44px] font-semibold text-[#0E4D24] hover:underline cursor-pointer"
              >
                {t('auth.resendOtpButton')}
              </button>
            </div>
          </form>
        )}

        {step === 'email_sent' && (
          <div className="mt-6 space-y-4">
            <AlertBanner variant="success">
              {infoMessage ||
                'Account created! Please verify your email and then sign in.'}
            </AlertBanner>
            <Link
              to="/login"
              className="w-full min-h-[48px] rounded-[10px] bg-[#0E4D24] hover:bg-[#092E16] text-white text-base font-semibold inline-flex items-center justify-center transition-colors"
            >
              {t('auth.signInLink')}
            </Link>
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-[#EFEAE0] text-center text-sm text-[#434E46]">
          <span>{t('auth.haveAccountPrompt')} </span>
          <Link to="/login" className="font-bold text-[#0E4D24] hover:underline">
            {t('auth.signInLink')}
          </Link>
        </div>
      </Card>
    </section>
  );
}

export default RegisterPage;
