import type { ReactNode } from 'react';
import { Sprout } from 'lucide-react';
import { Card } from './Card';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <Card
      padding="lg"
      className={`text-center flex flex-col items-center justify-center ${className}`}
    >
      <div className="h-12 w-12 rounded-full bg-[#EEFBF3] text-[#0E4D24] flex items-center justify-center mb-4">
        {icon ?? <Sprout className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h3 className="text-lg font-bold text-[#161E18]">{title}</h3>
      {description && (
        <p className="mt-2 max-w-md text-sm sm:text-base text-[#434E46]">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}
