import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type CTAButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label?: ReactNode
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost'
  size?: 'sm' | 'md'
  fullWidth?: boolean
  loading?: boolean
}

export default function CTAButton({
  className,
  type = 'button',
  label,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  children,
  disabled,
  ...props
}: CTAButtonProps) {
  const variantClass =
    variant === 'secondary'
      ? 'border border-[color:var(--border)] bg-white text-[color:var(--text-dark)] hover:bg-[color:var(--surface2)]'
      : variant === 'success'
        ? 'bg-[color:var(--green)] text-white hover:opacity-90'
        : variant === 'danger'
          ? 'bg-[color:var(--red)] text-white hover:opacity-90'
          : variant === 'ghost'
            ? 'bg-transparent text-[color:var(--primary)] hover:bg-[color:var(--primary-light)]'
            : 'bg-[color:var(--primary)] text-white hover:opacity-90'

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-semibold shadow-sm transition-opacity',
        size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm',
        variantClass,
        fullWidth ? 'w-full' : '',
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? 'Loading...' : (label ?? children)}
    </button>
  )
}
