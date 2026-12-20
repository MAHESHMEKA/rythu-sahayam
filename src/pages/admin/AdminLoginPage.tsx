import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Lock,
  LogIn,
  Mail,
  Shield,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { isAdminStaffRole } from '../../components/admin';
import { AlertBanner, Button, Card, Input } from '../../components/ui';
import { envConfig } from '../../config/env';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import type { UserRole } from '../../types';

const STAFF_ROLES: UserRole[] = ['scheme_editor', 'admin', 'super_admin'];

export function AdminLoginPage() {
  const { t } = useTranslation();
  const {
    session,
    isAuthenticated,
    isAdminStaff,
    signIn,
    signInDemoRole,
    signOut,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<UserRole | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const locationState = location.state as { from?: string } | null;
  const targetPath =
    locationState?.from &&
    locationState.from.startsWith('/admin') &&
    locationState.from !== '/admin/login'
      ? locationState.from
      : '/admin';

  const handleStaffSignIn = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage(t('validation.invalidEmail'));
      return;
    }
    if (!password) {
      setErrorMessage(t('validation.requiredField'));
      return;
    }

    setSubmitting(true);
    try {
      const nextSession = await signIn({ email: trimmedEmail, password });
      if (!isAdminStaffRole(nextSession.role)) {
        await signOut();
        setErrorMessage(
          `${t('errors.adminAccessRequiredTitle')}: ${t('errors.adminAccessRequiredMessage')}`
        );
        return;
      }
      navigate(targetPath, { replace: true });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t('errors.unauthorized')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoStaffSignIn = async (staffRole: UserRole) => {
    if (!envConfig.isDemoMode) return;
    setErrorMessage(null);
    setDemoLoadingRole(staffRole);
    try {
      const nextSession = await signInDemoRole(staffRole);
      if (!isAdminStaffRole(nextSession.role)) {
        await signOut();
        setErrorMessage(t('errors.adminAccessRequiredMessage'));
        return;
      }
      navigate(targetPath, { replace: true });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t('errors.unauthorized')
      );
    } finally {
      setDemoLoadingRole(null);
    }
  };

  return (
    <section className="rs-container py-10 sm:py-14">
      <div className="max-w-lg mx-auto flex flex-col gap-6">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E4D24] hover:underline min-h-[44px] no-underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('admin.sidebar.backToPublic')}</span>
          </Link>
        </div>

        <Card padding="lg" className="border-[#CFC8B8]">
          <div className="flex items-start gap-3 mb-5">
            <span className="h-11 w-11 rounded-[12px] bg-[#0E4D24] text-white flex items-center justify-center shrink-0">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#161E18] font-display">
                {t('auth.adminLoginTitle')}
              </h1>
              <p className="mt-1 text-sm text-[#434E46]">
                {t('auth.adminLoginSubtitle')}
              </p>
            </div>
          </div>

          <AlertBanner variant="warning" className="mb-5">
            {t('auth.adminLoginWarning')}
          </AlertBanner>

          {isAuthenticated && isAdminStaff && session && (
            <AlertBanner
              variant="success"
              title={`${session.profile.display_name} (${t(`admin.users.roles.${session.role}`)})`}
              className="mb-5"
              action={
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => navigate(targetPath)}
                  >
                    {t('nav.adminPortal')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void signOut()}
                  >
                    {t('nav.signOut')}
                  </Button>
                </div>
              }
            >
              You are already signed in with staff permissions.
            </AlertBanner>
          )}

          {isAuthenticated && !isAdminStaff && session && (
            <AlertBanner
              variant="error"
              title={t('errors.adminAccessRequiredTitle')}
              className="mb-5"
              action={
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void signOut()}
                  >
                    {t('nav.signOut')}
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => navigate('/dashboard')}
                  >
                    {t('nav.dashboard')}
                  </Button>
                </div>
              }
            >
              Signed in as {session.profile.display_name} ({session.role}).{' '}
              {t('errors.adminAccessRequiredMessage')}
            </AlertBanner>
          )}

          {errorMessage && (
            <AlertBanner
              variant="error"
              title={t('errors.adminAccessRequiredTitle')}
              onDismiss={() => setErrorMessage(null)}
              className="mb-5"
            >
              {errorMessage}
            </AlertBanner>
          )}

          <form onSubmit={(e) => void handleStaffSignIn(e)} className="flex flex-col gap-4">
            <Input
              type="email"
              label={t('auth.emailLabel')}
              placeholder="staff@rythusahayam.gov.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
              autoComplete="email"
              required
            />

            <Input
              type="password"
              label={t('auth.passwordLabel')}
              placeholder={t('auth.passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" aria-hidden="true" />}
              autoComplete="current-password"
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              isLoading={submitting}
              leftIcon={<LogIn className="h-4 w-4" aria-hidden="true" />}
            >
              {submitting ? t('auth.signingIn') : t('auth.signInButton')}
            </Button>
          </form>

          {envConfig.isDemoMode && (
            <div className="mt-6 pt-5 border-t border-[#EFEAE0]">
              <div className="flex items-center gap-2 mb-1.5">
                <UserCheck className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#161E18]">
                  {t('auth.demoRolesTitle')}
                </h2>
              </div>
              <p className="text-xs text-[#434E46] mb-3">
                {t('auth.demoRolesSubtitle')}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {STAFF_ROLES.map((staffRole) => {
                  const labelKey =
                    staffRole === 'scheme_editor'
                      ? 'auth.demoEditorRole'
                      : staffRole === 'admin'
                        ? 'auth.demoAdminRole'
                        : 'auth.demoSuperAdminRole';
                  return (
                    <Button
                      key={staffRole}
                      variant="outline"
                      size="sm"
                      fullWidth
                      isLoading={demoLoadingRole === staffRole}
                      disabled={demoLoadingRole !== null && demoLoadingRole !== staffRole}
                      onClick={() => void handleDemoStaffSignIn(staffRole)}
                    >
                      {t(labelKey)}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#59645C]">
            <span className="inline-flex items-center gap-1">
              <ShieldAlert className="h-3.5 w-3.5 text-[#9A4D06]" aria-hidden="true" />
              Farmer accounts cannot access Admin Portal.
            </span>
            <Link
              to="/login"
              className="font-semibold text-[#0E4D24] hover:underline no-underline"
            >
              {t('auth.signInTitle')}
            </Link>
          </div>
        </Card>
      </div>
    </section>
  );
}

export default AdminLoginPage;
