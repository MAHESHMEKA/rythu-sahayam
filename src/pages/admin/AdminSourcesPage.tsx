import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Globe,
  Pencil,
  Play,
  Plus,
  Power,
  RefreshCw,
} from 'lucide-react';
import {
  AdminLayout,
  getJobStatusTone,
} from '../../components/admin';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  Spinner,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { GovernmentSource, SystemJobLog } from '../../types';

interface SourceFormState {
  id?: string;
  name: string;
  domain: string;
  base_url: string;
  source_type: GovernmentSource['source_type'];
  connector_key: string;
  categories: string;
  reliability_tier: '1' | '2' | '3';
  fetch_frequency_hours: string;
  is_enabled: boolean;
}

const EMPTY_FORM: SourceFormState = {
  name: '',
  domain: '',
  base_url: '',
  source_type: 'html_portal',
  connector_key: '',
  categories: 'financial_assistance',
  reliability_tier: '1',
  fetch_frequency_hours: '24',
  is_enabled: true,
};

function toFormState(source: GovernmentSource): SourceFormState {
  return {
    id: source.id,
    name: source.name,
    domain: source.domain,
    base_url: source.base_url,
    source_type: source.source_type,
    connector_key: source.connector_key,
    categories: source.categories.join(', '),
    reliability_tier: String(source.reliability_tier) as '1' | '2' | '3',
    fetch_frequency_hours: String(source.fetch_frequency_hours),
    is_enabled: source.is_enabled,
  };
}

