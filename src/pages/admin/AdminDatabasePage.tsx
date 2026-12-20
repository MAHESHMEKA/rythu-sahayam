import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Database,
  Lock,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  AdminLayout,
  AdminStatCard,
  AdminTable,
  getAccountStatusTone,
  getJobStatusTone,
  getPublicationTone,
  getTranslationTone,
  getUpdateStatusTone,
  type AdminTableColumn,
} from '../../components/admin';
import {
  AlertBanner,
  Button,
  Card,
  ErrorState,
  Input,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type {
  AdminUserSummary,
  DatabaseHealthSummary,
  GovernmentSource,
  PendingUpdate,
  Scheme,
  SchemeTranslation,
  SystemJobLog,
  TerminologyGlossaryEntry,
} from '../../types';

type DbTab =
  | 'schemes'
  | 'sources'
  | 'updates'
  | 'translations'
  | 'glossary'
  | 'users';

interface FlattenedTranslationRow {
  id: string;
  schemeId: string;
  schemeName: string;
  translation: SchemeTranslation;
}

const TAB_PAGE_SIZE = 10;

export function AdminDatabasePage() {
  const { t, formatDate } = useTranslation();
  const { role } = useAuth();
  const canViewUsers = role === 'admin' || role === 'super_admin';

  const [activeTab, setActiveTab] = useState<DbTab>('schemes');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [health, setHealth] = useState<DatabaseHealthSummary | null>(null);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [sources, setSources] = useState<GovernmentSource[]>([]);
  const [updates, setUpdates] = useState<PendingUpdate[]>([]);
  const [glossary, setGlossary] = useState<TerminologyGlossaryEntry[]>([]);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [failedJobs, setFailedJobs] = useState<SystemJobLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAllDbData = useCallback(async () => {
    const [
      healthRes,
      schemesRes,
      sourcesRes,
      updatesRes,
      glossaryRes,
      jobsRes,
      usersRes,
    ] = await Promise.all([
      dataProvider.getHealthSummary(),
      dataProvider.listSchemes({
        includeDrafts: true,
        page: 1,
        pageSize: 200,
      }),
      dataProvider.getGovernmentSources(),
      dataProvider.listPendingUpdates('all'),
      dataProvider.getGlossaryTerms(),
      dataProvider.listSystemJobLogs(30),
      canViewUsers ? dataProvider.listUsers() : Promise.resolve([]),
    ]);
    return {
      healthRes,
      schemesRes,
      sourcesRes,
      updatesRes,
      glossaryRes,
      jobsRes,
      usersRes,
    };
  }, [canViewUsers]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAllDbData();
      setHealth(res.healthRes);
      setSchemes(res.schemesRes.items);
      setSources(res.sourcesRes);
      setUpdates(res.updatesRes);
      setGlossary(res.glossaryRes);
      setFailedJobs(
        res.jobsRes.filter(
          (j) =>
            j.status === 'failed' ||
            j.status === 'partial' ||
            Boolean(j.error_message)
        )
      );
      setUsers(res.usersRes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('errors.networkError')
      );
    } finally {
      setLoading(false);
    }
  }, [fetchAllDbData, t]);

  useEffect(() => {
    let active = true;
    fetchAllDbData()
      .then((res) => {
        if (!active) return;
        setHealth(res.healthRes);
        setSchemes(res.schemesRes.items);
        setSources(res.sourcesRes);
        setUpdates(res.updatesRes);
        setGlossary(res.glossaryRes);
        setFailedJobs(
          res.jobsRes.filter(
            (j) =>
              j.status === 'failed' ||
              j.status === 'partial' ||
              Boolean(j.error_message)
          )
        );
        setUsers(res.usersRes);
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
  }, [fetchAllDbData, t]);

  const flattenedTranslations = useMemo<FlattenedTranslationRow[]>(() => {
    const rows: FlattenedTranslationRow[] = [];
    for (const scheme of schemes) {
      if (!scheme.translations) continue;
      for (const tr of Object.values(scheme.translations)) {
        if (!tr) continue;
        rows.push({
          id: `${scheme.id}-${tr.language}`,
          schemeId: scheme.id,
          schemeName: scheme.display_name,
          translation: tr,
        });
      }
    }
    return rows;
  }, [schemes]);

  const q = searchQuery.trim().toLowerCase();

  const filteredSchemes = useMemo(
    () =>
      schemes.filter(
        (s) =>
          !q ||
          s.display_name.toLowerCase().includes(q) ||
          s.official_name.toLowerCase().includes(q) ||
          s.slug.toLowerCase().includes(q)
      ),
    [schemes, q]
  );

  const filteredSources = useMemo(
    () =>
      sources.filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.domain.toLowerCase().includes(q) ||
          s.connector_key.toLowerCase().includes(q)
      ),
    [sources, q]
  );

  const filteredUpdates = useMemo(
    () =>
      updates.filter(
        (u) =>
          !q ||
          (u.detected_update?.scheme_title ?? '').toLowerCase().includes(q) ||
          (u.detected_update?.field_name ?? '').toLowerCase().includes(q) ||
          u.status.toLowerCase().includes(q)
      ),
    [updates, q]
  );

  const filteredTranslations = useMemo(
    () =>
      flattenedTranslations.filter(
        (row) =>
          !q ||
          row.schemeName.toLowerCase().includes(q) ||
          row.translation.title.toLowerCase().includes(q) ||
          row.translation.language.toLowerCase().includes(q)
      ),
    [flattenedTranslations, q]
  );

  const filteredGlossary = useMemo(
    () =>
      glossary.filter(
        (g) =>
          !q ||
          g.term_key.toLowerCase().includes(q) ||
          g.term_en.toLowerCase().includes(q) ||
          g.term_te.toLowerCase().includes(q) ||
          g.term_hi.toLowerCase().includes(q)
      ),
    [glossary, q]
  );

  const filteredUsers = useMemo(
    () =>
      users.filter(
        (u) =>
          !q ||
          u.profile.display_name.toLowerCase().includes(q) ||
          (u.profile.email ?? '').toLowerCase().includes(q) ||
          (u.profile.phone ?? '').toLowerCase().includes(q)
      ),
    [users, q]
  );

  const switchTab = (nextTab: DbTab) => {
    setActiveTab(nextTab);
    setPage(1);
  };

  function paginate<T>(items: T[]): { slice: T[]; totalPages: number; safePage: number } {
    const totalPages = Math.max(1, Math.ceil(items.length / TAB_PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * TAB_PAGE_SIZE;
    return {
      slice: items.slice(start, start + TAB_PAGE_SIZE),
      totalPages,
      safePage,
    };
  }

  const schemeCols: AdminTableColumn<Scheme>[] = [
    {
      key: 'title',
      header: t('admin.schemes.fields.displayName'),
      render: (s) => (
        <div>
          <p className="font-semibold text-[#161E18]">{s.display_name}</p>
          <p className="text-xs font-mono text-[#59645C]">{s.slug}</p>
        </div>
      ),
    },
    {
      key: 'govt',
      header: t('admin.schemes.fields.govtType'),
      render: (s) => (
        <StatusBadge tone="neutral">{t(`status.${s.government_type}`)}</StatusBadge>
      ),
    },
    {
      key: 'pub',
      header: t('admin.schemes.fields.pubStatus'),
      render: (s) => (
        <StatusBadge tone={getPublicationTone(s.publication_status)}>
          {t(`status.${s.publication_status}`)}
        </StatusBadge>
      ),
    },
    {
      key: 'version',
      header: t('admin.versions.versionNumber'),
      render: (s) => <span className="font-mono text-xs">v{s.current_version}</span>,
    },
    {
      key: 'verified',
      header: t('schemeDetail.lastVerifiedLabel'),
      render: (s) => (
        <span className="text-xs text-[#434E46]">
          {formatDate(s.last_verified_at)}
        </span>
      ),
    },
  ];

  const sourceCols: AdminTableColumn<GovernmentSource>[] = [
    {
      key: 'name',
      header: t('admin.sources.name'),
      render: (src) => (
        <div>
          <p className="font-semibold text-[#161E18]">{src.name}</p>
          <p className="text-xs font-mono text-[#59645C]">{src.domain}</p>
        </div>
      ),
    },
    {
      key: 'tier',
      header: t('admin.sources.reliabilityTier'),
      render: (src) => <StatusBadge tone="info">Tier {src.reliability_tier}</StatusBadge>,
    },
    {
      key: 'enabled',
      header: t('admin.sources.enabledLabel'),
      render: (src) => (
        <StatusBadge tone={src.is_enabled ? 'open' : 'neutral'}>
          {src.is_enabled ? 'Enabled' : 'Disabled'}
        </StatusBadge>
      ),
    },
    {
      key: 'error',
      header: t('admin.sources.lastError'),
      render: (src) =>
        src.last_error ? (
          <span className="text-xs text-[#991B1B]">{src.last_error}</span>
        ) : (
          <span className="text-xs text-[#59645C]">OK</span>
        ),
    },
  ];

  const updateCols: AdminTableColumn<PendingUpdate>[] = [
    {
      key: 'scheme',
      header: t('admin.schemes.fields.displayName'),
      render: (u) => (
        <div>
          <p className="font-semibold text-[#161E18]">
            {u.detected_update?.scheme_title || u.detected_update_id}
          </p>
          <p className="text-xs font-mono text-[#59645C]">
            {u.detected_update?.field_name ?? '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (u) => <StatusBadge tone="neutral">{u.priority}</StatusBadge>,
    },
    {
      key: 'status',
      header: t('admin.logs.jobStatus'),
      render: (u) => (
        <StatusBadge tone={getUpdateStatusTone(u.status)}>
          {u.status}
        </StatusBadge>
      ),
    },
    {
      key: 'detected',
      header: t('admin.pendingUpdates.detectedAt'),
      render: (u) => (
        <span className="text-xs text-[#434E46]">
          {formatDate(u.detected_update?.detected_at ?? u.created_at)}
        </span>
      ),
    },
  ];

  const translationCols: AdminTableColumn<FlattenedTranslationRow>[] = [
    {
      key: 'scheme',
      header: t('admin.schemes.fields.displayName'),
      render: (row) => (
        <span className="font-semibold text-[#161E18]">{row.schemeName}</span>
      ),
    },
    {
      key: 'lang',
      header: t('admin.translations.languageLabel'),
      render: (row) => (
        <StatusBadge tone="neutral">
          {row.translation.language.toUpperCase()}
        </StatusBadge>
      ),
    },
    {
      key: 'title',
      header: t('admin.translations.fieldsTitle'),
      render: (row) => (
        <span className="text-sm text-[#161E18]">{row.translation.title}</span>
      ),
    },
    {
      key: 'status',
      header: t('admin.translations.statusLabel'),
      render: (row) => (
        <StatusBadge tone={getTranslationTone(row.translation.translation_status)}>
          {t(`status.${row.translation.translation_status}`)}
        </StatusBadge>
      ),
    },
  ];

  const glossaryCols: AdminTableColumn<TerminologyGlossaryEntry>[] = [
    {
      key: 'key',
      header: t('admin.glossary.termKey'),
      render: (g) => <code className="text-xs font-mono">{g.term_key}</code>,
    },
    {
      key: 'en',
      header: t('admin.glossary.termEn'),
      render: (g) => <span className="font-semibold">{g.term_en}</span>,
    },
    {
      key: 'te',
      header: t('admin.glossary.termTe'),
      render: (g) => <span>{g.term_te}</span>,
    },
    {
      key: 'hi',
      header: t('admin.glossary.termHi'),
      render: (g) => <span>{g.term_hi}</span>,
    },
    {
      key: 'verified',
      header: t('admin.glossary.verifiedToggle'),
      render: (g) => (
        <StatusBadge tone={g.is_verified ? 'open' : 'warning'}>
          {g.is_verified ? t('status.verified') : t('status.pending_review')}
        </StatusBadge>
      ),
    },
  ];

  const userCols: AdminTableColumn<AdminUserSummary>[] = [
    {
      key: 'name',
      header: t('admin.users.displayName'),
      render: (u) => (
        <div>
          <p className="font-semibold text-[#161E18]">{u.profile.display_name}</p>
          <p className="text-xs text-[#59645C]">
            {u.profile.email || u.profile.phone || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'role',
      header: t('admin.users.roleLabel'),
      render: (u) => (
        <StatusBadge tone="info">
          {t(`admin.users.roles.${u.role}`)}
        </StatusBadge>
      ),
    },
    {
      key: 'status',
      header: t('admin.users.accountStatusLabel'),
      render: (u) => (
        <StatusBadge tone={getAccountStatusTone(u.account_status)}>
          {t(`admin.users.statuses.${u.account_status}`)}
        </StatusBadge>
      ),
    },
    {
      key: 'region',
      header: t('common.state'),
      render: (u) => (
        <span className="text-xs text-[#434E46]">
          {u.profile.state_code}
          {u.profile.district_code ? ` • ${u.profile.district_code}` : ''}
        </span>
      ),
    },
  ];

  const tabMeta: Array<{
    id: DbTab;
    label: string;
    count: number;
    manageLink: string;
  }> = [
    {
      id: 'schemes',
      label: t('admin.sidebar.schemes'),
      count: schemes.length,
      manageLink: '/admin/schemes',
    },
    {
      id: 'sources',
      label: t('admin.sidebar.sources'),
      count: sources.length,
      manageLink: '/admin/sources',
    },
    {
      id: 'updates',
      label: t('admin.sidebar.pendingUpdates'),
      count: updates.length,
      manageLink: '/admin/updates',
    },
    {
      id: 'translations',
      label: t('admin.sidebar.translations'),
      count: flattenedTranslations.length,
      manageLink: '/admin/translations',
    },
    {
      id: 'glossary',
      label: t('admin.sidebar.glossary'),
      count: glossary.length,
      manageLink: '/admin/translations?tab=glossary',
    },
    {
      id: 'users',
      label: t('admin.sidebar.users'),
      count: users.length,
      manageLink: '/admin/users',
    },
  ];

  const activeTabInfo = tabMeta.find((tab) => tab.id === activeTab)!;

  return (
    <AdminLayout
      title={t('admin.health.dbManagerTitle')}
      subtitle={t('admin.health.dbManagerSubtitle')}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadAll()}
          isLoading={loading}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          {t('admin.health.runHealthCheck')}
        </Button>
      }
    >
      {error ? (
        <ErrorState
          title={t('common.errorTitle')}
          message={error}
          onRetry={() => void loadAll()}
          retryLabel={t('common.retry')}
        />
      ) : (
        <div className="flex flex-col gap-6">
          {/* Governance / No Raw SQL Policy Notice */}
          <AlertBanner variant="info" title="Safe Typed Record Governance">
            <span className="inline-flex items-start gap-1.5">
              <Lock className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Arbitrary raw SQL execution is strictly disabled in the Admin
                Portal. All records are inspected and managed exclusively
                through typed, role-verified, and audit-logged endpoints.
              </span>
            </span>
          </AlertBanner>

          {/* DB Health Summary */}
          {health && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <AdminStatCard
                label={t('admin.health.modeLabel')}
                value={health.mode.toUpperCase()}
                helperText={health.message}
                icon={<Database className="h-5 w-5" />}
                tone={health.mode === 'production' ? 'green' : 'amber'}
              />
              <AdminStatCard
                label={t('admin.health.reachable')}
                value={health.isReachable ? t('common.yes') : t('common.no')}
                helperText={
                  health.latencyMs != null ? `${health.latencyMs} ms` : undefined
                }
                tone={health.isReachable ? 'green' : 'danger'}
              />
              <AdminStatCard
                label={t('admin.health.publishedCount')}
                value={health.publishedSchemeCount}
                tone="green"
              />
              <AdminStatCard
                label={t('admin.health.sourceCount')}
                value={health.activeSourceCount}
                tone="info"
              />
            </div>
          )}

          {/* Migration Baseline Info Note */}
          <Card padding="md" variant="subtle">
            <h2 className="text-sm font-bold text-[#161E18]">
              Database Schema & Migration Baseline
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#434E46]">
              Aligned with Supabase migrations{' '}
              <code>0001_initial_schema.sql</code> through{' '}
              <code>0006_phone_and_admin_helpers.sql</code> (normalized
              schemes, multilingual translations, version snapshots, detected/pending
              updates, source registry, RBAC user roles, and immutable audit
              trails).
            </p>
          </Card>

          {/* Table Tabs + Search */}
          <Card padding="md" className="flex flex-col gap-4">
            <div
              role="tablist"
              aria-label="Database Record Tables"
              className="flex flex-wrap gap-2"
            >
              {tabMeta.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => switchTab(tab.id)}
                    className={[
                      'min-h-[44px] px-3.5 rounded-[10px] text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2',
                      selected
                        ? 'bg-[#0E4D24] text-white'
                        : 'bg-[#F5F1E8] text-[#161E18] hover:bg-[#EFEAE0]',
                    ].join(' ')}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={[
                        'text-xs px-2 py-0.5 rounded-full',
                        selected
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-[#434E46]',
                      ].join(' ')}
                    >
                      {tab.id === 'users' && !canViewUsers ? '—' : tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1 max-w-md">
                <Input
                  label={t('common.search')}
                  placeholder={`Filter ${activeTabInfo.label.toLowerCase()}...`}
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                />
              </div>

              <Link
                to={activeTabInfo.manageLink}
                className="min-h-[44px] px-4 rounded-[10px] border border-[#CFC8B8] bg-white hover:bg-[#F5F1E8] text-sm font-semibold text-[#0E4D24] inline-flex items-center no-underline"
              >
                Open Full Editor →
              </Link>
            </div>
          </Card>

          {/* Active Table View */}
          {activeTab === 'schemes' && (() => {
            const p = paginate(filteredSchemes);
            return (
              <AdminTable
                columns={schemeCols}
                data={p.slice}
                getRowKey={(s) => s.id}
                isLoading={loading}
                page={p.safePage}
                totalPages={p.totalPages}
                totalItems={filteredSchemes.length}
                previousLabel={t('common.previous')}
                nextLabel={t('common.next')}
                onPageChange={setPage}
              />
            );
          })()}

          {activeTab === 'sources' && (() => {
            const p = paginate(filteredSources);
            return (
              <AdminTable
                columns={sourceCols}
                data={p.slice}
                getRowKey={(s) => s.id}
                isLoading={loading}
                page={p.safePage}
                totalPages={p.totalPages}
                totalItems={filteredSources.length}
                previousLabel={t('common.previous')}
                nextLabel={t('common.next')}
                onPageChange={setPage}
              />
            );
          })()}

          {activeTab === 'updates' && (() => {
            const p = paginate(filteredUpdates);
            return (
              <AdminTable
                columns={updateCols}
                data={p.slice}
                getRowKey={(u) => u.id}
                isLoading={loading}
                page={p.safePage}
                totalPages={p.totalPages}
                totalItems={filteredUpdates.length}
                previousLabel={t('common.previous')}
                nextLabel={t('common.next')}
                onPageChange={setPage}
              />
            );
          })()}

          {activeTab === 'translations' && (() => {
            const p = paginate(filteredTranslations);
            return (
              <AdminTable
                columns={translationCols}
                data={p.slice}
                getRowKey={(row) => row.id}
                isLoading={loading}
                page={p.safePage}
                totalPages={p.totalPages}
                totalItems={filteredTranslations.length}
                previousLabel={t('common.previous')}
                nextLabel={t('common.next')}
                onPageChange={setPage}
              />
            );
          })()}

          {activeTab === 'glossary' && (() => {
            const p = paginate(filteredGlossary);
            return (
              <AdminTable
                columns={glossaryCols}
                data={p.slice}
                getRowKey={(g) => g.id}
                isLoading={loading}
                page={p.safePage}
                totalPages={p.totalPages}
                totalItems={filteredGlossary.length}
                previousLabel={t('common.previous')}
                nextLabel={t('common.next')}
                onPageChange={setPage}
              />
            );
          })()}

          {activeTab === 'users' &&
            (!canViewUsers ? (
              <AlertBanner variant="warning">
                Administrator or Super Administrator permissions are required to
                inspect user records.
              </AlertBanner>
            ) : (
              (() => {
                const p = paginate(filteredUsers);
                return (
                  <AdminTable
                    columns={userCols}
                    data={p.slice}
                    getRowKey={(u) => u.profile.id}
                    isLoading={loading}
                    page={p.safePage}
                    totalPages={p.totalPages}
                    totalItems={filteredUsers.length}
                    previousLabel={t('common.previous')}
                    nextLabel={t('common.next')}
                    onPageChange={setPage}
                  />
                );
              })()
            ))}

          {/* Failed / Partial Job Logs Inspection */}
          <Card padding="md">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className="h-5 w-5 text-[#9A4D06]"
                  aria-hidden="true"
                />
                <h2 className="text-lg font-bold text-[#161E18]">
                  Failed &amp; Partial Sync Job Logs
                </h2>
              </div>
              <Link
                to="/admin/health"
                className="text-sm font-semibold text-[#0E4D24] hover:underline no-underline"
              >
                {t('admin.sidebar.systemJobs')}
              </Link>
            </div>

            {failedJobs.length === 0 ? (
              <AlertBanner variant="success">
                No failed or partial sync jobs in the recent execution logs.
              </AlertBanner>
            ) : (
              <div className="space-y-2.5">
                {failedJobs.map((job) => (
                  <div
                    key={job.id}
                    className="rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs flex flex-col gap-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#7F1D1D]">
                        {job.job_name}
                      </span>
                      <StatusBadge tone={getJobStatusTone(job.status)}>
                        {job.status}
                      </StatusBadge>
                    </div>
                    <p className="text-[#434E46]">
                      {formatDate(job.started_at, {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      • {t('admin.logs.recordsChecked')}: {job.records_checked}
                    </p>
                    {job.error_message && (
                      <p className="font-medium text-[#991B1B]">
                        {job.error_message}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </AdminLayout>
  );
}

export default AdminDatabasePage;
