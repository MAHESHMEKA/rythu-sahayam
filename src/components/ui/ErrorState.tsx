import { AlertCircle, RotateCcw } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = 'Unable to load information',
  message,
  onRetry,
  retryLabel = 'Try Again',
  className = '',
}: ErrorStateProps) {
  return (
    <Card
      padding="lg"
      className={`text-center flex flex-col items-center justify-center border-[#FECACA] bg-[#FEF2F2] ${className}`}
      role="alert"
    >
      <div className="h-12 w-12 rounded-full bg-[#FEE2E2] text-[#991B1B] flex items-center justify-center mb-4">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold text-[#7F1D1D]">{title}</h3>
      <p className="mt-2 max-w-md text-sm sm:text-base text-[#991B1B]">
        {message}
      </p>
      {onRetry && (
        <div className="mt-5">
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
          >
            {retryLabel}
          </Button>
        </div>
      )}
    </Card>
  );
}
