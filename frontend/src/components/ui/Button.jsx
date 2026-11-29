import { forwardRef } from 'react';
import { CircleNotch } from '@phosphor-icons/react';

const variants = {
  primary: 'bg-cta text-cta-text hover:bg-cta/85',
  secondary: 'bg-ink/[0.07] text-ink hover:bg-ink/[0.12]',
  outline: 'bg-transparent text-ink ring-1 ring-inset ring-ink/15 hover:bg-ink/[0.05]',
  ghost: 'bg-transparent text-ink-muted hover:bg-ink/[0.06] hover:text-ink',
  danger: 'bg-danger-solid text-white hover:bg-danger-solid/90',
};

const sizes = {
  sm: 'h-8 px-3.5 text-xs',
  md: 'h-10 px-5 text-sm',
  lg: 'h-11 px-6 text-[15px]',
};

const Button = forwardRef(function Button(
  { className = '', variant = 'primary', size = 'md', isLoading = false, disabled = false, children, type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={`inline-flex select-none items-center justify-center rounded-full font-medium transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {isLoading && (
        <CircleNotch size={16} weight="bold" aria-hidden="true" className="mr-2 motion-safe:animate-spin" />
      )}
      {children}
    </button>
  );
});

export default Button;