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
      'bg-gradient-to-b from-brand-500 to-brand-600 text-white ' +
      'shadow-[inset_0_1px_0_0_rgb(255_255_255/0.22),0_1px_2px_0_rgb(15_23_42/0.15),0_6px_20px_-6px_rgb(99_102_241/0.55)] ' +
      'hover:from-brand-400 hover:to-brand-600 hover:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.25),0_2px_4px_0_rgb(15_23_42/0.15),0_10px_28px_-6px_rgb(99_102_241/0.6)]',
    secondary:
      'bg-foreground text-background shadow-sm hover:opacity-90',
    danger:
      'bg-red-500/10 text-red-600 ring-1 ring-inset ring-red-500/25 hover:bg-red-500/20 hover:ring-red-500/40 dark:text-red-300',
    outline:
      'border border-line bg-card text-foreground shadow-sm backdrop-blur-md hover:bg-raised hover:border-subtle/50',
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
