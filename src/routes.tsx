import { lazy, Suspense, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MainLayout } from './components/layout';
import { AlertBanner, Card, ErrorBoundary, Spinner } from './components/ui';
import { SHOW_AUTH_AND_ADMIN_PORTALS } from './config/env';
import { useAuth } from './context';
import { useTranslation } from './localization';

// Public & Farmer Experience Pages
const HomePage = lazy(() => import('./pages/home/HomePage'));
const ExploreSchemesPage = lazy(
  () => import('./pages/schemes/ExploreSchemesPage')
);
const SchemeDetailPage = lazy(
  () => import('./pages/schemes/SchemeDetailPage')
);
const EligibilityCheckerPage = lazy(
  () => import('./pages/eligibility/EligibilityCheckerPage')
);
const EligibilityResultsPage = lazy(
  () => import('./pages/eligibility/EligibilityResultsPage')
);
const DisasterAssistancePage = lazy(
  () => import('./pages/disaster/DisasterAssistancePage')
);
const HowToApplyPage = lazy(
  () => import('./pages/how-to-apply/HowToApplyPage')
);
const AboutPage = lazy(() => import('./pages/about/AboutPage'));

// Authentication & Farmer Account Pages
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(
  () => import('./pages/auth/ForgotPasswordPage')
);
const UserDashboardPage = lazy(
  () => import('./pages/user/UserDashboardPage')
);
const SavedSchemesPage = lazy(() => import('./pages/user/SavedSchemesPage'));
const UserProfilePage = lazy(() => import('./pages/user/UserProfilePage'));

// Administrative Portal Pages
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminRoutes = lazy(() => import('./pages/admin/AdminRoutes'));

function RouteLoader() {
  const { t } = useTranslation();
  return (
    <div className="rs-container py-20 flex justify-center">
      <Spinner size="lg" label={t('common.loading')} />
    </div>
  );
}

function RequireAuthenticated({
  children,
  loginPath = '/login',
}: {
  children: ReactNode;
  loginPath?: string;
}) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <RouteLoader />;
  if (!isAuthenticated) {
    return (
      <Navigate to={loginPath} state={{ from: location.pathname }} replace />
    );
  }
  return <>{children}</>;
}

function RequireAdminStaff({ children }: { children: ReactNode }) {
  const { isAuthenticated, isAdminStaff, isLoading } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBF9F5]">
        <Spinner size="lg" label={t('common.loading')} />
      </div>
    );
  }
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/admin/login"
        state={{ from: location.pathname }}
        replace
      />
    );
  }
  if (!isAdminStaff) {
    return (
      <MainLayout>
        <section className="rs-container py-12">
          <AlertBanner
            variant="error"
            title={t('errors.adminAccessRequiredTitle')}
            action={
              <Link
                to="/"
                className="min-h-[44px] px-4 rounded-[10px] bg-[#0E4D24] text-sm font-semibold text-white inline-flex items-center hover:bg-[#092E16]"
              >
                {t('errors.goHome')}
              </Link>
            }
          >
            {t('errors.adminAccessRequiredMessage')}
          </AlertBanner>
        </section>
      </MainLayout>
    );
  }
  return <>{children}</>;
}

function NotFoundRoute() {
  const { t } = useTranslation();
  return (
    <section className="rs-container py-14 sm:py-20">
      <Card padding="lg" className="max-w-xl mx-auto text-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#161E18] font-display">
          {t('errors.notFoundTitle')}
        </h1>
        <p className="mt-3 text-base text-[#434E46]">
          {t('errors.notFoundMessage')}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="min-h-[44px] px-5 rounded-[10px] bg-[#0E4D24] text-sm font-semibold text-white inline-flex items-center hover:bg-[#092E16]"
          >
            {t('errors.goHome')}
          </Link>
          <Link
            to="/schemes"
            className="min-h-[44px] px-5 rounded-[10px] border border-[#CFC8B8] bg-white text-sm font-semibold text-[#161E18] inline-flex items-center hover:bg-[#F5F1E8]"
          >
            {t('nav.exploreSchemes')}
          </Link>
        </div>
      </Card>
    </section>
  );
}

function PublicLayoutRoutes() {
  return (
    <MainLayout>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          {/* Public Farmer Experience */}
          <Route path="/" element={<HomePage />} />
          <Route path="/schemes" element={<ExploreSchemesPage />} />
          <Route path="/schemes/:slug" element={<SchemeDetailPage />} />
          <Route path="/eligibility" element={<EligibilityCheckerPage />} />
          <Route
            path="/eligibility/results"
            element={<EligibilityResultsPage />}
          />
          <Route path="/disaster" element={<DisasterAssistancePage />} />
          <Route path="/how-to-apply" element={<HowToApplyPage />} />
          <Route path="/about" element={<AboutPage />} />

          {/* Farmer Authentication & Account */}
          <Route
            path="/login"
            element={
              SHOW_AUTH_AND_ADMIN_PORTALS ? (
                <LoginPage />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/register"
            element={
              SHOW_AUTH_AND_ADMIN_PORTALS ? (
                <RegisterPage />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/forgot-password"
            element={
              SHOW_AUTH_AND_ADMIN_PORTALS ? (
                <ForgotPasswordPage />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/dashboard"
            element={
              SHOW_AUTH_AND_ADMIN_PORTALS ? (
                <RequireAuthenticated>
                  <UserDashboardPage />
                </RequireAuthenticated>
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/saved"
            element={
              SHOW_AUTH_AND_ADMIN_PORTALS ? (
                <RequireAuthenticated>
                  <SavedSchemesPage />
                </RequireAuthenticated>
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/profile"
            element={
              SHOW_AUTH_AND_ADMIN_PORTALS ? (
                <RequireAuthenticated>
                  <UserProfilePage />
                </RequireAuthenticated>
              ) : (
                <Navigate to="/" replace />
              )
            }
          />

          {/* Staff Admin Sign-In */}
          <Route
            path="/admin/login"
            element={
              SHOW_AUTH_AND_ADMIN_PORTALS ? (
                <AdminLoginPage />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />

          {/* 404 Fallback */}
          <Route path="*" element={<NotFoundRoute />} />
        </Routes>
      </Suspense>
    </MainLayout>
  );
}

export function AppRoutes() {
  const { t } = useTranslation();

  return (
    <ErrorBoundary
      fallbackTitle={t('errors.boundaryTitle')}
      fallbackMessage={t('errors.boundaryMessage')}
    >
      <Routes>
        <Route
          path="/admin/*"
          element={
            SHOW_AUTH_AND_ADMIN_PORTALS ? (
              <RequireAdminStaff>
                <Suspense fallback={<RouteLoader />}>
                  <AdminRoutes />
                </Suspense>
              </RequireAdminStaff>
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route path="/*" element={<PublicLayoutRoutes />} />
      </Routes>
    </ErrorBoundary>
  );
}
