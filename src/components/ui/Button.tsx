import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'amber'
  | 'emergency'
  | 'outline'
  | 'ghost'
  | 'danger';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#0E4D24] text-white hover:bg-[#092E16] active:bg-[#072411] border border-transparent shadow-xs',
  amber:
    'bg-[#E6A817] text-[#161E18] hover:bg-[#D4980E] active:bg-[#C2850C] border border-transparent font-semibold shadow-xs',
  emergency:
    'bg-[#9A4D06] text-white hover:bg-[#7C3C04] active:bg-[#663103] border border-transparent shadow-xs',
  outline:
    'bg-white text-[#161E18] hover:bg-[#F5F1E8] active:bg-[#EDE8DC] border border-[#CFC8B8] shadow-xs',
  ghost:
    'bg-transparent text-[#0E4D24] hover:bg-[#EEFBF3] active:bg-[#DCFCE7] border border-transparent',
  danger:
    'bg-[#B91C1C] text-white hover:bg-[#991B1B] active:bg-[#7F1D1D] border border-transparent shadow-xs',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-3.5 py-2 text-sm rounded-[8px]',
  md: 'min-h-[44px] px-5 py-2.5 text-sm sm:text-base rounded-[10px]',
  lg: 'min-h-[48px] px-6 py-3 text-base rounded-[10px]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      disabled,
      className = '',
      children,
      type = 'button',
      ...rest
    },
    ref
  ) {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        className={[
          'inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 cursor-pointer select-none',
          'disabled:opacity-60 disabled:cursor-not-allowed',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          fullWidth ? 'w-full' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && (
          <span className="shrink-0 inline-flex">{rightIcon}</span>
        )}
      </button>
    );
  }
);