export function AdminSourcesPage() {
  const { t, formatDate } = useTranslation();
  const { role } = useAuth();
  const canEditSources = role === 'admin' || role === 'super_admin';

  const [sources, setSources] = useState<GovernmentSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [lastJobResult, setLastJobResult] = useState<SystemJobLog | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState<SourceFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState(false);

  const loadSources = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await dataProvider.getGovernmentSources();
      setSources(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('errors.networkError')
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    let active = true;
    dataProvider
      .getGovernmentSources()
      .then((list) => {
        if (!active) return;
        setSources(list);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : t('errors.networkError')
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  const handleToggleEnabled = async (source: GovernmentSource) => {
    if (!canEditSources) return;
    setTogglingId(source.id);
    setFeedback(null);
    try {
      const updated = await dataProvider.toggleSourceEnabled(
        source.id,
        !source.is_enabled
      );
      setSources((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setFeedback({
        type: 'success',
        message: `${updated.name}: ${updated.is_enabled ? 'Enabled' : 'Disabled'}`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t('errors.unauthorized'),
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleTriggerSync = async (sourceId?: string) => {
    if (sourceId) {
      setSyncingId(sourceId);
    } else {
      setSyncingAll(true);
    }
    setFeedback(null);
    try {
      const job = await dataProvider.triggerManualSync(sourceId);
      setLastJobResult(job);
      setFeedback({
        type: 'success',
        message: `${t('admin.sources.syncSuccess')} (${t('admin.logs.recordsChecked')}: ${job.records_checked}, ${t('admin.logs.updatesDetected')}: ${job.updates_detected})`,
      });
      await loadSources();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t('errors.networkError'),
      });
    } finally {
      setSyncingAll(false);
      setSyncingId(null);
    }
  };

  const openCreateModal = () => {
    setFormState(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (source: GovernmentSource) => {
    setFormState(toFormState(source));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveSource = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (
      !formState.name.trim() ||
      !formState.domain.trim() ||
      !formState.base_url.trim() ||
      !formState.connector_key.trim()
    ) {
      setFormError(t('validation.requiredField'));
      return;
    }

    try {
      const parsed = new URL(formState.base_url.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setFormError(t('validation.invalidUrl'));
        return;
      }
    } catch {
      setFormError(t('validation.invalidUrl'));
      return;
    }

    const freq = Number.parseInt(formState.fetch_frequency_hours, 10);
    if (!Number.isFinite(freq) || freq < 1) {
      setFormError('Fetch interval must be at least 1 hour.');
      return;
    }

    setSavingForm(true);
    try {
      await dataProvider.upsertGovernmentSource({
        id: formState.id,
        name: formState.name.trim(),
        domain: formState.domain.trim(),
        base_url: formState.base_url.trim(),
        source_type: formState.source_type,
        connector_key: formState.connector_key.trim(),
        categories: formState.categories
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        reliability_tier: Number(formState.reliability_tier) as 1 | 2 | 3,
        fetch_frequency_hours: freq,
        is_enabled: formState.is_enabled,
      });
      setModalOpen(false);
      setFeedback({
        type: 'success',
        message: `${formState.name.trim()} saved.`,
      });
      await loadSources();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t('errors.unauthorized')
      );
    } finally {
      setSavingForm(false);
    }
  };

  return (
    <AdminLayout
      title={t('admin.sources.title')}
      subtitle={t('admin.sources.subtitle')}
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadSources()}
            isLoading={loading}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            {t('common.retry')}
          </Button>
          <Button
            variant="amber"
            size="sm"
            isLoading={syncingAll}
            onClick={() => void handleTriggerSync()}
            leftIcon={<Play className="h-4 w-4" aria-hidden="true" />}
          >
            {syncingAll
              ? t('admin.sources.syncRunning')
              : t('admin.sources.triggerSyncButton')}
          </Button>
          {canEditSources && (
            <Button
              variant="primary"
              size="sm"
              onClick={openCreateModal}
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              {t('admin.sources.addSource')}
            </Button>
          )}
        </>
      }
    >
      {loading && sources.length === 0 ? (
        <Card padding="lg" className="flex justify-center py-16">
          <Spinner size="lg" label={t('common.loading')} />
        </Card>
      ) : error ? (
        <ErrorState
          title={t('common.errorTitle')}
          message={error}
          onRetry={() => void loadSources()}
          retryLabel={t('common.retry')}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {!canEditSources && (
            <AlertBanner variant="info">
              Scheme Editors can inspect official sources and run sync checks.
              Adding, editing, or enabling/disabling sources requires
              Administrator permissions.
            </AlertBanner>
          )}

          {feedback && (
            <AlertBanner
              variant={feedback.type}
              onDismiss={() => setFeedback(null)}
            >
              {feedback.message}
            </AlertBanner>
          )}

          {lastJobResult && (
            <Card padding="sm" variant="subtle">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#161E18]">
                    {lastJobResult.job_name}
                  </span>
                  <StatusBadge tone={getJobStatusTone(lastJobResult.status)}>
                    {lastJobResult.status}
                  </StatusBadge>
                </div>
                <span className="text-[#434E46]">
                  {t('admin.logs.recordsChecked')}:{' '}
                  {lastJobResult.records_checked} •{' '}
                  {t('admin.logs.updatesDetected')}:{' '}
                  {lastJobResult.updates_detected} •{' '}
                  {formatDate(lastJobResult.started_at, {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </Card>
          )}

          {sources.length === 0 ? (
            <EmptyState
              icon={<Globe className="h-6 w-6" />}
              title={t('common.emptyTitle')}
              description={t('common.emptyDescription')}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {sources.map((src) => (
                <Card key={src.id} padding="md" className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-[#161E18]">
                        {src.name}
                      </h2>
                      <p className="text-xs text-[#59645C] font-mono">
                        {src.domain} • {src.connector_key}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge tone={src.is_enabled ? 'open' : 'neutral'}>
                        {src.is_enabled ? 'Enabled' : 'Disabled'}
                      </StatusBadge>
                      <StatusBadge
                        tone={src.reliability_tier === 1 ? 'green' : 'info'}
                      >
                        Tier {src.reliability_tier}
                      </StatusBadge>
                      <StatusBadge tone="neutral">
                        {src.source_type}
                      </StatusBadge>
                    </div>
                  </div>

                  <div className="text-xs text-[#434E46] space-y-1">
                    <p className="flex items-center gap-1.5 break-all">
                      <span className="font-semibold text-[#161E18]">URL:</span>
                      <a
                        href={src.base_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0E4D24] hover:underline inline-flex items-center gap-1"
                      >
                        <span>{src.base_url}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    </p>
                    <p>
                      <span className="font-semibold text-[#161E18]">
                        {t('admin.sources.fetchFrequency')}:{' '}
                      </span>
                      {src.fetch_frequency_hours}h
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">
                      <p>
                        <span className="font-semibold text-[#161E18]">
                          {t('admin.sources.lastChecked')}:{' '}
                        </span>
                        {src.last_checked_at
                          ? formatDate(src.last_checked_at, {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </p>
                      <p>
                        <span className="font-semibold text-[#161E18]">
                          {t('admin.sources.lastSucceeded')}:{' '}
                        </span>
                        {src.last_succeeded_at
                          ? formatDate(src.last_succeeded_at, {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </p>
                    </div>
                    {src.last_failed_at && (
                      <p className="text-[#991B1B]">
                        <span className="font-semibold">Last Failed: </span>
                        {formatDate(src.last_failed_at, {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    )}
                  </div>

                  {src.last_error && (
                    <div className="rounded-[10px] border border-[#FCA5A5] bg-[#FEE2E2] px-3 py-2 text-xs text-[#7F1D1D] flex items-start gap-2">
                      <AlertTriangle
                        className="h-4 w-4 shrink-0 mt-0.5 text-[#B91C1C]"
                        aria-hidden="true"
                      />
                      <div>
                        <span className="font-bold">
                          {t('admin.sources.lastError')}:{' '}
                        </span>
                        <span>{src.last_error}</span>
                      </div>
                    </div>
                  )}

                  <div className="pt-2 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {src.categories.map((cat) => (
                        <span
                          key={cat}
                          className="text-[11px] px-2 py-0.5 rounded-full bg-[#F5F1E8] text-[#434E46]"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        isLoading={syncingId === src.id}
                        disabled={!src.is_enabled}
                        onClick={() => void handleTriggerSync(src.id)}
                        leftIcon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Sync
                      </Button>

                      {canEditSources && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            isLoading={togglingId === src.id}
                            onClick={() => void handleToggleEnabled(src)}
                            leftIcon={
                              <Power className="h-3.5 w-3.5" aria-hidden="true" />
                            }
                          >
                            {src.is_enabled ? 'Disable' : 'Enable'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditModal(src)}
                            leftIcon={
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            }
                          >
                            {t('common.edit')}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          <Modal
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
            title={
              formState.id
                ? t('admin.sources.editSource')
                : t('admin.sources.addSource')
            }
            size="md"
            footer={
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setModalOpen(false)}
                  disabled={savingForm}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  form="source-upsert-form"
                  variant="primary"
                  size="sm"
                  isLoading={savingForm}
                >
                  {t('common.save')}
                </Button>
              </>
            }
          >
            <form
              id="source-upsert-form"
              onSubmit={(e) => void handleSaveSource(e)}
              className="flex flex-col gap-3.5"
            >
              {formError && (
                <AlertBanner variant="error">{formError}</AlertBanner>
              )}

              <Input
                label={t('admin.sources.name')}
                required
                value={formState.name}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. PM-KISAN Official Portal"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label={t('admin.sources.domain')}
                  required
                  value={formState.domain}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, domain: e.target.value }))
                  }
                  placeholder="pmkisan.gov.in"
                />
                <Input
                  label={t('admin.sources.connectorKey')}
                  required
                  value={formState.connector_key}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      connector_key: e.target.value,
                    }))
                  }
                  placeholder="pmkisan_portal"
                />
              </div>

              <Input
                label={t('admin.sources.baseUrl')}
                type="url"
                required
                value={formState.base_url}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, base_url: e.target.value }))
                }
                placeholder="https://pmkisan.gov.in/"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  label={t('admin.sources.sourceType')}
                  value={formState.source_type}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      source_type: e.target
                        .value as GovernmentSource['source_type'],
                    }))
                  }
                  options={[
                    { value: 'html_portal', label: 'HTML Portal' },
                    { value: 'api', label: 'API' },
                    { value: 'gazette', label: 'e-Gazette' },
                    { value: 'press_release', label: 'Press Release' },
                    { value: 'pdf_circular', label: 'PDF Circular' },
                  ]}
                />

                <Select
                  label={t('admin.sources.reliabilityTier')}
                  value={formState.reliability_tier}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      reliability_tier: e.target.value as '1' | '2' | '3',
                    }))
                  }
                  options={[
                    { value: '1', label: 'Tier 1 (Official)' },
                    { value: '2', label: 'Tier 2 (Aggregator)' },
                    { value: '3', label: 'Tier 3 (Advisory)' },
                  ]}
                />

                <Input
                  label={t('admin.sources.fetchFrequency')}
                  type="number"
                  min={1}
                  value={formState.fetch_frequency_hours}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      fetch_frequency_hours: e.target.value,
                    }))
                  }
                />
              </div>

              <Input
                label={t('admin.schemes.fields.categories')}
                value={formState.categories}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    categories: e.target.value,
                  }))
                }
                helperText="Comma-separated category keys (e.g. financial_assistance, crop_insurance)"
              />

              <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#161E18] cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={formState.is_enabled}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      is_enabled: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[#0E4D24]"
                />
                <span>{t('admin.sources.enabledLabel')}</span>
              </label>
            </form>
          </Modal>
        </div>
      )}
    </AdminLayout>
  );
}

export default AdminSourcesPage;
