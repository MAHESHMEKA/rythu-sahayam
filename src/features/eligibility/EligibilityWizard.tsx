import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  Layers,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Sprout,
  Tractor,
} from 'lucide-react';
import { CROP_CATALOG } from '../../components/schemes';
import {
  AlertBanner,
  Button,
  Card,
  Input,
  Select,
  StepProgress,
} from '../../components/ui';
import { FARMER_NEED_CATEGORIES } from '../../config/categories';
import {
  DEFAULT_DISTRICT_CODE,
  DEFAULT_STATE_CODE,
  INDIAN_STATES,
  getDistrictsForState,
  getLocationLabel,
} from '../../config/locations';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { EligibilityProfileInput, SchemeCategory } from '../../types';

export const ELIGIBILITY_INPUT_STORAGE_KEY = 'rythu_sahayam_eligibility_input';
export const ELIGIBILITY_RESULTS_STORAGE_KEY =
  'rythu_sahayam_eligibility_results';

type FarmerCategoryValue = NonNullable<
  EligibilityProfileInput['farmer_category']
>;
type IrrigationTypeValue = NonNullable<
  EligibilityProfileInput['irrigation_type']
>;
type DisasterTypeValue = NonNullable<EligibilityProfileInput['disaster_type']>;
type SocialCategoryValue = NonNullable<
  EligibilityProfileInput['social_category']
>;
type GenderValue = NonNullable<EligibilityProfileInput['gender']>;
type AgeGroupValue = NonNullable<EligibilityProfileInput['age_group']>;
type AlliedActivityValue = NonNullable<
  EligibilityProfileInput['allied_activities']
>[number];

const FARMER_CATEGORIES: FarmerCategoryValue[] = [
  'marginal',
  'small',
  'medium',
  'large',
  'tenant',
  'sharecropper',
  'landless_laborer',
];

const LAND_PRESETS: Array<{
  key: 'upTo2_5' | '2_5To5' | '5To10' | 'above10';
  acres: string;
}> = [
  { key: 'upTo2_5', acres: '2.0' },
  { key: '2_5To5', acres: '4.0' },
  { key: '5To10', acres: '7.5' },
  { key: 'above10', acres: '12.0' },
];

const IRRIGATION_TYPES: IrrigationTypeValue[] = [
  'rainfed',
  'canal',
  'borewell',
  'drip_sprinkler',
  'none',
];

const ALLIED_ACTIVITIES: AlliedActivityValue[] = [
  'dairy_cattle',
  'goat_sheep_poultry',
  'fisheries',
  'beekeeping',
  'horticulture',
];

const OPTIONAL_CARD_KEYS = [
  'has_kcc_card',
  'has_soil_health_card',
  'is_fpo_or_shg_member',
  'has_agri_electricity',
] as const;

const DISASTER_TYPES: DisasterTypeValue[] = [
  'flood',
  'cyclone',
  'drought',
  'pest',
  'hailstorm',
  'none',
];

const SOCIAL_CATEGORIES: SocialCategoryValue[] = [
  'general',
  'obc',
  'sc',
  'st',
];

const GENDERS: GenderValue[] = ['male', 'female', 'other'];

const AGE_GROUPS: AgeGroupValue[] = ['18_35', '36_60', '60_plus'];

function loadStoredInput(
  fallbackState: string,
  fallbackDistrict: string,
  fallbackCrops: string[],
  fallbackCategory?: FarmerCategoryValue
): EligibilityProfileInput {
  try {
    const raw = window.sessionStorage.getItem(ELIGIBILITY_INPUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as EligibilityProfileInput;
      if (parsed && typeof parsed.state_code === 'string') {
        return parsed;
      }
    }
  } catch {
    // Ignore storage failures
  }

  return {
    state_code: fallbackState,
    district_code: fallbackDistrict,
    farmer_category: fallbackCategory ?? 'small',
    primary_crops: fallbackCrops,
    assistance_needed: [],
    allied_activities: [],
    irrigation_type: 'canal',
    crop_loss_affected: false,
    disaster_type: 'none',
    has_bank_account: true,
    has_land_record: true,
    has_pm_kisan_registration: false,
    has_kcc_card: false,
    has_soil_health_card: false,
    is_fpo_or_shg_member: false,
    has_agri_electricity: false,
  };
}

