import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    helperText,
    error,
    leftIcon,
    rightSlot,
    containerClassName = '',
    className = '',
    id,
    required,
    ...rest
  },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  const describedBy = [
    error ? errorId : null,
    helperText ? helperId : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-semibold text-[#161E18]"
        >
          {label}
          {required && (
            <span className="text-[#B91C1C] ml-1" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className="pointer-events-none absolute left-3.5 inline-flex text-[#59645C]"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={[
            'w-full min-h-[44px] rounded-[10px] border bg-white text-[#161E18] placeholder:text-[#6B7280]',
            'text-base transition-colors duration-150',
            leftIcon ? 'pl-10' : 'pl-3.5',
            rightSlot ? 'pr-11' : 'pr-3.5',
            'py-2.5',
            error
              ? 'border-[#B91C1C] focus:border-[#B91C1C]'
              : 'border-[#CFC8B8] hover:border-[#9CA3AF] focus:border-[#0E4D24]',
            'disabled:bg-[#F5F1E8] disabled:text-[#59645C] disabled:cursor-not-allowed',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...rest}
        />
        {rightSlot && (
          <div className="absolute right-2 inline-flex items-center">
            {rightSlot}
          </div>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-[#991B1B]">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={helperId} className="text-xs text-[#59645C]">
          {helperText}
        </p>
      )}
    </div>
  );
});
