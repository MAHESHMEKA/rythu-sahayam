import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Globe,
  Play,
  RefreshCw,
  Server,
} from 'lucide-react';
import {
  AdminLayout,
  AdminStatCard,
  AdminTable,
  getDaysSince,
  getJobStatusTone,
  getVerificationTone,
  type AdminTableColumn,
} from '../../components/admin';
import {
  AlertBanner,
  Button,
  Card,
  ErrorState,
  Spinner,
  StatusBadge,
} from '../../components/ui';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type {
  DatabaseHealthSummary,
  GovernmentSource,
  Scheme,
  SystemJobLog,
} from '../../types';

const STALE_DAYS_THRESHOLD = 30;
const JOB_PAGE_SIZE = 10;

export function AdminHealthPage() {
  const { t, formatDate } = useTranslation();

  const [health, setHealth] = useState<DatabaseHealthSummary | null>(null);
  const [jobs, setJobs] = useState<SystemJobLog[]>([]);
  const [sources, setSources] = useState<GovernmentSource[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [referenceMs, setReferenceMs] = useState<number>(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [jobPage, setJobPage] = useState(1);

  const fetchHealthData = useCallback(async () => {
    const [healthRes, jobsRes, sourcesRes, schemesRes] = await Promise.all([
      dataProvider.getHealthSummary(),
      dataProvider.listSystemJobLogs(30),
      dataProvider.getGovernmentSources(),
      dataProvider.listSchemes({
        includeDrafts: true,
        page: 1,
        pageSize: 200,
      }),
    ]);
    return { healthRes, jobsRes, sourcesRes, schemesRes };
  }, []);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { healthRes, jobsRes, sourcesRes, schemesRes } =
        await fetchHealthData();
      setHealth(healthRes);
      setJobs(jobsRes);
      setSources(sourcesRes);
      setSchemes(schemesRes.items);
      setReferenceMs(Date.now());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('errors.networkError')
      );
    } finally {
      setLoading(false);
    }
  }, [fetchHealthData, t]);

  useEffect(() => {
    let active = true;
    fetchHealthData()
      .then(({ healthRes, jobsRes, sourcesRes, schemesRes }) => {
        if (!active) return;
        setHealth(healthRes);
        setJobs(jobsRes);
        setSources(sourcesRes);
        setSchemes(schemesRes.items);
        setReferenceMs(Date.now());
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
  }, [fetchHealthData, t]);

  const handleRunManualSync = async () => {
    setSyncing(true);
    setFeedback(null);
    try {
      const job = await dataProvider.triggerManualSync();
      setFeedback({
        type: 'success',
        message: `${t('admin.sources.syncSuccess')} (${t('admin.logs.recordsChecked')}: ${job.records_checked})`,
      });
      await loadHealth();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t('errors.networkError'),
      });
    } finally {
      setSyncing(false);
    }
  };

  const staleSchemes = useMemo(() => {
    return schemes
      .filter((s) => s.publication_status !== 'archived')
      .map((s) => ({
        scheme: s,
        daysSince: getDaysSince(s.last_verified_at, referenceMs),
      }))
      .filter(
        (entry) =>
          entry.daysSince === null || entry.daysSince > STALE_DAYS_THRESHOLD
      );
  }, [schemes, referenceMs]);

  const failingSources = useMemo(
    () => sources.filter((s) => Boolean(s.last_error)),
    [sources]
  );

  const totalJobPages = Math.max(1, Math.ceil(jobs.length / JOB_PAGE_SIZE));
  const safeJobPage = Math.min(jobPage, totalJobPages);
  const pagedJobs = useMemo(() => {
    const start = (safeJobPage - 1) * JOB_PAGE_SIZE;
    return jobs.slice(start, start + JOB_PAGE_SIZE);
  }, [jobs, safeJobPage]);

  const jobColumns: AdminTableColumn<SystemJobLog>[] = [
    {
      key: 'job_name',
      header: t('admin.logs.jobName'),
      render: (row) => (
        <div className="min-w-[180px]">
          <p className="font-semibold text-[#161E18]">{row.job_name}</p>
          <p className="text-[11px] font-mono text-[#59645C]">{row.id}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: t('admin.logs.jobStatus'),
      render: (row) => (
        <StatusBadge tone={getJobStatusTone(row.status)}>
          {row.status}
        </StatusBadge>
      ),
    },
    {
      key: 'started',
      header: t('admin.logs.timestamp'),
      render: (row) => (
        <div className="text-xs text-[#434E46] whitespace-nowrap">
          <p>
            {formatDate(row.started_at, {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
          {row.finished_at && (
            <p className="text-[#59645C]">
              End:{' '}
              {formatDate(row.finished_at, {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'records',
      header: t('admin.logs.recordsChecked'),
      align: 'center',
      render: (row) => (
        <span className="font-semibold">{row.records_checked}</span>
      ),
    },
    {
      key: 'updates',
      header: t('admin.logs.updatesDetected'),
      align: 'center',
      render: (row) => (
        <span className="font-semibold">{row.updates_detected}</span>
      ),
    },
    {
      key: 'error',
      header: t('admin.logs.errorMessage'),
      render: (row) =>
        row.error_message ? (
          <span className="text-xs font-medium text-[#991B1B]">
            {row.error_message}
          </span>
        ) : (
          <span className="text-xs text-[#59645C]">—</span>
        ),
    },
  ];

  return (
    <AdminLayout
      title={t('admin.health.title')}
      subtitle={t('admin.health.subtitle')}
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadHealth()}
            isLoading={loading}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            {t('admin.health.runHealthCheck')}
          </Button>
          <Button
            variant="amber"
            size="sm"
            onClick={() => void handleRunManualSync()}
            isLoading={syncing}
            leftIcon={<Play className="h-4 w-4" aria-hidden="true" />}
          >
            {syncing
              ? t('admin.sources.syncRunning')
              : t('admin.sources.triggerSyncButton')}
          </Button>
        </>
      }
    >
      {loading && !health ? (
        <Card padding="lg" className="flex justify-center py-16">
          <Spinner size="lg" label={t('common.loading')} />
        </Card>
      ) : error ? (
        <ErrorState
          title={t('common.errorTitle')}
          message={error}
          onRetry={() => void loadHealth()}
          retryLabel={t('common.retry')}
        />
      ) : health ? (
        <div className="flex flex-col gap-6">
          {feedback && (
            <AlertBanner
              variant={feedback.type}
              onDismiss={() => setFeedback(null)}
            >
              {feedback.message}
            </AlertBanner>
          )}

          {/* System Health Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <AdminStatCard
              label={t('admin.health.modeLabel')}
              value={health.mode.toUpperCase()}
              helperText={
                health.isSupabaseConfigured
                  ? `${t('admin.health.supabaseConfigured')}: Yes`
                  : `${t('admin.health.supabaseConfigured')}: No`
              }
              icon={<Server className="h-5 w-5" />}
              tone={health.mode === 'production' ? 'green' : 'amber'}
            />
            <AdminStatCard
              label={t('admin.health.reachable')}
              value={health.isReachable ? t('common.yes') : t('common.no')}
              helperText={
                health.latencyMs !== null && health.latencyMs !== undefined
                  ? `${t('admin.health.latency')}: ${health.latencyMs} ms`
                  : undefined
              }
              icon={<Activity className="h-5 w-5" />}
              tone={health.isReachable ? 'green' : 'danger'}
            />
            <AdminStatCard
              label={t('admin.health.publishedCount')}
              value={health.publishedSchemeCount}
              helperText={`Stale (>30d): ${staleSchemes.length}`}
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone={staleSchemes.length > 0 ? 'amber' : 'green'}
            />
            <AdminStatCard
              label={t('admin.health.sourceCount')}
              value={health.activeSourceCount}
              helperText={`${t('admin.kpi.failingSources')}: ${failingSources.length}`}
              icon={<Globe className="h-5 w-5" />}
              tone={failingSources.length > 0 ? 'danger' : 'info'}
            />
          </div>

          <AlertBanner variant={health.isReachable ? 'success' : 'error'}>
            <span className="font-semibold">{health.message}</span> —{' '}
            {t('admin.health.checkedAt')}:{' '}
            {formatDate(health.checkedAt, {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </AlertBanner>

          {/* Stale Scheme Warnings (> 30 days since last_verified_at) */}
          <Card padding="md">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-[#9A4D06]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#161E18]">
                  Stale Scheme Verification Monitor (&gt; 30 days since{' '}
                  <code>last_verified_at</code>)
                </h2>
              </div>
              <Link
                to="/admin/schemes"
                className="text-sm font-semibold text-[#0E4D24] hover:underline no-underline"
              >
                {t('admin.sidebar.schemes')}
              </Link>
            </div>

            {staleSchemes.length === 0 ? (
              <AlertBanner variant="success">
                All active and draft schemes have been verified within the last
                30 days.
              </AlertBanner>
            ) : (
              <div className="flex flex-col gap-3">
                <AlertBanner variant="warning">
                  {staleSchemes.length} non-archived scheme(s) have not been
                  verified in more than 30 days (or have no recorded
                  verification timestamp).
                </AlertBanner>
                <div className="divide-y divide-[#EFEAE0] border border-[#E5E0D5] rounded-[12px]">
                  {staleSchemes.map(({ scheme, daysSince }) => (
                    <div
                      key={scheme.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white first:rounded-t-[12px] last:rounded-b-[12px]"
                    >
                      <div>
                        <p className="font-semibold text-sm text-[#161E18]">
                          {scheme.display_name}
                        </p>
                        <p className="text-xs text-[#59645C]">
                          {t('schemeDetail.lastVerifiedLabel')}:{' '}
                          {scheme.last_verified_at
                            ? `${formatDate(scheme.last_verified_at)} (${daysSince} days ago)`
                            : 'Never verified'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          tone={getVerificationTone(scheme.verification_status)}
                        >
                          {t(`status.${scheme.verification_status}`)}
                        </StatusBadge>
                        <Link
                          to="/admin/schemes"
                          className="min-h-[36px] px-3 rounded-[8px] border border-[#CFC8B8] text-xs font-semibold text-[#0E4D24] hover:bg-[#F5F1E8] inline-flex items-center no-underline"
                        >
                          Review
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Failing Government Sources */}
          {failingSources.length > 0 && (
            <Card padding="md">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className="h-5 w-5 text-[#991B1B]"
                    aria-hidden="true"
                  />
                  <h2 className="text-lg font-bold text-[#161E18]">
                    {t('admin.kpi.failingSources')} ({failingSources.length})
                  </h2>
                </div>
                <Link
                  to="/admin/sources"
                  className="text-sm font-semibold text-[#0E4D24] hover:underline no-underline"
                >
                  {t('admin.sidebar.sources')}
                </Link>
              </div>
              <div className="space-y-2">
                {failingSources.map((src) => (
                  <div
                    key={src.id}
                    className="rounded-[10px] border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs"
                  >
                    <p className="font-bold text-[#7F1D1D]">
                      {src.name} ({src.domain})
                    </p>
                    <p className="text-[#991B1B] mt-0.5">{src.last_error}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* System Sync Job Logs */}
          <div id="jobs" className="flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#161E18]">
                {t('admin.logs.jobsTitle')}
              </h2>
              <p className="text-sm text-[#434E46]">
                {t('admin.logs.jobsSubtitle')}
              </p>
            </div>
            <AdminTable
              columns={jobColumns}
              data={pagedJobs}
              getRowKey={(row) => row.id}
              caption={t('admin.logs.jobsTitle')}
              isLoading={loading}
              loadingLabel={t('common.loading')}
              emptyTitle={t('common.emptyTitle')}
              page={safeJobPage}
              totalPages={totalJobPages}
              totalItems={jobs.length}
              previousLabel={t('common.previous')}
              nextLabel={t('common.next')}
              onPageChange={setJobPage}
            />
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}

export default AdminHealthPage;
