import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, Check, Trash2 } from 'lucide-react';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Spinner,
  StatusBadge,
} from '../../components/ui';
import { useTranslation } from '../../localization';
import { dataProvider } from '../../services';
import type { SavedSchemeRecord, Scheme } from '../../types';

interface SavedItem {
  record: SavedSchemeRecord;
  scheme: Scheme;
}

export function SavedSchemesPage() {
  const { t, formatDate, getSchemeText } = useTranslation();

  const [items, setItems] = useState<SavedItem[]>([]);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [savedToastId, setSavedToastId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    dataProvider
      .getSavedSchemesWithDetails()
      .then((data) => {
        if (!active) return;
        setItems(data);
        const initialNotes: Record<string, string> = {};
        for (const item of data) {
          initialNotes[item.scheme.id] = item.record.notes ?? '';
        }
        setNotesById(initialNotes);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : t('errors.networkError')
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadNonce, t]);

  const handleSaveNote = async (schemeId: string) => {
    setSavingNoteId(schemeId);
    try {
      await dataProvider.saveScheme(schemeId, notesById[schemeId] ?? '');
      setSavedToastId(schemeId);
      window.setTimeout(() => {
        setSavedToastId((curr) => (curr === schemeId ? null : curr));
      }, 2500);
    } finally {
      setSavingNoteId(null);
    }
  };

  const handleRemove = async (schemeId: string) => {
    setRemovingId(schemeId);
    try {
      await dataProvider.unsaveScheme(schemeId);
      setItems((prev) => prev.filter((item) => item.scheme.id !== schemeId));
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <section className="rs-container py-8 sm:py-12 space-y-6">
      <div className="pb-6 border-b border-[#E5E0D5]">
        <h1 className="text-2xl sm:text-4xl font-extrabold text-[#161E18] font-display">
          {t('user.savedSchemesTitle')}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#434E46]">
          {t('user.savedSchemesSubtitle')}
        </p>
      </div>

      {isLoading ? (
        <div className="py-12 flex justify-center">
          <Spinner size="md" label={t('common.loading')} />
        </div>
      ) : error ? (
        <ErrorState
          title={t('common.errorTitle')}
          message={error}
          onRetry={handleRetry}
          retryLabel={t('common.retry')}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" aria-hidden="true" />}
          title={t('user.noSavedSchemesTitle')}
          description={t('user.noSavedSchemesDescription')}
          action={
            <Link
              to="/schemes"
              className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#0E4D24] text-white font-semibold inline-flex items-center gap-2 hover:bg-[#092E16]"
            >
              <span>{t('nav.exploreSchemes')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {items.map(({ record, scheme }) => {
            const text = getSchemeText(scheme);
            return (
              <Card key={record.id} padding="lg">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge governmentType={scheme.government_type}>
                        {t(`status.${scheme.government_type}`)}
                      </StatusBadge>
                      <StatusBadge
                        applicationStatus={scheme.application_status}
                      >
                        {t(`status.${scheme.application_status}`)}
                      </StatusBadge>
                      <span className="text-xs text-[#59645C]">
                        {formatDate(record.created_at)}
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-[#161E18] font-display">
                      <Link
                        to={`/schemes/${scheme.slug}`}
                        className="hover:text-[#0E4D24] hover:underline"
                      >
                        {text.title}
                      </Link>
                    </h2>

                    <p className="text-sm text-[#434E46]">
                      {text.shortDescription}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Link
                      to={`/schemes/${scheme.slug}`}
                      className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#0E4D24] hover:bg-[#092E16] text-white text-sm font-semibold inline-flex items-center gap-1.5"
                    >
                      <span>{t('common.viewDetails')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>

                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={removingId === scheme.id}
                      onClick={() => void handleRemove(scheme.id)}
                      leftIcon={
                        <Trash2
                          className="h-4 w-4 text-[#991B1B]"
                          aria-hidden="true"
                        />
                      }
                    >
                      {t('user.removeBookmark')}
                    </Button>
                  </div>
                </div>

                {/* Personal Checklist Note */}
                <div className="mt-5 pt-4 border-t border-[#EFEAE0]">
                  <label
                    htmlFor={`note-${scheme.id}`}
                    className="block text-sm font-semibold text-[#161E18] mb-1.5"
                  >
                    {t('user.personalNoteLabel')}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                    <textarea
                      id={`note-${scheme.id}`}
                      rows={2}
                      value={notesById[scheme.id] ?? ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({
                          ...prev,
                          [scheme.id]: e.target.value,
                        }))
                      }
                      placeholder={t('user.personalNotePlaceholder')}
                      className="flex-1 rounded-[10px] border border-[#CFC8B8] bg-white px-3.5 py-2.5 text-sm text-[#161E18] placeholder:text-[#6B7280] focus:border-[#0E4D24]"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={savingNoteId === scheme.id}
                      onClick={() => void handleSaveNote(scheme.id)}
                      leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
                    >
                      {t('user.saveNoteButton')}
                    </Button>
                  </div>

                  {savedToastId === scheme.id && (
                    <div className="mt-2">
                      <AlertBanner variant="success">
                        {t('user.noteSavedToast')}
                      </AlertBanner>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default SavedSchemesPage;