export interface EligibilityWizardProps {
  initialInput?: EligibilityProfileInput;
}

export function EligibilityWizard({ initialInput }: EligibilityWizardProps) {
  const { lang, t } = useTranslation();
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [stepIndex, setStepIndex] = useState(0);
  const [input, setInput] = useState<EligibilityProfileInput>(() => {
    if (initialInput) return initialInput;
    return loadStoredInput(
      profile?.state_code || DEFAULT_STATE_CODE,
      profile?.district_code ?? DEFAULT_DISTRICT_CODE,
      profile?.primary_crops ?? [],
      profile?.landholding_category ?? undefined
    );
  });

  const [acresText, setAcresText] = useState<string>(() =>
    input.landholding_acres !== undefined ? String(input.landholding_acres) : ''
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const steps = [
    { id: 'location', label: t('eligibility.steps.step1Location') },
    { id: 'farm', label: t('eligibility.steps.step2FarmProfile') },
    { id: 'crops', label: t('eligibility.steps.step3CropsIrrigation') },
    { id: 'situation', label: t('eligibility.steps.step4SituationDocs') },
  ];

  const districts = getDistrictsForState(input.state_code);

  const updateField = <K extends keyof EligibilityProfileInput>(
    key: K,
    value: EligibilityProfileInput[K]
  ) => {
    setValidationError(null);
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const toggleCrop = (cropValue: string) => {
    setInput((prev) => {
      const current = prev.primary_crops ?? [];
      const exists = current.includes(cropValue);
      return {
        ...prev,
        primary_crops: exists
          ? current.filter((c) => c !== cropValue)
          : [...current, cropValue],
      };
    });
  };

  const toggleNeed = (catKey: SchemeCategory) => {
    setInput((prev) => {
      const current = prev.assistance_needed ?? [];
      const exists = current.includes(catKey);
      return {
        ...prev,
        assistance_needed: exists
          ? current.filter((c) => c !== catKey)
          : [...current, catKey],
      };
    });
  };

  const toggleAllied = (act: AlliedActivityValue) => {
    setInput((prev) => {
      const current = prev.allied_activities ?? [];
      const exists = current.includes(act);
      return {
        ...prev,
        allied_activities: exists
          ? current.filter((a) => a !== act)
          : [...current, act],
      };
    });
  };

  const handleStateChange = (nextState: string) => {
    setValidationError(null);
    setInput((prev) => ({
      ...prev,
      state_code: nextState,
      district_code: nextState === DEFAULT_STATE_CODE ? DEFAULT_DISTRICT_CODE : '',
    }));
  };

  const validateCurrentStep = (): boolean => {
    if (!input.state_code) {
      setValidationError(t('validation.selectStateRequired'));
      return false;
    }
    if (stepIndex === 1) {
      if (!input.farmer_category) {
        setValidationError(t('validation.selectOptionRequired'));
        return false;
      }
      if (acresText.trim()) {
        const parsed = Number(acresText);
        if (Number.isNaN(parsed) || parsed < 0) {
          setValidationError(t('validation.invalidAcres'));
          return false;
        }
      }
    }
    setValidationError(null);
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    if (stepIndex === 1) {
      const trimmed = acresText.trim();
      updateField('landholding_acres', trimmed ? Number(trimmed) : undefined);
    }
    setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
  };

  const handleReset = () => {
    const fresh: EligibilityProfileInput = {
      state_code: DEFAULT_STATE_CODE,
      district_code: DEFAULT_DISTRICT_CODE,
      farmer_category: 'small',
      primary_crops: [],
      assistance_needed: [],
      allied_activities: [],
      irrigation_type: 'canal',
      crop_loss_affected: false,
      disaster_type: 'none',
      has_bank_account: true,
      has_land_record: true,
      has_pm_kisan_registration: false,
      has_kcc_card: false,
      has_soil_health_card: false,
      is_fpo_or_shg_member: false,
      has_agri_electricity: false,
    };
    setInput(fresh);
    setAcresText('');
    setStepIndex(0);
    setValidationError(null);
    try {
      window.sessionStorage.removeItem(ELIGIBILITY_INPUT_STORAGE_KEY);
      window.sessionStorage.removeItem(ELIGIBILITY_RESULTS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleSubmit = async () => {
    if (!input.state_code) {
      setStepIndex(0);
      setValidationError(t('validation.selectStateRequired'));
      return;
    }
    const trimmedAcres = acresText.trim();
    const parsedAcres = trimmedAcres ? Number(trimmedAcres) : undefined;
    if (trimmedAcres && (Number.isNaN(parsedAcres) || (parsedAcres ?? 0) < 0)) {
      setStepIndex(1);
      setValidationError(t('validation.invalidAcres'));
      return;
    }

    const finalInput: EligibilityProfileInput = {
      ...input,
      district_code: input.district_code || undefined,
      landholding_acres: parsedAcres,
      disaster_type: input.crop_loss_affected
        ? input.disaster_type || 'flood'
        : 'none',
    };

    setIsSubmitting(true);
    setValidationError(null);
    try {
      const results = await dataProvider.evaluateEligibility(finalInput);
      try {
        window.sessionStorage.setItem(
          ELIGIBILITY_INPUT_STORAGE_KEY,
          JSON.stringify(finalInput)
        );
        window.sessionStorage.setItem(
          ELIGIBILITY_RESULTS_STORAGE_KEY,
          JSON.stringify(results)
        );
      } catch {
        // Non-blocking storage fallback
      }
      navigate('/eligibility/results', {
        state: { input: finalInput, results },
      });
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : t('errors.networkError')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCardsCount = OPTIONAL_CARD_KEYS.filter((k) =>
    Boolean(input[k])
  ).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Interactive Wizard Column */}
      <div className="lg:col-span-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-[#0E4D24]">
            {t('eligibility.stepProgressLabel', {
              current: stepIndex + 1,
              total: steps.length,
            })}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
          >
            {t('eligibility.resetWizardButton')}
          </Button>
        </div>

        <StepProgress
          steps={steps}
          currentStepIndex={stepIndex}
          onStepClick={(idx) => setStepIndex(idx)}
        />

        {validationError && (
          <AlertBanner variant="error">{validationError}</AlertBanner>
        )}

        <Card padding="lg">
          {/* Step 1: Location & Support Needed */}
          {stepIndex === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#161E18] font-display flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
                  <span>{t('eligibility.steps.step1Location')}</span>
                </h2>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Select
                    label={t('eligibility.stateLabel')}
                    required
                    value={input.state_code}
                    onChange={(e) => handleStateChange(e.target.value)}
                    placeholderOption={t('eligibility.selectState')}
                    options={INDIAN_STATES.map((st) => ({
                      value: st.code,
                      label: st.name[lang] || st.name.en,
                    }))}
                  />

                  <Select
                    label={t('eligibility.districtLabel')}
                    value={input.district_code ?? ''}
                    disabled={districts.length === 0}
                    onChange={(e) => updateField('district_code', e.target.value)}
                    placeholderOption={t('eligibility.selectDistrict')}
                    options={districts.map((dist) => ({
                      value: dist.code,
                      label: dist.name[lang] || dist.name.en,
                    }))}
                  />
                </div>
              </div>

              <div className="pt-5 border-t border-[#EFEAE0]">
                <h3 className="text-base sm:text-lg font-bold text-[#161E18] font-display flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                  <span>{t('eligibility.assistanceNeededLabel')}</span>
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#59645C]">
                  {t('eligibility.assistanceNeededHint')}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {FARMER_NEED_CATEGORIES.map((cat) => {
                    const selected = (input.assistance_needed ?? []).includes(
                      cat.key
                    );
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => toggleNeed(cat.key)}
                        aria-pressed={selected}
                        className={[
                          'min-h-[44px] px-3.5 py-2 rounded-full border text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5',
                          selected
                            ? 'bg-[#0E4D24] text-white border-[#0E4D24]'
                            : 'bg-white text-[#161E18] border-[#CFC8B8] hover:bg-[#F5F1E8]',
                        ].join(' ')}
                      >
                        {selected && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{t(`categories.${cat.key}.title`)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Farmer Category & Landholding */}
          {stepIndex === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#161E18] font-display flex items-center gap-2">
                  <Tractor className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
                  <span>{t('eligibility.farmerCategoryLabel')}</span>
                </h2>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {FARMER_CATEGORIES.map((cat) => {
                    const selected = input.farmer_category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => updateField('farmer_category', cat)}
                        aria-pressed={selected}
                        className={[
                          'min-h-[54px] rounded-[12px] border p-4 text-left flex items-center justify-between gap-3 transition-all cursor-pointer',
                          selected
                            ? 'border-[#0E4D24] bg-[#EEFBF3] text-[#0E4D24] font-bold shadow-xs'
                            : 'border-[#CFC8B8] bg-white text-[#161E18] font-medium hover:bg-[#FBF9F5]',
                        ].join(' ')}
                      >
                        <span className="text-sm sm:text-base">
                          {t(`eligibility.farmerCategories.${cat}`)}
                        </span>
                        {selected && (
                          <CheckCircle2
                            className="h-5 w-5 text-[#0E4D24] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-5 border-t border-[#EFEAE0] space-y-4">
                <div>
                  <p className="text-sm font-semibold text-[#161E18] mb-2">
                    {t('eligibility.landSizePresetsLabel')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {LAND_PRESETS.map((preset) => {
                      const active = acresText === preset.acres;
                      return (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => {
                            setValidationError(null);
                            setAcresText(preset.acres);
                            updateField('landholding_acres', Number(preset.acres));
                          }}
                          className={[
                            'min-h-[40px] px-3.5 rounded-full border text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
                            active
                              ? 'bg-[#0E4D24] text-white border-[#0E4D24]'
                              : 'bg-[#FBF9F5] text-[#161E18] border-[#CFC8B8] hover:bg-[#EEFBF3]',
                          ].join(' ')}
                        >
                          {t(`eligibility.landPresets.${preset.key}`)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="max-w-sm">
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    label={t('eligibility.landholdingAcresLabel')}
                    helperText={t('eligibility.landholdingAcresHint')}
                    placeholder={t('eligibility.landholdingAcresPlaceholder')}
                    value={acresText}
                    onChange={(e) => {
                      setValidationError(null);
                      setAcresText(e.target.value);
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Crops, Allied Activities & Irrigation */}
          {stepIndex === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#161E18] font-display flex items-center gap-2">
                  <Sprout className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
                  <span>{t('eligibility.primaryCropsLabel')}</span>
                </h2>
                <p className="mt-1 text-sm text-[#59645C]">
                  {t('eligibility.primaryCropsHint')}
                </p>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  {CROP_CATALOG.map((crop) => {
                    const selected = (input.primary_crops ?? []).includes(
                      crop.value
                    );
                    return (
                      <button
                        key={crop.value}
                        type="button"
                        onClick={() => toggleCrop(crop.value)}
                        aria-pressed={selected}
                        className={[
                          'min-h-[44px] px-4 py-2 rounded-full border text-sm font-semibold transition-colors cursor-pointer',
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

              <div className="pt-5 border-t border-[#EFEAE0]">
                <h3 className="text-base sm:text-lg font-bold text-[#161E18] font-display">
                  {t('eligibility.alliedActivitiesLabel')}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#59645C]">
                  {t('eligibility.alliedActivitiesHint')}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {ALLIED_ACTIVITIES.map((act) => {
                    const selected = (input.allied_activities ?? []).includes(act);
                    return (
                      <button
                        key={act}
                        type="button"
                        onClick={() => toggleAllied(act)}
                        aria-pressed={selected}
                        className={[
                          'min-h-[44px] px-3.5 py-2 rounded-full border text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5',
                          selected
                            ? 'bg-[#0E4D24] text-white border-[#0E4D24]'
                            : 'bg-white text-[#161E18] border-[#CFC8B8] hover:bg-[#F5F1E8]',
                        ].join(' ')}
                      >
                        {selected && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{t(`eligibility.alliedOptions.${act}`)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-5 border-t border-[#EFEAE0]">
                <h3 className="text-lg font-bold text-[#161E18] font-display flex items-center gap-2">
                  <Droplets className="h-5 w-5 text-[#0E4D24]" aria-hidden="true" />
                  <span>{t('eligibility.irrigationTypeLabel')}</span>
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {IRRIGATION_TYPES.map((irr) => {
                    const selected = input.irrigation_type === irr;
                    return (
                      <button
                        key={irr}
                        type="button"
                        onClick={() => updateField('irrigation_type', irr)}
                        aria-pressed={selected}
                        className={[
                          'min-h-[52px] rounded-[12px] border p-3.5 text-left flex items-center justify-between gap-2 transition-all cursor-pointer',
                          selected
                            ? 'border-[#0E4D24] bg-[#EEFBF3] text-[#0E4D24] font-bold'
                            : 'border-[#CFC8B8] bg-white text-[#161E18] font-medium hover:bg-[#FBF9F5]',
                        ].join(' ')}
                      >
                        <span className="text-sm sm:text-base">
                          {t(`eligibility.irrigationTypes.${irr}`)}
                        </span>
                        {selected && (
                          <CheckCircle2
                            className="h-5 w-5 text-[#0E4D24] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Disaster Situation, Records Readiness, Cards & Optional Demographics */}
          {stepIndex === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#161E18] font-display flex items-center gap-2">
                  <ClipboardCheck
                    className="h-5 w-5 text-[#0E4D24]"
                    aria-hidden="true"
                  />
                  <span>{t('eligibility.cropLossAffectedLabel')}</span>
                </h2>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      updateField('crop_loss_affected', true);
                      if (!input.disaster_type || input.disaster_type === 'none') {
                        updateField('disaster_type', 'flood');
                      }
                    }}
                    aria-pressed={input.crop_loss_affected === true}
                    className={[
                      'min-h-[52px] rounded-[12px] border px-4 py-3 text-left font-semibold cursor-pointer',
                      input.crop_loss_affected === true
                        ? 'border-[#9A4D06] bg-[#FCEFB4] text-[#5C2D04]'
                        : 'border-[#CFC8B8] bg-white text-[#161E18] hover:bg-[#FBF9F5]',
                    ].join(' ')}
                  >
                    {t('eligibility.cropLossYes')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateField('crop_loss_affected', false);
                      updateField('disaster_type', 'none');
                    }}
                    aria-pressed={input.crop_loss_affected === false}
                    className={[
                      'min-h-[52px] rounded-[12px] border px-4 py-3 text-left font-semibold cursor-pointer',
                      input.crop_loss_affected === false
                        ? 'border-[#0E4D24] bg-[#EEFBF3] text-[#0E4D24]'
                        : 'border-[#CFC8B8] bg-white text-[#161E18] hover:bg-[#FBF9F5]',
                    ].join(' ')}
                  >
                    {t('eligibility.cropLossNo')}
                  </button>
                </div>

                {input.crop_loss_affected && (
                  <div className="mt-4">
                    <p className="text-sm font-semibold text-[#161E18] mb-2">
                      {t('eligibility.disasterTypeLabel')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {DISASTER_TYPES.filter((d) => d !== 'none').map((dis) => {
                        const selected = input.disaster_type === dis;
                        return (
                          <button
                            key={dis}
                            type="button"
                            onClick={() => updateField('disaster_type', dis)}
                            aria-pressed={selected}
                            className={[
                              'min-h-[44px] rounded-[10px] border px-3 py-2 text-sm font-semibold text-left cursor-pointer',
                              selected
                                ? 'border-[#9A4D06] bg-[#FDF6D3] text-[#5C2D04]'
                                : 'border-[#CFC8B8] bg-white text-[#161E18]',
                            ].join(' ')}
                          >
                            {t(`eligibility.disasterTypes.${dis}`)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Record Readiness Toggles */}
              <div className="pt-4 border-t border-[#EFEAE0] space-y-3">
                {(
                  [
                    {
                      key: 'has_bank_account',
                      label: t('eligibility.hasBankAccountLabel'),
                    },
                    {
                      key: 'has_land_record',
                      label: t('eligibility.hasLandRecordLabel'),
                    },
                    {
                      key: 'has_pm_kisan_registration',
                      label: t('eligibility.hasPmKisanLabel'),
                    },
                  ] as const
                ).map((toggle) => (
                  <div
                    key={toggle.key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] p-4"
                  >
                    <span className="text-sm sm:text-base font-medium text-[#161E18]">
                      {toggle.label}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateField(toggle.key, true)}
                        aria-pressed={input[toggle.key] === true}
                        className={[
                          'min-h-[44px] min-w-[72px] px-4 rounded-[10px] border text-sm font-semibold cursor-pointer',
                          input[toggle.key] === true
                            ? 'bg-[#0E4D24] text-white border-[#0E4D24]'
                            : 'bg-white text-[#161E18] border-[#CFC8B8]',
                        ].join(' ')}
                      >
                        {t('common.yes')}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateField(toggle.key, false)}
                        aria-pressed={input[toggle.key] === false}
                        className={[
                          'min-h-[44px] min-w-[72px] px-4 rounded-[10px] border text-sm font-semibold cursor-pointer',
                          input[toggle.key] === false
                            ? 'bg-[#161E18] text-white border-[#161E18]'
                            : 'bg-white text-[#161E18] border-[#CFC8B8]',
                        ].join(' ')}
                      >
                        {t('common.no')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Optional Farmer Cards & Connections */}
              <div className="pt-4 border-t border-[#EFEAE0]">
                <h3 className="text-base font-bold text-[#161E18]">
                  {t('eligibility.optionalCardsLabel')}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#59645C]">
                  {t('eligibility.optionalCardsHint')}
                </p>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {OPTIONAL_CARD_KEYS.map((cardKey) => {
                    const selected = Boolean(input[cardKey]);
                    return (
                      <button
                        key={cardKey}
                        type="button"
                        onClick={() => updateField(cardKey, !selected)}
                        aria-pressed={selected}
                        className={[
                          'min-h-[48px] rounded-[10px] border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-sm font-semibold transition-colors cursor-pointer',
                          selected
                            ? 'border-[#0E4D24] bg-[#EEFBF3] text-[#0E4D24]'
                            : 'border-[#CFC8B8] bg-white text-[#161E18] hover:bg-[#FBF9F5]',
                        ].join(' ')}
                      >
                        <span>
                          {t(`eligibility.optionalCardOptions.${cardKey}`)}
                        </span>
                        {selected && (
                          <CheckCircle2
                            className="h-4 w-4 text-[#0E4D24] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Demographics (No Aadhaar or bank credentials) */}
              <div className="pt-4 border-t border-[#EFEAE0] space-y-4">
                <AlertBanner variant="info">
                  {t('eligibility.optionalDemographicNote')}
                </AlertBanner>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Select
                    label={t('eligibility.socialCategoryLabel')}
                    value={input.social_category ?? ''}
                    onChange={(e) =>
                      updateField(
                        'social_category',
                        (e.target.value || undefined) as
                          | SocialCategoryValue
                          | undefined
                      )
                    }
                    placeholderOption={t('common.selectPlaceholder')}
                    options={SOCIAL_CATEGORIES.map((sc) => ({
                      value: sc,
                      label: t(`eligibility.socialCategories.${sc}`),
                    }))}
                  />

                  <Select
                    label={t('eligibility.genderLabel')}
                    value={input.gender ?? ''}
                    onChange={(e) =>
                      updateField(
                        'gender',
                        (e.target.value || undefined) as GenderValue | undefined
                      )
                    }
                    placeholderOption={t('common.selectPlaceholder')}
                    options={GENDERS.map((g) => ({
                      value: g,
                      label: t(`eligibility.genders.${g}`),
                    }))}
                  />

                  <Select
                    label={t('eligibility.ageGroupLabel')}
                    value={input.age_group ?? ''}
                    onChange={(e) =>
                      updateField(
                        'age_group',
                        (e.target.value || undefined) as
                          | AgeGroupValue
                          | undefined
                      )
                    }
                    placeholderOption={t('common.selectPlaceholder')}
                    options={AGE_GROUPS.map((ag) => ({
                      value: ag,
                      label: t(`eligibility.ageGroups.${ag}`),
                    }))}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation Buttons */}
          <div className="mt-8 pt-5 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="outline"
              onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
              disabled={stepIndex === 0 || isSubmitting}
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              {t('common.previous')}
            </Button>

            <div className="flex flex-wrap items-center gap-2.5">
              {stepIndex < steps.length - 1 ? (
                <>
                  <Button
                    variant="outline"
                    isLoading={isSubmitting}
                    onClick={() => void handleSubmit()}
                  >
                    {t('eligibility.quickCheckButton')}
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleNext}
                    rightIcon={
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    }
                  >
                    {t('common.next')}
                  </Button>
                </>
              ) : (
                <Button
                  variant="amber"
                  size="lg"
                  isLoading={isSubmitting}
                  onClick={() => void handleSubmit()}
                  leftIcon={
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  }
                >
                  {t('eligibility.evaluateButton')}
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Live Sticky Profile Summary Sidebar */}
      <aside className="lg:col-span-4 lg:sticky lg:top-24">
        <Card padding="lg" className="space-y-4">
          <div className="pb-3 border-b border-[#EFEAE0]">
            <h2 className="text-lg font-bold text-[#161E18] font-display">
              {t('eligibility.summaryCard.title')}
            </h2>
            <p className="mt-1 text-xs text-[#59645C] leading-relaxed">
              {t('eligibility.summaryCard.subtitle')}
            </p>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <dt className="text-xs font-semibold text-[#59645C]">
                  {t('eligibility.summaryCard.locationLabel')}
                </dt>
                <dd className="font-semibold text-[#161E18]">
                  {getLocationLabel(
                    input.state_code,
                    input.district_code || null,
                    lang
                  )}
                </dd>
              </div>
              <button
                type="button"
                onClick={() => setStepIndex(0)}
                className="text-xs font-semibold text-[#0E4D24] hover:underline shrink-0 cursor-pointer"
              >
                {t('eligibility.summaryCard.editStep')}
              </button>
            </div>

            <div className="flex items-start justify-between gap-2 pt-2 border-t border-[#F4EFE4]">
              <div className="min-w-0">
                <dt className="text-xs font-semibold text-[#59645C]">
                  {t('eligibility.summaryCard.categoryLabel')} &{' '}
                  {t('eligibility.summaryCard.landLabel')}
                </dt>
                <dd className="font-semibold text-[#161E18]">
                  {input.farmer_category
                    ? t(`eligibility.farmerCategories.${input.farmer_category}`)
                    : t('eligibility.summaryCard.notSelected')}
                  {acresText.trim() ? ` (${acresText} ac)` : ''}
                </dd>
              </div>
              <button
                type="button"
                onClick={() => setStepIndex(1)}
                className="text-xs font-semibold text-[#0E4D24] hover:underline shrink-0 cursor-pointer"
              >
                {t('eligibility.summaryCard.editStep')}
              </button>
            </div>

            <div className="flex items-start justify-between gap-2 pt-2 border-t border-[#F4EFE4]">
              <div className="min-w-0">
                <dt className="text-xs font-semibold text-[#59645C]">
                  {t('eligibility.summaryCard.needsLabel')}
                </dt>
                <dd className="font-medium text-[#161E18]">
                  {input.assistance_needed && input.assistance_needed.length > 0
                    ? input.assistance_needed
                        .map((k) => t(`categories.${k}.title`))
                        .join(', ')
                    : t('eligibility.summaryCard.notSelected')}
                </dd>
              </div>
              <button
                type="button"
                onClick={() => setStepIndex(0)}
                className="text-xs font-semibold text-[#0E4D24] hover:underline shrink-0 cursor-pointer"
              >
                {t('eligibility.summaryCard.editStep')}
              </button>
            </div>

            <div className="flex items-start justify-between gap-2 pt-2 border-t border-[#F4EFE4]">
              <div className="min-w-0">
                <dt className="text-xs font-semibold text-[#59645C]">
                  {t('eligibility.summaryCard.cropsLabel')} &{' '}
                  {t('eligibility.summaryCard.alliedLabel')}
                </dt>
                <dd className="font-medium text-[#161E18]">
                  {(input.primary_crops && input.primary_crops.length > 0) ||
                  (input.allied_activities &&
                    input.allied_activities.length > 0)
                    ? [
                        ...(input.primary_crops ?? []),
                        ...(input.allied_activities ?? []).map((a) =>
                          t(`eligibility.alliedOptions.${a}`)
                        ),
                      ].join(', ')
                    : t('eligibility.summaryCard.notSelected')}
                </dd>
              </div>
              <button
                type="button"
                onClick={() => setStepIndex(2)}
                className="text-xs font-semibold text-[#0E4D24] hover:underline shrink-0 cursor-pointer"
              >
                {t('eligibility.summaryCard.editStep')}
              </button>
            </div>

            <div className="flex items-start justify-between gap-2 pt-2 border-t border-[#F4EFE4]">
              <div className="min-w-0">
                <dt className="text-xs font-semibold text-[#59645C]">
                  {t('eligibility.summaryCard.cardsLabel')}
                </dt>
                <dd className="font-medium text-[#161E18]">
                  {selectedCardsCount > 0
                    ? OPTIONAL_CARD_KEYS.filter((k) => Boolean(input[k]))
                        .map((k) => t(`eligibility.optionalCardOptions.${k}`))
                        .join(', ')
                    : t('eligibility.summaryCard.notSelected')}
                </dd>
              </div>
              <button
                type="button"
                onClick={() => setStepIndex(3)}
                className="text-xs font-semibold text-[#0E4D24] hover:underline shrink-0 cursor-pointer"
              >
                {t('eligibility.summaryCard.editStep')}
              </button>
            </div>
          </dl>

          <div className="pt-3 border-t border-[#EFEAE0] space-y-2.5">
            <p className="text-xs text-[#59645C]">
              {t('eligibility.summaryCard.quickSubmitHint')}
            </p>
            <Button
              variant="amber"
              fullWidth
              isLoading={isSubmitting}
              onClick={() => void handleSubmit()}
              leftIcon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            >
              {t('eligibility.evaluateButton')}
            </Button>
          </div>
        </Card>
      </aside>
    </div>
  );
}
