import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  FileEdit,
  FolderKanban,
  GitPullRequest,
  Globe,
  Languages,
  PlusCircle,
  RefreshCw,
  Users,
} from 'lucide-react';
import {
  AdminLayout,
  AdminStatCard,
  getJobStatusTone,
} from '../../components/admin';
import {
  AlertBanner,
  Button,
  Card,
  CardHeader,
  ErrorState,
  Spinner,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type {
  AdminActivityLog,
  AdminDashboardStats,
  SystemJobLog,
} from '../../types';

export function AdminDashboardPage() {
  const { t, formatDate } = useTranslation();
  const { role } = useAuth();

  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [recentLogs, setRecentLogs] = useState<AdminActivityLog[]>([]);
  const [recentJobs, setRecentJobs] = useState<SystemJobLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    const [statsRes, logsRes, jobsRes] = await Promise.all([
      dataProvider.getAdminDashboardStats(),
      dataProvider.listAdminActivityLogs(8),
      dataProvider.listSystemJobLogs(5),
    ]);
    return { statsRes, logsRes, jobsRes };
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { statsRes, logsRes, jobsRes } = await fetchDashboard();
      setStats(statsRes);
      setRecentLogs(logsRes);
      setRecentJobs(jobsRes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('errors.networkError')
      );
    } finally {
      setLoading(false);
    }
  }, [fetchDashboard, t]);

  useEffect(() => {
    let active = true;
    fetchDashboard()
      .then(({ statsRes, logsRes, jobsRes }) => {
        if (!active) return;
        setStats(statsRes);
        setRecentLogs(logsRes);
        setRecentJobs(jobsRes);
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
  }, [fetchDashboard, t]);

  const syncStatusLabel = stats?.lastSyncStatus
    ? stats.lastSyncStatus.toUpperCase()
    : t('common.notAvailable');

  return (
    <AdminLayout
      title={t('admin.portalTitle')}
      subtitle={t('admin.portalSubtitle')}
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadDashboard()}
            isLoading={loading}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            {t('common.retry')}
          </Button>
          <Link
            to="/admin/schemes?create=1"
            className="min-h-[44px] px-4 rounded-[10px] bg-[#0E4D24] hover:bg-[#092E16] text-white text-sm font-semibold inline-flex items-center gap-2 no-underline shadow-xs"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>{t('admin.schemes.createNew')}</span>
          </Link>
        </>
      }
    >
      {loading && !stats ? (
        <Card padding="lg" className="flex justify-center py-16">
          <Spinner size="lg" label={t('common.loading')} />
        </Card>
      ) : error ? (
        <ErrorState
          title={t('common.errorTitle')}
          message={error}
          onRetry={() => void loadDashboard()}
          retryLabel={t('common.retry')}
        />
      ) : stats ? (
        <div className="flex flex-col gap-6">
          {/* Operational Alerts */}
          {stats.failingSourcesCount > 0 && (
            <AlertBanner
              variant="warning"
              title={`${stats.failingSourcesCount} ${t('admin.kpi.failingSources')}`}
              action={
                <Link
                  to="/admin/sources"
                  className="text-sm font-bold text-[#78350F] underline"
                >
                  {t('admin.sidebar.sources')}
                </Link>
              }
            >
              One or more monitored government sources reported an error during the most recent check.
            </AlertBanner>
          )}

          {stats.pendingUpdateCount > 0 && (
            <AlertBanner
              variant="info"
              title={`${stats.pendingUpdateCount} ${t('admin.kpi.pendingUpdates')}`}
              action={
                <Link
                  to="/admin/updates"
                  className="text-sm font-bold text-[#0C4A6E] underline"
                >
                  {t('admin.sidebar.pendingUpdates')}
                </Link>
              }
            >
              Automated monitoring detected government circular changes awaiting editorial review.
            </AlertBanner>
          )}

          {/* KPI Grid — 100% live from getAdminDashboardStats() */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <AdminStatCard
              label={t('admin.kpi.publishedSchemes')}
              value={stats.totalPublishedSchemes}
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="green"
            />
            <AdminStatCard
              label={t('admin.kpi.draftSchemes')}
              value={stats.totalDraftSchemes}
              icon={<FileEdit className="h-5 w-5" />}
              tone="amber"
            />
            <AdminStatCard
              label={t('admin.kpi.archivedSchemes')}
              value={stats.totalArchivedSchemes}
              icon={<Archive className="h-5 w-5" />}
              tone="neutral"
            />
            <AdminStatCard
              label={t('admin.kpi.pendingUpdates')}
              value={stats.pendingUpdateCount}
              icon={<GitPullRequest className="h-5 w-5" />}
              tone={stats.pendingUpdateCount > 0 ? 'amber' : 'green'}
            />
            <AdminStatCard
              label={t('admin.kpi.unverifiedTranslations')}
              value={stats.unverifiedTranslationsCount}
              icon={<Languages className="h-5 w-5" />}
              tone={stats.unverifiedTranslationsCount > 0 ? 'amber' : 'green'}
            />
            <AdminStatCard
              label={t('admin.kpi.activeSources')}
              value={stats.activeSourcesCount}
              helperText={`${t('admin.kpi.failingSources')}: ${stats.failingSourcesCount}`}
              icon={<Globe className="h-5 w-5" />}
              tone={stats.failingSourcesCount > 0 ? 'danger' : 'info'}
            />
            <AdminStatCard
              label={t('admin.kpi.failingSources')}
              value={stats.failingSourcesCount}
              icon={<AlertTriangle className="h-5 w-5" />}
              tone={stats.failingSourcesCount > 0 ? 'danger' : 'green'}
            />
            <AdminStatCard
              label={t('admin.kpi.registeredFarmers')}
              value={stats.registeredFarmersCount}
              icon={<Users className="h-5 w-5" />}
              tone="info"
            />
            <AdminStatCard
              label={t('admin.kpi.lastSync')}
              value={syncStatusLabel}
              helperText={
                stats.lastSyncJobAt
                  ? formatDate(stats.lastSyncJobAt, {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : t('common.notAvailable')
              }
              icon={<Clock className="h-5 w-5" />}
              tone={stats.lastSyncStatus === 'failed' ? 'danger' : 'green'}
            />
          </div>

          {/* Quick Actions */}
          <Card padding="md">
            <CardHeader>
              <h2 className="text-lg font-bold text-[#161E18]">
                {t('user.quickActionsHeading')}
              </h2>
            </CardHeader>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Link
                to="/admin/schemes"
                className="min-h-[44px] p-3.5 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] hover:bg-[#EEFBF3] hover:border-[#0E4D24] flex items-center gap-3 text-sm font-semibold text-[#161E18] no-underline transition-colors"
              >
                <FolderKanban className="h-5 w-5 text-[#0E4D24] shrink-0" aria-hidden="true" />
                <span>{t('admin.sidebar.schemes')}</span>
              </Link>
              <Link
                to="/admin/updates"
                className="min-h-[44px] p-3.5 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] hover:bg-[#EEFBF3] hover:border-[#0E4D24] flex items-center gap-3 text-sm font-semibold text-[#161E18] no-underline transition-colors"
              >
                <GitPullRequest className="h-5 w-5 text-[#0E4D24] shrink-0" aria-hidden="true" />
                <span>{t('admin.sidebar.pendingUpdates')}</span>
              </Link>
              <Link
                to="/admin/translations"
                className="min-h-[44px] p-3.5 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] hover:bg-[#EEFBF3] hover:border-[#0E4D24] flex items-center gap-3 text-sm font-semibold text-[#161E18] no-underline transition-colors"
              >
                <Languages className="h-5 w-5 text-[#0E4D24] shrink-0" aria-hidden="true" />
                <span>{t('admin.sidebar.translations')}</span>
              </Link>
              <Link
                to="/admin/sources"
                className="min-h-[44px] p-3.5 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] hover:bg-[#EEFBF3] hover:border-[#0E4D24] flex items-center gap-3 text-sm font-semibold text-[#161E18] no-underline transition-colors"
              >
                <Globe className="h-5 w-5 text-[#0E4D24] shrink-0" aria-hidden="true" />
                <span>{t('admin.sidebar.sources')}</span>
              </Link>
              <Link
                to="/admin/versions"
                className="min-h-[44px] p-3.5 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] hover:bg-[#EEFBF3] hover:border-[#0E4D24] flex items-center gap-3 text-sm font-semibold text-[#161E18] no-underline transition-colors"
              >
                <Activity className="h-5 w-5 text-[#0E4D24] shrink-0" aria-hidden="true" />
                <span>{t('admin.sidebar.versions')}</span>
              </Link>
              <Link
                to="/admin/health"
                className="min-h-[44px] p-3.5 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] hover:bg-[#EEFBF3] hover:border-[#0E4D24] flex items-center gap-3 text-sm font-semibold text-[#161E18] no-underline transition-colors"
              >
                <Activity className="h-5 w-5 text-[#0E4D24] shrink-0" aria-hidden="true" />
                <span>{t('admin.sidebar.systemJobs')}</span>
              </Link>
              <Link
                to="/admin/database"
                className="min-h-[44px] p-3.5 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] hover:bg-[#EEFBF3] hover:border-[#0E4D24] flex items-center gap-3 text-sm font-semibold text-[#161E18] no-underline transition-colors"
              >
                <FolderKanban className="h-5 w-5 text-[#0E4D24] shrink-0" aria-hidden="true" />
                <span>{t('admin.sidebar.healthDb')}</span>
              </Link>
              {(role === 'admin' || role === 'super_admin') && (
                <Link
                  to="/admin/users"
                  className="min-h-[44px] p-3.5 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F5] hover:bg-[#EEFBF3] hover:border-[#0E4D24] flex items-center gap-3 text-sm font-semibold text-[#161E18] no-underline transition-colors"
                >
                  <Users className="h-5 w-5 text-[#0E4D24] shrink-0" aria-hidden="true" />
                  <span>{t('admin.sidebar.users')}</span>
                </Link>
              )}
            </div>
          </Card>

          {/* Recent Activity & System Job Logs */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card padding="md">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-lg font-bold text-[#161E18]">
                  {t('admin.logs.activityTitle')}
                </h2>
                <Link
                  to="/admin/logs"
                  className="text-sm font-semibold text-[#0E4D24] hover:underline no-underline"
                >
                  {t('common.viewAll')}
                </Link>
              </div>
              {recentLogs.length === 0 ? (
                <p className="text-sm text-[#59645C] py-4">
                  {t('common.emptyTitle')}
                </p>
              ) : (
                <ul className="divide-y divide-[#EFEAE0]">
                  {recentLogs.map((log) => (
                    <li key={log.id} className="py-3 flex flex-col gap-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#161E18]">
                          {log.summary}
                        </span>
                        <StatusBadge tone="neutral">
                          {log.action_type}
                        </StatusBadge>
                      </div>
                      <p className="text-xs text-[#59645C]">
                        {t(`admin.users.roles.${log.actor_role}`)} •{' '}
                        {log.target_table} •{' '}
                        {formatDate(log.created_at, {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card padding="md">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-lg font-bold text-[#161E18]">
                  {t('admin.logs.jobsTitle')}
                </h2>
                <Link
                  to="/admin/health"
                  className="text-sm font-semibold text-[#0E4D24] hover:underline no-underline"
                >
                  {t('common.viewAll')}
                </Link>
              </div>
              {recentJobs.length === 0 ? (
                <p className="text-sm text-[#59645C] py-4">
                  {t('common.emptyTitle')}
                </p>
              ) : (
                <ul className="divide-y divide-[#EFEAE0]">
                  {recentJobs.map((job) => (
                    <li key={job.id} className="py-3 flex flex-col gap-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#161E18]">
                          {job.job_name}
                        </span>
                        <StatusBadge tone={getJobStatusTone(job.status)}>
                          {job.status}
                        </StatusBadge>
                      </div>
                      <p className="text-xs text-[#59645C]">
                        {t('admin.logs.recordsChecked')}: {job.records_checked} •{' '}
                        {t('admin.logs.updatesDetected')}: {job.updates_detected} •{' '}
                        {formatDate(job.started_at, {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      {job.error_message && (
                        <p className="text-xs font-medium text-[#991B1B]">
                          {job.error_message}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}

export default AdminDashboardPage;
