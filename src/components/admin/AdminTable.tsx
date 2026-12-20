import type { ReactNode } from 'react';
import { Card, EmptyState, Pagination, Spinner } from '../ui';

export interface AdminTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  align?: 'left' | 'center' | 'right';
  headerClassName?: string;
  cellClassName?: string;
}

export interface AdminTableProps<T> {
  columns: AdminTableColumn<T>[];
  data: T[];
  getRowKey: (row: T, index: number) => string;
  caption?: string;
  isLoading?: boolean;
  loadingLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  page?: number;
  totalPages?: number;
  totalItems?: number;
  previousLabel?: string;
  nextLabel?: string;
  onPageChange?: (nextPage: number) => void;
  onRowClick?: (row: T) => void;
  className?: string;
}

const ALIGN_CLASSES: Record<'left' | 'center' | 'right', string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export function AdminTable<T>({
  columns,
  data,
  getRowKey,
  caption,
  isLoading = false,
  loadingLabel = 'Loading records...',
  emptyTitle = 'No matching records found',
  emptyDescription,
  emptyAction,
  page = 1,
  totalPages = 1,
  totalItems,
  previousLabel = 'Previous',
  nextLabel = 'Next',
  onPageChange,
  onRowClick,
  className = '',
}: AdminTableProps<T>) {
  if (isLoading) {
    return (
      <Card padding="lg" className={`flex justify-center py-12 ${className}`}>
        <Spinner size="md" label={loadingLabel} />
      </Card>
    );
  }

  if (data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        className={className}
      />
    );
  }

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            {caption && (
              <caption className="sr-only">{caption}</caption>
            )}
            <thead className="bg-[#F5F1E8] border-b border-[#E5E0D5]">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={[
                      'px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#434E46] whitespace-nowrap',
                      ALIGN_CLASSES[col.align ?? 'left'],
                      col.headerClassName ?? '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0] bg-white">
              {data.map((row, rowIndex) => (
                <tr
                  key={getRowKey(row, rowIndex)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={[
                    'transition-colors hover:bg-[#FBF9F5]',
                    onRowClick ? 'cursor-pointer' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={[
                        'px-4 py-3.5 text-[#161E18] align-top',
                        ALIGN_CLASSES[col.align ?? 'left'],
                        col.cellClassName ?? '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {(totalPages > 1 || totalItems !== undefined) && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {totalItems !== undefined ? (
            <p className="text-xs font-medium text-[#59645C]">
              Showing {data.length} of {totalItems} record(s)
              {totalPages > 1 ? ` • Page ${page} of ${totalPages}` : ''}
            </p>
          ) : (
            <span />
          )}
          {onPageChange && totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={onPageChange}
              previousLabel={previousLabel}
              nextLabel={nextLabel}
            />
          )}
        </div>
      )}
    </div>
  );
}
