import type { HTMLAttributes, ReactNode } from 'react';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';
export type CardVariant = 'default' | 'subtle' | 'emergency';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
  variant?: CardVariant;
  interactive?: boolean;
  children: ReactNode;
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: 'bg-white border border-[#E5E0D5]',
  subtle: 'bg-[#F5F1E8] border border-[#E5E0D5]',
  emergency: 'bg-[#FDF6D3] border border-[#E6C775]',
};

export function Card({
  padding = 'md',
  variant = 'default',
  interactive = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        'rounded-[14px] shadow-[0_2px_6px_rgba(22,30,24,0.05)]',
        VARIANT_CLASSES[variant],
        PADDING_CLASSES[padding],
        interactive
          ? 'transition-all duration-150 hover:border-[#B6C7B9] hover:shadow-[0_6px_18px_rgba(22,30,24,0.08)]'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={`mb-3 ${className}`}>{children}</div>;
}

export function CardContent({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={className}>{children}</div>;
}

export function CardFooter({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`mt-4 pt-4 border-t border-[#EFEAE0] ${className}`}>
      {children}
    </div>
  );
}
