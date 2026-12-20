import { Check } from 'lucide-react';

export interface StepItem {
  id: string;
  label: string;
  description?: string;
}

export interface StepProgressProps {
  steps: StepItem[];
  currentStepIndex: number;
  onStepClick?: (index: number) => void;
  className?: string;
}

export function StepProgress({
  steps,
  currentStepIndex,
  onStepClick,
  className = '',
}: StepProgressProps) {
  const gridColsClass =
    steps.length >= 4
      ? 'grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-3';

  return (
    <nav aria-label="Progress steps" className={className}>
      <ol className={`grid ${gridColsClass} gap-2 sm:gap-3`}>
        {steps.map((step, index) => {
          const isCompleted = index < currentStepIndex;
          const isCurrent = index === currentStepIndex;
          const canClick = Boolean(onStepClick) && index <= currentStepIndex;

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? 'step' : undefined}
              className={[
                'rounded-[12px] border p-2.5 sm:p-3.5 flex items-center sm:items-start gap-2.5 sm:gap-3 transition-colors',
                isCurrent
                  ? 'border-[#0E4D24] bg-[#EEFBF3]'
                  : isCompleted
                    ? 'border-[#BBF7D0] bg-white'
                    : 'border-[#E5E0D5] bg-white opacity-80',
              ].join(' ')}
            >
              <button
                type="button"
                disabled={!canClick}
                onClick={() => canClick && onStepClick?.(index)}
                className={[
                  'min-h-[36px] min-w-[36px] sm:min-h-[42px] sm:min-w-[42px] rounded-full flex items-center justify-center text-xs sm:text-sm font-bold shrink-0',
                  isCompleted
                    ? 'bg-[#0E4D24] text-white'
                    : isCurrent
                      ? 'bg-[#E6A817] text-[#161E18]'
                      : 'bg-[#EFEAE0] text-[#434E46]',
                  canClick ? 'cursor-pointer' : 'cursor-default',
                ].join(' ')}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </button>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#161E18] leading-snug">
                  {step.label}
                </p>
                {step.description && (
                  <p className="mt-0.5 text-xs text-[#59645C] hidden sm:block">
                    {step.description}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
