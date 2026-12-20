import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import {
  AdminLayout,
  AdminTable,
  getAccountStatusTone,
  type AdminTableColumn,
} from '../../components/admin';
import {
  AlertBanner,
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  Input,
  Select,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../context';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { AccountStatus, AdminUserSummary, UserRole } from '../../types';

const PAGE_SIZE = 10;

const ASSIGNABLE_ROLES: UserRole[] = [
  'farmer',
  'scheme_editor',
  'admin',
  'super_admin',
];

export function AdminUsersPage() {
  const { t, formatDate } = useTranslation();
  const { profile: currentActor, role: currentRole } = useAuth();

  const canManageUsers =
    currentRole === 'admin' || currentRole === 'super_admin';
  const isSuperAdmin = currentRole === 'super_admin';

  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loading, setLoading] = useState(canManageUsers);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | 'all'>('all');
  const [page, setPage] = useState(1);

  const [draftRoles, setDraftRoles] = useState<Record<string, UserRole>>({});
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [statusConfirmTarget, setStatusConfirmTarget] = useState<{
    user: AdminUserSummary;
    nextStatus: AccountStatus;
  } | null>(null);
  const [deleteConfirmTarget, setDeleteConfirmTarget] =
    useState<AdminUserSummary | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const applyUsersList = useCallback((list: AdminUserSummary[]) => {
    setUsers(list);
    const initialDrafts: Record<string, UserRole> = {};
    for (const item of list) {
      initialDrafts[item.profile.id] = item.role;
    }
    setDraftRoles(initialDrafts);
  }, []);

  const loadUsers = useCallback(async () => {
    if (!canManageUsers) return;
    setLoading(true);
    setError(null);
    try {
      const list = await dataProvider.listUsers();
      applyUsersList(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('errors.networkError')
      );
    } finally {
      setLoading(false);
    }
  }, [applyUsersList, canManageUsers, t]);

  useEffect(() => {
    if (!canManageUsers) return;
    let active = true;
    dataProvider
      .listUsers()
      .then((list) => {
        if (!active) return;
        applyUsersList(list);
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
  }, [applyUsersList, canManageUsers, t]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.account_status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        u.profile.display_name.toLowerCase().includes(q) ||
        (u.profile.email ?? '').toLowerCase().includes(q) ||
        (u.profile.phone ?? '').toLowerCase().includes(q) ||
        u.profile.state_code.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedUsers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, safePage]);

  const handleAssignRole = async (target: AdminUserSummary) => {
    const targetId = target.profile.id;
    const nextRole = draftRoles[targetId] ?? target.role;
    if (nextRole === target.role) return;

    setBusyUserId(targetId);
    setFeedback(null);
    try {
      await dataProvider.assignUserRole(targetId, nextRole);
      setFeedback({
        type: 'success',
        message: `${target.profile.display_name}: ${t(`admin.users.roles.${nextRole}`)}`,
      });
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t('errors.unauthorized'),
      });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!statusConfirmTarget) return;
    setConfirmBusy(true);
    setFeedback(null);
    try {
      await dataProvider.setUserAccountStatus(
        statusConfirmTarget.user.profile.id,
        statusConfirmTarget.nextStatus
      );
      setFeedback({
        type: 'success',
        message: `${statusConfirmTarget.user.profile.display_name}: ${t(`admin.users.statuses.${statusConfirmTarget.nextStatus}`)}`,
      });
      setStatusConfirmTarget(null);
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t('errors.unauthorized'),
      });
      setStatusConfirmTarget(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleConfirmDeletion = async () => {
    if (!deleteConfirmTarget) return;
    setConfirmBusy(true);
    setFeedback(null);
    try {
      await dataProvider.initiateUserDeletion(deleteConfirmTarget.profile.id);
      setFeedback({
        type: 'success',
        message: `${deleteConfirmTarget.profile.display_name}: ${t('admin.users.statuses.pending_deletion')}`,
      });
      setDeleteConfirmTarget(null);
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t('errors.unauthorized'),
      });
      setDeleteConfirmTarget(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const columns: AdminTableColumn<AdminUserSummary>[] = [
    {
      key: 'profile',
      header: t('admin.users.displayName'),
      render: (row) => (
        <div className="min-w-[180px]">
          <p className="font-semibold text-[#161E18]">
            {row.profile.display_name}
          </p>
          <p className="text-xs text-[#59645C]">
            {row.profile.state_code}
            {row.profile.district_code ? ` • ${row.profile.district_code}` : ''}
            {row.profile.landholding_category
              ? ` • ${row.profile.landholding_category}`
              : ''}
          </p>
          <p className="text-[11px] text-[#59645C]">
            Joined {formatDate(row.profile.created_at)}
          </p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: `${t('admin.users.email')} / ${t('admin.users.phone')}`,
      render: (row) => (
        <div className="text-xs space-y-1 min-w-[160px]">
          <p className="text-[#161E18] font-medium">
            {row.profile.email || t('common.notAvailable')}
          </p>
          <p className="text-[#434E46]">
            {row.profile.phone || t('common.notAvailable')}
          </p>
          <p className="text-[#59645C] uppercase">
            Lang: {row.profile.preferred_language}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: t('admin.users.accountStatusLabel'),
      render: (row) => (
        <StatusBadge tone={getAccountStatusTone(row.account_status)}>
          {t(`admin.users.statuses.${row.account_status}`)}
        </StatusBadge>
      ),
    },
    {
      key: 'role',
      header: t('admin.users.roleLabel'),
      render: (row) => {
        const isSelf = row.profile.id === currentActor?.id;
        const selectedRole = draftRoles[row.profile.id] ?? row.role;
        const targetLockedForAdmin =
          !isSuperAdmin &&
          (row.role === 'admin' || row.role === 'super_admin');

        return (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-[230px]">
            <Select
              aria-label={`${t('admin.users.roleLabel')} for ${row.profile.display_name}`}
              value={selectedRole}
              disabled={isSelf || targetLockedForAdmin || busyUserId === row.profile.id}
              onChange={(e) =>
                setDraftRoles((prev) => ({
                  ...prev,
                  [row.profile.id]: e.target.value as UserRole,
                }))
              }
              options={ASSIGNABLE_ROLES.map((r) => ({
                value: r,
                label: t(`admin.users.roles.${r}`),
                disabled:
                  !isSuperAdmin && (r === 'admin' || r === 'super_admin'),
              }))}
              className="text-sm py-1.5"
            />
            <Button
              size="sm"
              variant="outline"
              disabled={
                isSelf ||
                targetLockedForAdmin ||
                selectedRole === row.role ||
                busyUserId === row.profile.id
              }
              isLoading={busyUserId === row.profile.id}
              onClick={() => void handleAssignRole(row)}
            >
              {t('admin.users.assignRole')}
            </Button>
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: t('admin.logs.action'),
      align: 'right',
      render: (row) => {
        const isSelf = row.profile.id === currentActor?.id;
        const targetIsSuperAdmin = row.role === 'super_admin';
        const statusActionDisabled =
          isSelf || (targetIsSuperAdmin && !isSuperAdmin);

        return (
          <div className="flex flex-wrap justify-end gap-2 min-w-[180px]">
            {row.account_status === 'active' ? (
              <Button
                size="sm"
                variant="outline"
                disabled={statusActionDisabled}
                title={isSelf ? t('admin.users.cannotSuspendSelf') : undefined}
                leftIcon={<UserX className="h-4 w-4 text-[#991B1B]" aria-hidden="true" />}
                onClick={() =>
                  setStatusConfirmTarget({
                    user: row,
                    nextStatus: 'suspended',
                  })
                }
              >
                {t('admin.users.suspendUser')}
              </Button>
            ) : row.account_status === 'suspended' ? (
              <Button
                size="sm"
                variant="outline"
                disabled={statusActionDisabled}
                leftIcon={<UserCheck className="h-4 w-4 text-[#0E4D24]" aria-hidden="true" />}
                onClick={() =>
                  setStatusConfirmTarget({
                    user: row,
                    nextStatus: 'active',
                  })
                }
              >
                {t('admin.users.activateUser')}
              </Button>
            ) : null}

            {isSuperAdmin &&
              !isSelf &&
              row.account_status !== 'pending_deletion' && (
                <Button
                  size="sm"
                  variant="danger"
                  leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => setDeleteConfirmTarget(row)}
                >
                  {t('admin.users.initiateDeletion')}
                </Button>
              )}
          </div>
        );
      },
    },
  ];

  return (
    <AdminLayout
      title={t('admin.users.title')}
      subtitle={t('admin.users.subtitle')}
    >
      {!canManageUsers ? (
        <AlertBanner
          variant="warning"
          title={t('errors.adminAccessRequiredTitle')}
        >
          Administrator or Super Administrator permissions are required to view
          user profiles and assign roles.
        </AlertBanner>
      ) : error ? (
        <ErrorState
          title={t('common.errorTitle')}
          message={error}
          onRetry={() => void loadUsers()}
          retryLabel={t('common.retry')}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {!isSuperAdmin && (
            <AlertBanner variant="info">
              <span className="inline-flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('admin.users.superAdminOnlyHint')}</span>
              </span>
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

          <Card padding="md">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                label={t('common.search')}
                placeholder="Search name, email, phone, state..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              />

              <Select
                label={t('admin.users.roleLabel')}
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value as UserRole | 'all');
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: t('common.all') },
                  ...ASSIGNABLE_ROLES.map((r) => ({
                    value: r,
                    label: t(`admin.users.roles.${r}`),
                  })),
                ]}
              />

              <Select
                label={t('admin.users.accountStatusLabel')}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as AccountStatus | 'all');
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: t('common.all') },
                  { value: 'active', label: t('admin.users.statuses.active') },
                  {
                    value: 'suspended',
                    label: t('admin.users.statuses.suspended'),
                  },
                  {
                    value: 'pending_deletion',
                    label: t('admin.users.statuses.pending_deletion'),
                  },
                ]}
              />
            </div>
          </Card>

          <AdminTable
            columns={columns}
            data={pagedUsers}
            getRowKey={(row) => row.profile.id}
            caption={t('admin.users.title')}
            isLoading={loading}
            loadingLabel={t('common.loading')}
            emptyTitle={t('common.emptyTitle')}
            emptyDescription={t('common.emptyDescription')}
            page={safePage}
            totalPages={totalPages}
            totalItems={filteredUsers.length}
            previousLabel={t('common.previous')}
            nextLabel={t('common.next')}
            onPageChange={setPage}
          />

          <ConfirmDialog
            isOpen={statusConfirmTarget !== null}
            onClose={() => setStatusConfirmTarget(null)}
            onConfirm={handleConfirmStatusChange}
            isConfirming={confirmBusy}
            variant={
              statusConfirmTarget?.nextStatus === 'suspended'
                ? 'danger'
                : 'primary'
            }
            title={
              statusConfirmTarget?.nextStatus === 'suspended'
                ? t('admin.users.suspendUser')
                : t('admin.users.activateUser')
            }
            message={
              statusConfirmTarget
                ? `Confirm changing account status for "${statusConfirmTarget.user.profile.display_name}" to "${t(`admin.users.statuses.${statusConfirmTarget.nextStatus}`)}"?`
                : ''
            }
            confirmLabel={t('common.confirm')}
            cancelLabel={t('common.cancel')}
          />

          <ConfirmDialog
            isOpen={deleteConfirmTarget !== null}
            onClose={() => setDeleteConfirmTarget(null)}
            onConfirm={handleConfirmDeletion}
            isConfirming={confirmBusy}
            variant="danger"
            title={t('admin.users.initiateDeletion')}
            message={
              deleteConfirmTarget
                ? `Mark "${deleteConfirmTarget.profile.display_name}" (${deleteConfirmTarget.profile.email || deleteConfirmTarget.profile.phone || deleteConfirmTarget.profile.id}) as pending deletion? This action is logged in the immutable audit trail.`
                : ''
            }
            confirmLabel={t('admin.users.initiateDeletion')}
            cancelLabel={t('common.cancel')}
          />
        </div>
      )}
    </AdminLayout>
  );
}

export default AdminUsersPage;
