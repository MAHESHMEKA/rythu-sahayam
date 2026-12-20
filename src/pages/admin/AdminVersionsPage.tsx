import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, History, RefreshCw } from 'lucide-react';
import {
  AdminLayout,
  AdminTable,
  formatUnknownValue,
  type AdminTableColumn,
} from '../../components/admin';
import {
  Button,
  Card,
  ErrorState,
  Modal,
  Select,
  StatusBadge,
} from '../../components/ui';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { Scheme, SchemeVersion } from '../../types';

const PAGE_SIZE = 15;

export function AdminVersionsPage() {
  const { t, formatDate } = useTranslation();

  const [selectedSchemeId, setSelectedSchemeId] = useState<string>('all');
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [versions, setVersions] = useState<SchemeVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const [inspectedVersion, setInspectedVersion] =
    useState<SchemeVersion | null>(null);

  const fetchVersionsData = useCallback(async () => {
    const [schemeRes, versionList] = await Promise.all([
      dataProvider.listSchemes({
        includeDrafts: true,
        page: 1,
        pageSize: 200,
      }),
      dataProvider.listSchemeVersions(
        selectedSchemeId === 'all' ? undefined : selectedSchemeId
      ),
    ]);
    return { schemeRes, versionList };
  }, [selectedSchemeId]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { schemeRes, versionList } = await fetchVersionsData();
      setSchemes(schemeRes.items);
      setVersions(versionList);
      setPage(1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('errors.networkError')
      );
    } finally {
      setLoading(false);
    }
  }, [fetchVersionsData, t]);

  useEffect(() => {
    let active = true;
    fetchVersionsData()
      .then(({ schemeRes, versionList }) => {
        if (!active) return;
        setSchemes(schemeRes.items);
        setVersions(versionList);
        setPage(1);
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
  }, [fetchVersionsData, t]);

  const schemeNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of schemes) {
      map.set(s.id, s.display_name || s.official_name);
    }
    return map;
  }, [schemes]);

  const totalPages = Math.max(1, Math.ceil(versions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedVersions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return versions.slice(start, start + PAGE_SIZE);
  }, [versions, safePage]);

  const previousVersionForInspected = useMemo(() => {
    if (!inspectedVersion) return null;
    const candidates = versions.filter(
      (v) =>
        v.scheme_id === inspectedVersion.scheme_id &&
        v.version_number < inspectedVersion.version_number
    );
    if (candidates.length === 0) return null;
    return [...candidates].sort(
      (a, b) => b.version_number - a.version_number
    )[0];
  }, [inspectedVersion, versions]);

  const snapshotDiffRows = useMemo(() => {
    if (!inspectedVersion) return [];
    const currentSnap = inspectedVersion.snapshot;
    const prevSnap = previousVersionForInspected?.snapshot ?? {};
    const keys = Array.from(
      new Set([...Object.keys(prevSnap), ...Object.keys(currentSnap)])
    ).sort();
    return keys.map((key) => {
      const prevVal = formatUnknownValue(prevSnap[key]);
      const currVal = formatUnknownValue(currentSnap[key]);
      return {
        key,
        prevVal,
        currVal,
        changed: previousVersionForInspected !== null && prevVal !== currVal,
      };
    });
  }, [inspectedVersion, previousVersionForInspected]);

  const columns: AdminTableColumn<SchemeVersion>[] = [
    {
      key: 'scheme',
      header: t('admin.schemes.fields.displayName'),
      render: (row) => (
        <div className="min-w-[180px]">
          <p className="font-semibold text-[#161E18]">
            {schemeNameMap.get(row.scheme_id) ?? row.scheme_id}
          </p>
          <p className="text-[11px] font-mono text-[#59645C]">{row.scheme_id}</p>
        </div>
      ),
    },
    {
      key: 'version',
      header: t('admin.versions.versionNumber'),
      render: (row) => (
        <StatusBadge tone="info">v{row.version_number}</StatusBadge>
      ),
    },
    {
      key: 'summary',
      header: t('admin.versions.changeSummary'),
      render: (row) => (
        <p className="text-sm text-[#161E18] min-w-[220px]">
          {row.change_summary}
        </p>
      ),
    },
    {
      key: 'changedBy',
      header: t('admin.versions.changedBy'),
      render: (row) => (
        <span className="text-xs font-mono text-[#434E46]">
          {row.changed_by || 'system'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: t('admin.versions.createdAt'),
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
      key: 'inspect',
      header: t('admin.versions.viewSnapshot'),
      align: 'right',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          leftIcon={<Eye className="h-4 w-4" aria-hidden="true" />}
          onClick={() => setInspectedVersion(row)}
        >
          {t('admin.versions.viewSnapshot')}
        </Button>
      ),
    },
  ];

  return (
    <AdminLayout
      title={t('admin.versions.title')}
      subtitle={t('admin.versions.subtitle')}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadData()}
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
          onRetry={() => void loadData()}
          retryLabel={t('common.retry')}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <Card padding="md">
            <div className="max-w-md">
              <Select
                label={t('common.filter')}
                value={selectedSchemeId}
                onChange={(e) => setSelectedSchemeId(e.target.value)}
                options={[
                  { value: 'all', label: t('common.all') },
                  ...schemes.map((s) => ({
                    value: s.id,
                    label: s.display_name || s.official_name,
                  })),
                ]}
              />
            </div>
          </Card>

          <AdminTable
            columns={columns}
            data={pagedVersions}
            getRowKey={(row) => row.id}
            caption={t('admin.versions.title')}
            isLoading={loading}
            loadingLabel={t('common.loading')}
            emptyTitle={t('admin.versions.emptyVersions')}
            page={safePage}
            totalPages={totalPages}
            totalItems={versions.length}
            previousLabel={t('common.previous')}
            nextLabel={t('common.next')}
            onPageChange={setPage}
          />

          <Modal
            isOpen={inspectedVersion !== null}
            onClose={() => setInspectedVersion(null)}
            title={
              inspectedVersion
                ? `${schemeNameMap.get(inspectedVersion.scheme_id) ?? inspectedVersion.scheme_id} — v${inspectedVersion.version_number}`
                : t('admin.versions.viewSnapshot')
            }
            description={inspectedVersion?.change_summary}
            size="lg"
            footer={
              <Button
                variant="outline"
                size="sm"
                onClick={() => setInspectedVersion(null)}
              >
                {t('common.close')}
              </Button>
            }
          >
            {inspectedVersion && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#434E46]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#161E18]">
                    <History className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />
                    {t('admin.versions.createdAt')}:{' '}
                    {formatDate(inspectedVersion.created_at, {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {previousVersionForInspected && (
                    <StatusBadge tone="info">
                      Comparing against v{previousVersionForInspected.version_number}
                    </StatusBadge>
                  )}
                </div>

                {/* Snapshot Key Comparison */}
                <div className="border border-[#E5E0D5] rounded-[12px] overflow-hidden">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-[#F5F1E8] border-b border-[#E5E0D5]">
                      <tr>
                        <th scope="col" className="px-3 py-2 text-left font-bold text-[#434E46]">
                          Field
                        </th>
                        {previousVersionForInspected && (
                          <th scope="col" className="px-3 py-2 text-left font-bold text-[#434E46]">
                            v{previousVersionForInspected.version_number}
                          </th>
                        )}
                        <th scope="col" className="px-3 py-2 text-left font-bold text-[#434E46]">
                          v{inspectedVersion.version_number}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {snapshotDiffRows.map((row) => (
                        <tr
                          key={row.key}
                          className={row.changed ? 'bg-[#FEF3C7]/40' : 'bg-white'}
                        >
                          <td className="px-3 py-2 font-mono font-semibold text-[#161E18] align-top">
                            {row.key}
                            {row.changed && (
                              <span className="ml-1.5 text-[10px] font-sans uppercase text-[#854D0E] font-bold">
                                (changed)
                              </span>
                            )}
                          </td>
                          {previousVersionForInspected && (
                            <td className="px-3 py-2 font-mono text-[#59645C] align-top whitespace-pre-wrap break-all">
                              {row.prevVal}
                            </td>
                          )}
                          <td className="px-3 py-2 font-mono text-[#161E18] align-top whitespace-pre-wrap break-all">
                            {row.currVal}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-[#59645C] mb-1">
                    Raw Snapshot Payload
                  </p>
                  <pre className="p-3 rounded-[10px] bg-[#161E18] text-[#F5F1E8] text-xs overflow-x-auto">
                    {formatUnknownValue(inspectedVersion.snapshot)}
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

export default AdminVersionsPage;
