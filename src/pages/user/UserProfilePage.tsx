import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Save, Trash2, User } from 'lucide-react';
import { CROP_CATALOG } from '../../components/schemes';
import {
  AlertBanner,
  Button,
  Card,
  ConfirmDialog,
  Input,
  Select,
  Spinner,
} from '../../components/ui';
import {
  DEFAULT_STATE_CODE,
  INDIAN_STATES,
  getDistrictsForState,
} from '../../config/locations';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { LandholdingCategory, LanguageCode } from '../../types';

const LANDHOLDING_CATEGORIES: LandholdingCategory[] = [
  'marginal',
  'small',
  'medium',
  'large',
  'tenant',
  'sharecropper',
  'landless_laborer',
];

export function UserProfilePage() {
  const { lang, setLang, t } = useTranslation();
  const { profile, refreshSession } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(
    profile?.preferred_language ?? lang
  );
  const [stateCode, setStateCode] = useState(
    profile?.state_code || DEFAULT_STATE_CODE
  );
  const [districtCode, setDistrictCode] = useState(
    profile?.district_code ?? ''
  );
  const [landholdingCategory, setLandholdingCategory] = useState<
    LandholdingCategory | ''
  >(profile?.landholding_category ?? '');
  const [primaryCrops, setPrimaryCrops] = useState<string[]>(
    profile?.primary_crops ?? []
  );
  const [trackRecentlyViewed, setTrackRecentlyViewed] = useState(true);

  const [isLoadingPrefs, setIsLoadingPrefs] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    dataProvider
      .getUserPreferences()
      .then((prefs) => {
        if (active && prefs) {
          setTrackRecentlyViewed(prefs.track_recently_viewed);
        }
      })
      .finally(() => {
        if (active) setIsLoadingPrefs(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const districts = getDistrictsForState(stateCode);

  const handleStateChange = (nextState: string) => {
    setStateCode(nextState);
    setDistrictCode('');
  };

  const toggleCrop = (cropValue: string) => {
    setPrimaryCrops((prev) =>
      prev.includes(cropValue)
        ? prev.filter((c) => c !== cropValue)
        : [...prev, cropValue]
    );
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaveSuccess(null);

    if (!displayName.trim()) {
      setError(t('validation.requiredField'));
      return;
    }

    setIsSaving(true);
    try {
      await dataProvider.updateProfile({
        display_name: displayName.trim(),
        phone: phone.trim() || null,
        preferred_language: preferredLanguage,
        state_code: stateCode,
        district_code: districtCode || null,
        landholding_category: landholdingCategory || null,
        primary_crops: primaryCrops,
      });

      await dataProvider.updateUserPreferences({
        preferred_language: preferredLanguage,
        default_state_code: stateCode,
        default_district_code: districtCode || null,
        track_recently_viewed: trackRecentlyViewed,
        farmer_category: landholdingCategory || null,
      });

      setLang(preferredLanguage);
      await refreshSession();
      setSaveSuccess(t('user.profileSavedMessage'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.networkError'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      await dataProvider.requestAccountDeletion();
      await refreshSession();
      setDeleteDialogOpen(false);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.networkError'));
      setDeleteDialogOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoadingPrefs) {
    return (
      <div className="rs-container py-16 flex justify-center">
        <Spinner size="md" label={t('common.loading')} />
      </div>
    );
  }

  return (
    <section className="rs-container py-8 sm:py-12 max-w-3xl space-y-8">
      <div className="pb-6 border-b border-[#E5E0D5]">
        <h1 className="text-2xl sm:text-4xl font-extrabold text-[#161E18] font-display">
          {t('user.profileTitle')}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#434E46]">
          {t('user.profileSubtitle')}
        </p>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}
      {saveSuccess && <AlertBanner variant="success">{saveSuccess}</AlertBanner>}

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Basic Info */}
        <Card padding="lg" className="space-y-4">
          <h2 className="text-lg font-bold text-[#161E18] font-display flex items-center gap-2">
            <User className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
            <span>{t('user.basicInfoHeading')}</span>
          </h2>

          <Input
            label={t('auth.fullNameLabel')}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              type="tel"
              inputMode="numeric"
              label={t('auth.phoneLabel')}
              helperText={t('auth.phoneHint')}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <Select
              label={t('auth.preferredLanguageLabel')}
              value={preferredLanguage}
              onChange={(e) =>
                setPreferredLanguage(e.target.value as LanguageCode)
              }
              options={[
                { value: 'en', label: 'English' },
                { value: 'te', label: 'తెలుగు (Telugu)' },
                { value: 'hi', label: 'हिंदी (Hindi)' },
              ]}
            />
          </div>
        </Card>

        {/* Farming Preferences */}
        <Card padding="lg" className="space-y-4">
          <h2 className="text-lg font-bold text-[#161E18] font-display">
            {t('user.farmingPreferencesHeading')}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label={t('auth.stateLabel')}
              value={stateCode}
              onChange={(e) => handleStateChange(e.target.value)}
              options={INDIAN_STATES.map((st) => ({
                value: st.code,
                label: st.name[lang] || st.name.en,
              }))}
            />

            <Select
              label={t('auth.districtLabel')}
              value={districtCode}
              disabled={districts.length === 0}
              onChange={(e) => setDistrictCode(e.target.value)}
              placeholderOption={t('home.allDistricts')}
              options={districts.map((dist) => ({
                value: dist.code,
                label: dist.name[lang] || dist.name.en,
              }))}
            />
          </div>

          <Select
            label={t('auth.landholdingCategoryLabel')}
            value={landholdingCategory}
            onChange={(e) =>
              setLandholdingCategory(
                e.target.value as LandholdingCategory | ''
              )
            }
            placeholderOption={t('common.selectPlaceholder')}
            options={LANDHOLDING_CATEGORIES.map((cat) => ({
              value: cat,
              label: t(`eligibility.farmerCategories.${cat}`),
            }))}
          />

          <div>
            <p className="text-sm font-semibold text-[#161E18] mb-2">
              {t('auth.primaryCropsLabel')}
            </p>
            <div className="flex flex-wrap gap-2">
              {CROP_CATALOG.map((crop) => {
                const selected = primaryCrops.includes(crop.value);
                return (
                  <button
                    key={crop.value}
                    type="button"
                    onClick={() => toggleCrop(crop.value)}
                    aria-pressed={selected}
                    className={[
                      'min-h-[40px] px-3 py-1.5 rounded-full border text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
                      selected
                        ? 'bg-[#0E4D24] text-white border-[#0E4D24]'
                        : 'bg-white text-[#161E18] border-[#CFC8B8] hover:bg-[#F5F1E8]',
                    ].join(' ')}
                  >
                    {t(crop.labelKey)}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Privacy Preferences */}
        <Card padding="lg" className="space-y-4">
          <h2 className="text-lg font-bold text-[#161E18] font-display flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
            <span>{t('user.privacyPreferencesHeading')}</span>
          </h2>

          <label className="min-h-[44px] flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={trackRecentlyViewed}
              onChange={(e) => setTrackRecentlyViewed(e.target.checked)}
              className="h-5 w-5 mt-0.5 rounded border-[#CFC8B8] accent-[#0E4D24]"
            />
            <div>
              <span className="block text-sm sm:text-base font-semibold text-[#161E18]">
                {t('user.trackRecentlyViewedLabel')}
              </span>
              <span className="block text-xs sm:text-sm text-[#59645C]">
                {t('user.trackRecentlyViewedHint')}
              </span>
            </div>
          </label>
        </Card>

        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSaving}
            leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
          >
            {t('user.saveProfileButton')}
          </Button>
        </div>
      </form>

      {/* Danger Zone: Account Deletion */}
      <Card
        padding="lg"
        className="border-[#FECACA] bg-[#FEF2F2]"
      >
        <h2 className="text-lg font-bold text-[#7F1D1D] font-display">
          {t('user.dangerZoneHeading')}
        </h2>
        <p className="mt-2 text-sm text-[#991B1B]">
          {t('user.deleteAccountWarning')}
        </p>

        <div className="mt-4">
          <Button
            variant="danger"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
            leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
          >
            {t('user.deleteAccountButton')}
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleConfirmDeleteAccount}
        title={t('user.deleteConfirmTitle')}
        message={t('user.deleteConfirmMessage')}
        confirmLabel={t('user.deleteAccountButton')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        isConfirming={isDeleting}
      />
    </section>
  );
}

export default UserProfilePage;
