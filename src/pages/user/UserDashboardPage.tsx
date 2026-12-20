import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Clock,
  Compass,
  MapPin,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { SchemeCard } from '../../components/schemes';
import { Card, ErrorState, Spinner } from '../../components/ui';
import { DEFAULT_STATE_CODE, getLocationLabel } from '../../config/locations';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { Scheme } from '../../types';

export function UserDashboardPage() {
  const { lang, t } = useTranslation();
  const { profile } = useAuth();

  const [savedCount, setSavedCount] = useState(0);
  const [districtSchemes, setDistrictSchemes] = useState<Scheme[]>([]);
  const [recentSchemes, setRecentSchemes] = useState<Scheme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(async () => {
        if (!active) return;
        const stateCode = profile?.state_code || DEFAULT_STATE_CODE;
        const districtCode = profile?.district_code || undefined;

        const [saved, districtRes, prefs] = await Promise.all([
          dataProvider.getSavedSchemes(),
          dataProvider.listSchemes({
            stateCode,
            districtCode,
            page: 1,
            pageSize: 3,
          }),
          dataProvider.getUserPreferences(),
        ]);

        if (!active) return;
        setSavedCount(saved.length);
        setDistrictSchemes(districtRes.items);

        const recentIds = (prefs?.recently_viewed_scheme_ids ?? []).slice(0, 3);
        if (recentIds.length > 0) {
          const fetched = await Promise.all(
            recentIds.map((id) => dataProvider.getSchemeById(id))
          );
          if (!active) return;
          setRecentSchemes(
            fetched.filter(
              (s): s is Scheme =>
                s !== null && s.publication_status === 'published'
            )
          );
        } else {
          setRecentSchemes([]);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : t('errors.networkError')
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [profile, reloadNonce, t]);

  const regionLabel = getLocationLabel(
    profile?.state_code || DEFAULT_STATE_CODE,
    profile?.district_code,
    lang
  );

  return (
    <section className="rs-container py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E5E0D5]">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E4D24]">
            {t('user.dashboardTitle')}
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-extrabold text-[#161E18] font-display">
            {t('user.dashboardWelcome', {
              name: profile?.display_name ?? '',
            })}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#434E46]">
            {t('user.dashboardSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/profile"
            className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#CFC8B8] bg-white hover:bg-[#F5F1E8] text-sm font-semibold text-[#161E18] inline-flex items-center gap-2"
          >
            <UserCog className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
            <span>{t('user.editProfileCta')}</span>
          </Link>
          <Link
            to="/eligibility"
            className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#E6A817] hover:bg-[#D4980E] text-sm font-bold text-[#161E18] inline-flex items-center gap-2"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{t('user.checkEligibilityCta')}</span>
          </Link>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/saved" className="block">
          <Card padding="md" interactive className="h-full">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#59645C]">
                {t('user.quickStatsSaved')}
              </span>
              <Bookmark className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-[#161E18]">
              {savedCount}
            </p>
          </Card>
        </Link>

        <Link to="/profile" className="block">
          <Card padding="md" interactive className="h-full">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#59645C]">
                {t('user.quickStatsDistrict')}
              </span>
              <MapPin className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-lg font-bold text-[#161E18] leading-snug">
              {regionLabel}
            </p>
            {profile?.primary_crops && profile.primary_crops.length > 0 && (
              <p className="mt-1 text-xs text-[#59645C]">
                {profile.primary_crops.join(', ')}
              </p>
            )}
          </Card>
        </Link>

        <Card padding="md" className="h-full">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#59645C]">
              {t('user.quickStatsRecent')}
            </span>
            <Clock className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#161E18]">
            {recentSchemes.length}
          </p>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card padding="md" variant="subtle">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#161E18]">
            {t('user.quickActionsHeading')}
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/schemes"
              className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#0E4D24] hover:bg-[#092E16] text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>{t('user.exploreMoreCta')}</span>
            </Link>
            <Link
              to="/saved"
              className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#CFC8B8] bg-white hover:bg-[#F5F1E8] text-sm font-semibold text-[#161E18] inline-flex items-center gap-2"
            >
              <Bookmark className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
              <span>{t('nav.savedSchemes')}</span>
            </Link>
          </div>
        </div>
      </Card>

      {isLoading ? (
        <div className="py-12 flex justify-center">
          <Spinner size="md" label={t('common.loading')} />
        </div>
      ) : error ? (
        <ErrorState
          title={t('common.errorTitle')}
          message={error}
          onRetry={handleRetry}
          retryLabel={t('common.retry')}
        />
      ) : (
        <>
          {/* Schemes Active in Your District */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl sm:text-2xl font-bold text-[#161E18] font-display">
                {t('user.districtSchemesHeading')}
              </h2>
              <Link
                to={`/schemes?state=${profile?.state_code || DEFAULT_STATE_CODE}${
                  profile?.district_code
                    ? `&district=${profile.district_code}`
                    : ''
                }`}
                className="text-sm font-semibold text-[#0E4D24] hover:underline inline-flex items-center gap-1"
              >
                <span>{t('common.viewAll')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {districtSchemes.map((scheme) => (
                <SchemeCard
                  key={scheme.id}
                  scheme={scheme}
                  variant="featured"
                />
              ))}
            </div>
          </div>

          {/* Recently Viewed */}
          <div className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-[#161E18] font-display">
              {t('user.recentlyViewedHeading')}
            </h2>

            {recentSchemes.length === 0 ? (
              <Card padding="md">
                <p className="text-sm text-[#59645C]">
                  {t('user.noRecentlyViewed')}
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {recentSchemes.map((scheme) => (
                  <SchemeCard
                    key={scheme.id}
                    scheme={scheme}
                    variant="compact"
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export default UserDashboardPage;
