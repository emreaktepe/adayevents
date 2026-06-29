import React from 'react';
import { cn } from '../../lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'link';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles = 'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none';

    const variants = {
      primary: 'bg-aday-blue hover:bg-aday-blue-dark text-white focus-visible:ring-aday-blue/50 hover:-translate-y-0.5 active:translate-y-0',
      secondary: 'bg-aday-red hover:bg-secondary-700 text-white focus-visible:ring-aday-red/50 hover:-translate-y-0.5 active:translate-y-0',
      outline: 'border border-aday-ink/15 bg-white hover:bg-aday-cream text-aday-ink focus-visible:ring-aday-ink/20 hover:-translate-y-0.5 active:translate-y-0',
      ghost: 'hover:bg-aday-cream text-aday-ink focus-visible:ring-aday-ink/20',
      link: 'text-aday-blue hover:underline focus-visible:ring-aday-blue/50 p-0 h-auto',
    };
    
    const sizes = {
      sm: 'h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm',
      md: 'h-9 sm:h-10 px-3 sm:px-4 text-sm sm:text-base',
      lg: 'h-10 sm:h-12 px-4 sm:px-6 text-base sm:text-lg',
    };
    
    return (
      <button
        ref={ref}
        className={cn(
          baseStyles,
          variants[variant],
          sizes[size],
          fullWidth ? 'w-full' : '',
          className
        )}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        )}
        {!isLoading && leftIcon && <span className="mr-2">{leftIcon}</span>}
        {children}
        {!isLoading && rightIcon && <span className="ml-2">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
