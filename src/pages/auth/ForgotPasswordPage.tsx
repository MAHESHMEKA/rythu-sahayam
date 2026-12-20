import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import { AlertBanner, Button, Card, Input } from '../../components/ui';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';

export function ForgotPasswordPage() {
  const { t } = useTranslation();

  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!email.trim() || !email.includes('@')) {
      setError(t('validation.invalidEmail'));
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await dataProvider.requestPasswordReset(email.trim());
      setSuccessMessage(res.message || t('auth.resetSuccessMessage'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.networkError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rs-container py-10 sm:py-16 max-w-md">
      <Card padding="lg">
        <h1 className="text-2xl font-extrabold text-[#161E18] font-display">
          {t('auth.forgotPasswordTitle')}
        </h1>
        <p className="mt-2 text-sm text-[#434E46]">
          {t('auth.forgotPasswordSubtitle')}
        </p>

        {error && (
          <div className="mt-4">
            <AlertBanner variant="error">{error}</AlertBanner>
          </div>
        )}

        {successMessage && (
          <div className="mt-4">
            <AlertBanner variant="success">{successMessage}</AlertBanner>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            type="email"
            label={t('auth.emailLabel')}
            placeholder={t('auth.emailPlaceholder')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
          >
            {t('auth.sendResetLinkButton')}
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#EFEAE0]">
          <Link
            to="/login"
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-[#0E4D24] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('auth.backToSignIn')}</span>
          </Link>
        </div>
      </Card>
    </section>
  );
}

export default ForgotPasswordPage;
