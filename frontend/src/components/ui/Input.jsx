import { forwardRef, useId } from 'react';

const Input = forwardRef(function Input(
  { label, error, type = 'text', icon: Icon, className = '', id, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className="w-full space-y-2">
      {label && (
        <label htmlFor={inputId} className="block text-[13px] font-medium text-ink-soft">
          {label}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink-subtle">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
        <input
          id={inputId}
          ref={ref}
          type={type}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`block h-11 w-full rounded-lg bg-ink/[0.045] px-3.5 text-[14px] text-ink outline-none transition-colors duration-150 placeholder:text-ink-faint hover:bg-ink/[0.07] focus:bg-ink/[0.07] focus-visible:ring-2 focus-visible:ring-ink/25 ${
            Icon ? 'pl-10' : ''
          } ${error ? 'ring-1 ring-danger/60' : ''} ${className}`}
          {...props}
        />
      </div>

      {error && (
        <p id={`${inputId}-error`} role="alert" className="text-[12px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
});

export default Input;