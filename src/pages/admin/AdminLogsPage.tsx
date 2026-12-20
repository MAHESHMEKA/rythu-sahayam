import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileText, RefreshCw, Search } from 'lucide-react';
import {
  AdminLayout,
  AdminTable,
  formatUnknownValue,
  type AdminTableColumn,
} from '../../components/admin';
import {
  AlertBanner,
  Button,
  Card,
  ErrorState,
  Input,
  Modal,
  Select,
  StatusBadge,
} from '../../components/ui';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { AdminActivityLog, UserRole } from '../../types';

const PAGE_SIZE = 15;

export function AdminLogsPage() {
  const { t, formatDate } = useTranslation();

  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [page, setPage] = useState(1);

  const [selectedLog, setSelectedLog] = useState<AdminActivityLog | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await dataProvider.listAdminActivityLogs(150);
      setLogs(data);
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
      .listAdminActivityLogs(150)
      .then((data) => {
        if (!active) return;
        setLogs(data);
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

  const distinctActions = useMemo(() => {
    const set = new Set<string>();
    for (const log of logs) {
      if (log.action_type) set.add(log.action_type);
    }
    return Array.from(set).sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (roleFilter !== 'all' && log.actor_role !== roleFilter) return false;
      if (actionFilter !== 'all' && log.action_type !== actionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        log.summary.toLowerCase().includes(q) ||
        log.action_type.toLowerCase().includes(q) ||
        log.target_table.toLowerCase().includes(q) ||
        (log.target_id ?? '').toLowerCase().includes(q) ||
        (log.actor_user_id ?? '').toLowerCase().includes(q)
      );
    });
  }, [logs, searchQuery, roleFilter, actionFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedLogs = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, safePage]);

  const columns: AdminTableColumn<AdminActivityLog>[] = [
    {
      key: 'timestamp',
      header: t('admin.logs.timestamp'),
      render: (row) => (
        <span className="text-xs text-[#434E46] whitespace-nowrap">
          {formatDate(row.created_at, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      ),
    },
    {
      key: 'actor',
      header: t('admin.logs.actor'),
      render: (row) => (
        <div className="min-w-[140px]">
          <StatusBadge tone="neutral">
            {t(`admin.users.roles.${row.actor_role}`)}
          </StatusBadge>
          {row.actor_user_id && (
            <p className="mt-1 text-[11px] font-mono text-[#59645C] truncate max-w-[160px]">
              {row.actor_user_id}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'action',
      header: t('admin.logs.action'),
      render: (row) => (
        <StatusBadge tone="info">{row.action_type}</StatusBadge>
      ),
    },
    {
      key: 'target',
      header: t('admin.logs.target'),
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-[#161E18]">{row.target_table}</p>
          {row.target_id && (
            <p className="font-mono text-[11px] text-[#59645C] truncate max-w-[160px]">
              {row.target_id}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'summary',
      header: t('admin.logs.summary'),
      render: (row) => (
        <p className="text-sm text-[#161E18] min-w-[220px]">{row.summary}</p>
      ),
    },
    {
      key: 'details',
      header: t('common.viewDetails'),
      align: 'right',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          leftIcon={<FileText className="h-4 w-4" aria-hidden="true" />}
          onClick={() => setSelectedLog(row)}
        >
          {t('common.viewDetails')}
        </Button>
      ),
    },
  ];

  return (
    <AdminLayout
      title={t('admin.logs.activityTitle')}
      subtitle={t('admin.logs.activitySubtitle')}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadLogs()}
          isLoading={loading}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          {t('common.retry')}
        </Button>
      }
    >
      {error ? (
        <ErrorState
          title={t('common.errorTitle')}
          message={error}
          onRetry={() => void loadLogs()}
          retryLabel={t('common.retry')}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <AlertBanner variant="info">
            {t('admin.logs.activitySubtitle')}
          </AlertBanner>

          <Card padding="md">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                label={t('common.search')}
                placeholder="Search summary, target ID, actor..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              />

              <Select
                label={t('admin.logs.actor')}
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value as UserRole | 'all');
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: t('common.all') },
                  {
                    value: 'scheme_editor',
                    label: t('admin.users.roles.scheme_editor'),
                  },
                  { value: 'admin', label: t('admin.users.roles.admin') },
                  {
                    value: 'super_admin',
                    label: t('admin.users.roles.super_admin'),
                  },
                  { value: 'farmer', label: t('admin.users.roles.farmer') },
                ]}
              />

              <Select
                label={t('admin.logs.action')}
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: t('common.all') },
                  ...distinctActions.map((act) => ({
                    value: act,
                    label: act,
                  })),
                ]}
              />
            </div>
          </Card>

          <AdminTable
            columns={columns}
            data={pagedLogs}
            getRowKey={(row) => row.id}
            caption={t('admin.logs.activityTitle')}
            isLoading={loading}
            loadingLabel={t('common.loading')}
            emptyTitle={t('common.emptyTitle')}
            emptyDescription={t('common.emptyDescription')}
            page={safePage}
            totalPages={totalPages}
            totalItems={filteredLogs.length}
            previousLabel={t('common.previous')}
            nextLabel={t('common.next')}
            onPageChange={setPage}
          />

          <Modal
            isOpen={selectedLog !== null}
            onClose={() => setSelectedLog(null)}
            title={selectedLog?.action_type ?? t('admin.logs.activityTitle')}
            description={selectedLog?.summary}
            size="md"
            footer={
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedLog(null)}
              >
                {t('common.close')}
              </Button>
            }
          >
            {selectedLog && (
              <div className="flex flex-col gap-3 text-sm">
                <div className="grid grid-cols-2 gap-2 text-xs bg-[#FBF9F5] p-3 rounded-[10px] border border-[#EFEAE0]">
                  <div>
                    <span className="font-semibold text-[#59645C]">
                      {t('admin.logs.timestamp')}:{' '}
                    </span>
                    <span>{selectedLog.created_at}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#59645C]">
                      {t('admin.logs.actor')}:{' '}
                    </span>
                    <span>
                      {selectedLog.actor_role} ({selectedLog.actor_user_id ?? 'system'})
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#59645C]">
                      {t('admin.logs.target')}:{' '}
                    </span>
                    <span>
                      {selectedLog.target_table} / {selectedLog.target_id ?? '—'}
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-[#59645C] mb-1">
                    Audit Metadata
                  </p>
                  <pre className="p-3 rounded-[10px] bg-[#161E18] text-[#F5F1E8] text-xs overflow-x-auto">
                    {formatUnknownValue(selectedLog.metadata)}
                  </pre>
                </div>
              </div>
            )}
          </Modal>
        </div>
      )}
    </AdminLayout>
  );
}

export default AdminLogsPage;
