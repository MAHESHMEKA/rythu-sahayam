import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  GitPullRequest,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import {
  AdminLayout,
  formatUnknownValue,
  getUpdateStatusTone,
} from '../../components/admin';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Select,
  Spinner,
  StatusBadge,
} from '../../components/ui';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { PendingUpdate, UpdateReviewStatus } from '../../types';

export function AdminUpdatesPage() {
  const { t, formatDate } = useTranslation();

  const [statusFilter, setStatusFilter] = useState<UpdateReviewStatus | 'all'>(
    'all'
  );
  const [updates, setUpdates] = useState<PendingUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const applyUpdatesList = useCallback((list: PendingUpdate[]) => {
    setUpdates(list);
    const initialNotes: Record<string, string> = {};
    for (const item of list) {
      if (item.reviewer_notes) {
        initialNotes[item.id] = item.reviewer_notes;
      }
    }
    setNotesById((prev) => ({ ...initialNotes, ...prev }));
  }, []);

  const loadUpdates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await dataProvider.listPendingUpdates(statusFilter);
      applyUpdatesList(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('errors.networkError')
      );
    } finally {
      setLoading(false);
    }
  }, [applyUpdatesList, statusFilter, t]);

  useEffect(() => {
    let active = true;
    dataProvider
      .listPendingUpdates(statusFilter)
      .then((list) => {
        if (!active) return;
        applyUpdatesList(list);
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
  }, [applyUpdatesList, statusFilter, t]);

  const handleDecision = async (
    updateItem: PendingUpdate,
    decision: 'approved' | 'rejected' | 'needs_verification'
  ) => {
    setBusyId(updateItem.id);
    setFeedback(null);
    try {
      const notes = notesById[updateItem.id]?.trim() || undefined;
      await dataProvider.reviewPendingUpdate(updateItem.id, decision, notes);
      setFeedback({
        type: 'success',
        message: `Update "${updateItem.detected_update?.field_name ?? updateItem.id}" marked as ${decision}.`,
      });
      await loadUpdates();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t('errors.unauthorized'),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout
      title={t('admin.pendingUpdates.title')}
      subtitle={t('admin.pendingUpdates.subtitle')}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadUpdates()}
          isLoading={loading}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          {t('common.retry')}
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        {feedback && (
          <AlertBanner
            variant={feedback.type}
            onDismiss={() => setFeedback(null)}
          >
            {feedback.message}
          </AlertBanner>
        )}

        <Card padding="md">
          <div className="max-w-xs">
            <Select
              label={t('common.filter')}
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as UpdateReviewStatus | 'all')
              }
              options={[
                { value: 'all', label: t('admin.pendingUpdates.filterAll') },
                {
                  value: 'pending',
                  label: t('admin.pendingUpdates.filterPending'),
                },
                {
                  value: 'needs_verification',
                  label: t('admin.pendingUpdates.filterNeedsVerification'),
                },
                {
                  value: 'approved',
                  label: t('admin.pendingUpdates.filterApproved'),
                },
                {
                  value: 'rejected',
                  label: t('admin.pendingUpdates.filterRejected'),
                },
              ]}
            />
          </div>
        </Card>

        {loading ? (
          <Card padding="lg" className="flex justify-center py-16">
            <Spinner size="lg" label={t('common.loading')} />
          </Card>
        ) : error ? (
          <ErrorState
            title={t('common.errorTitle')}
            message={error}
            onRetry={() => void loadUpdates()}
            retryLabel={t('common.retry')}
          />
        ) : updates.length === 0 ? (
          <EmptyState
            icon={<GitPullRequest className="h-6 w-6" />}
            title={t('admin.pendingUpdates.emptyQueue')}
            description={t('common.emptyDescription')}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {updates.map((item) => {
              const detected = item.detected_update;
              const confidencePct = detected
                ? Math.round(detected.confidence_score * 100)
                : null;

              return (
                <Card key={item.id} padding="md" className="flex flex-col gap-4">
                  {/* Top Badges & Title */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <StatusBadge tone={getUpdateStatusTone(item.status)}>
                          {item.status.replace('_', ' ')}
                        </StatusBadge>
                        <StatusBadge
                          tone={
                            item.priority === 'critical' ||
                            item.priority === 'high'
                              ? 'danger'
                              : 'info'
                          }
                        >
                          Priority: {item.priority}
                        </StatusBadge>
                        {detected?.is_material_change && (
                          <StatusBadge tone="amber">
                            {t('admin.pendingUpdates.materialChange')}
                          </StatusBadge>
                        )}
                        {detected && (
                          <StatusBadge
                            tone={
                              detected.recommendation ===
                              'auto_publish_eligible'
                                ? 'open'
                                : 'warning'
                            }
                          >
                            {detected.recommendation === 'auto_publish_eligible'
                              ? t('admin.pendingUpdates.autoEligible')
                              : t('admin.pendingUpdates.adminRequired')}
                          </StatusBadge>
                        )}
                        {confidencePct !== null && (
                          <StatusBadge tone="neutral">
                            {t('admin.pendingUpdates.confidenceScore')}:{' '}
                            {confidencePct}%
                          </StatusBadge>
                        )}
                      </div>
                      <h2 className="text-lg font-bold text-[#161E18]">
                        {detected?.scheme_title ||
                          detected?.scheme_id ||
                          item.detected_update_id}
                      </h2>
                      {detected && (
                        <p className="text-sm text-[#434E46] mt-0.5">
                          <span className="font-semibold">
                            {t('admin.pendingUpdates.fieldLabel')}:{' '}
                          </span>
                          <code className="px-1.5 py-0.5 rounded bg-[#F5F1E8] text-xs font-mono">
                            {detected.field_name}
                          </code>
                          {detected.diff_summary ? ` — ${detected.diff_summary}` : ''}
                        </p>
                      )}
                    </div>

                    <div className="text-xs text-[#59645C] shrink-0 space-y-1">
                      {detected?.detected_at && (
                        <p>
                          <span className="font-semibold">
                            {t('admin.pendingUpdates.detectedAt')}:{' '}
                          </span>
                          {formatDate(detected.detected_at, {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                      {detected?.source_published_at && (
                        <p>
                          <span className="font-semibold">
                            {t('schemeDetail.publishedOnLabel')}:{' '}
                          </span>
                          {formatDate(detected.source_published_at)}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Side-by-side Previous vs New Value */}
                  {detected && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] p-3.5">
                        <p className="text-xs font-bold uppercase tracking-wide text-[#991B1B] mb-1.5">
                          {t('admin.pendingUpdates.previousValue')}
                        </p>
                        <pre className="text-xs sm:text-sm text-[#161E18] whitespace-pre-wrap break-words font-mono">
                          {formatUnknownValue(detected.previous_value)}
                        </pre>
                      </div>
                      <div className="rounded-[12px] border border-[#BBF7D0] bg-[#EEFBF3] p-3.5">
                        <p className="text-xs font-bold uppercase tracking-wide text-[#14532D] mb-1.5">
                          {t('admin.pendingUpdates.newValue')}
                        </p>
                        <pre className="text-xs sm:text-sm text-[#161E18] whitespace-pre-wrap break-words font-mono">
                          {formatUnknownValue(detected.new_value)}
                        </pre>
                      </div>
                    </div>
                  )}

                  {/* Source Evidence Link */}
                  {detected?.source_url && (
                    <div className="flex flex-wrap items-center gap-3 text-xs bg-[#FBF9F5] border border-[#EFEAE0] rounded-[10px] px-3.5 py-2.5">
                      <span className="font-semibold text-[#161E18]">
                        {detected.source_name || t('admin.pendingUpdates.sourceLink')}:
                      </span>
                      <a
                        href={detected.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0E4D24] font-semibold hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{detected.source_url}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  {/* Reviewer Notes & Action Controls */}
                  <div className="pt-2 border-t border-[#EFEAE0] flex flex-col gap-3">
                    <div>
                      <label
                        htmlFor={`notes-${item.id}`}
                        className="block text-xs font-semibold text-[#161E18] mb-1"
                      >
                        {t('admin.pendingUpdates.reviewerNotes')}
                      </label>
                      <textarea
                        id={`notes-${item.id}`}
                        rows={2}
                        value={notesById[item.id] ?? ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        placeholder="Add verification notes or circular reference number..."
                        className="w-full rounded-[10px] border border-[#CFC8B8] bg-white px-3 py-2 text-sm text-[#161E18] focus:border-[#0E4D24]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-[#59645C]">
                        {item.decided_at && (
                          <span>
                            Decided{' '}
                            {formatDate(item.decided_at, {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          isLoading={busyId === item.id}
                          leftIcon={
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          }
                          onClick={() => void handleDecision(item, 'approved')}
                        >
                          {t('admin.pendingUpdates.approveButton')}
                        </Button>
                        <Button
                          size="sm"
                          variant="amber"
                          isLoading={busyId === item.id}
                          leftIcon={<Flag className="h-4 w-4" aria-hidden="true" />}
                          onClick={() =>
                            void handleDecision(item, 'needs_verification')
                          }
                        >
                          {t('admin.pendingUpdates.markVerifyButton')}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          isLoading={busyId === item.id}
                          leftIcon={
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                          }
                          onClick={() => void handleDecision(item, 'rejected')}
                        >
                          {t('admin.pendingUpdates.rejectButton')}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default AdminUpdatesPage;
