import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  previousLabel?: string;
  nextLabel?: string;
  className?: string;
}

function buildPageItems(page: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const items: Array<number | 'ellipsis'> = [1];
  const leftSibling = Math.max(2, page - 1);
  const rightSibling = Math.min(totalPages - 1, page + 1);

  if (leftSibling > 2) {
    items.push('ellipsis');
  }

  for (let i = leftSibling; i <= rightSibling; i += 1) {
    items.push(i);
  }

  if (rightSibling < totalPages - 1) {
    items.push('ellipsis');
  }

  items.push(totalPages);
  return items;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  previousLabel = 'Previous',
  nextLabel = 'Next',
  className = '',
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pageItems = buildPageItems(page, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 ${className}`}
    >
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label={previousLabel}
        className="min-h-[44px] px-3 sm:px-3.5 inline-flex items-center gap-1.5 rounded-[10px] border border-[#CFC8B8] bg-white text-sm font-semibold text-[#161E18] hover:bg-[#F5F1E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4D24]/30 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">{previousLabel}</span>
      </button>

      {pageItems.map((item, idx) => {
        if (item === 'ellipsis') {
          return (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="min-h-[44px] min-w-[32px] inline-flex items-center justify-center text-sm font-semibold text-[#59645C] select-none"
            >
              …
            </span>
          );
        }

        const isCurrent = item === page;
        return (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            aria-current={isCurrent ? 'page' : undefined}
            className={[
              'min-h-[44px] min-w-[44px] px-3 rounded-[10px] text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4D24]/30',
              isCurrent
                ? 'bg-[#0E4D24] text-white border border-[#0E4D24] shadow-xs'
                : 'bg-white text-[#161E18] border border-[#CFC8B8] hover:bg-[#F5F1E8]',
            ].join(' ')}
          >
            {item}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        aria-label={nextLabel}
        className="min-h-[44px] px-3 sm:px-3.5 inline-flex items-center gap-1.5 rounded-[10px] border border-[#CFC8B8] bg-white text-sm font-semibold text-[#161E18] hover:bg-[#F5F1E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4D24]/30 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
      >
        <span className="hidden sm:inline">{nextLabel}</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
