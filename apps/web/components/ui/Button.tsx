import { ReactNode, ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  children,
  className = '',
  ...props
}: ButtonProps) {
  const baseStyles =
    'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium ' +
    'transition-[background-color,border-color,color,box-shadow,transform,filter] duration-150 ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background ' +
    'active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none';

  const variants = {
    primary:
      'bg-brand-600 text-white shadow-sm hover:bg-brand-500 dark:bg-brand-500 dark:hover:bg-brand-400',
    secondary:
      'bg-foreground text-background shadow-sm hover:opacity-90',
    danger:
      'bg-red-50 text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30 dark:hover:bg-red-500/20',
    outline:
      'border border-line bg-card text-foreground shadow-sm hover:bg-raised hover:border-subtle/50',
    ghost: 'text-muted hover:bg-hover hover:text-foreground',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
