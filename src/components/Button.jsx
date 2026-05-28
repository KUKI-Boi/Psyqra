import { motion } from 'framer-motion'

export default function Button({
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  onClick,
  children,
  fullWidth = false,
  icon = null,
  ...props
}) {
  // Styles mapping using CSS custom variables
  const baseStyles = 'font-[var(--font-sans)] font-medium transition-[border-color,color,background-color] duration-[var(--duration-quick)] ease-[var(--ease-snap)] cursor-pointer inline-flex items-center justify-center gap-[var(--space-2)] whitespace-nowrap select-none outline-none'
  
  const variantStyles = {
    primary: 'bg-[var(--color-accent)] text-[var(--color-void)] border-none',
    secondary: 'bg-transparent text-[var(--color-text-primary)] border border-[var(--color-border)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]',
    ghost: 'bg-transparent text-[var(--color-text-muted)] border-none hover:text-[var(--color-text-primary)]',
    danger: 'bg-transparent text-[var(--color-accent-warm)] border border-[var(--color-accent-warm)] hover:bg-[color-mix(in_srgb,var(--color-accent-warm)_10%,transparent)]',
  }

  const sizeStyles = {
    sm: 'py-[var(--space-2)] px-[var(--space-4)] text-[12px] rounded-[var(--radius-md)] tracking-[0.08em]',
    md: 'py-[var(--space-3)] px-[var(--space-5)] text-[14px] rounded-[var(--radius-md)] tracking-[0.06em]',
    lg: 'py-[var(--space-4)] px-[var(--space-7)] text-[16px] rounded-[var(--radius-lg)] tracking-[0.04em]',
  }

  const widthStyles = fullWidth ? 'w-full' : ''
  const disabledStyles = (disabled || loading) ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''

  // Framer motion variants for scale and filters
  const motionProps = (!disabled && !loading) ? {
    whileHover: {
      scale: 1.02,
      filter: variant === 'primary' ? 'brightness(1.1)' : 'none',
    },
    whileTap: {
      scale: 0.97,
    },
  } : {}

  return (
    <>
      <style>{`
        @keyframes custom-btn-spin {
          to { transform: rotate(360deg); }
        }
        .btn-spinner {
          width: 14px;
          height: 14px;
          border: 2px solid currentColor;
          border-top-color: transparent;
          border-radius: 50%;
          animation: custom-btn-spin 0.7s linear infinite;
        }
      `}</style>
      <motion.button
        className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${widthStyles} ${disabledStyles}`}
        onClick={onClick}
        disabled={disabled || loading}
        {...motionProps}
        {...props}
      >
        {loading ? (
          <div className="btn-spinner" aria-hidden="true" />
        ) : (
          <>
            {icon && <span className="inline-flex items-center">{icon}</span>}
            <span>{children}</span>
          </>
        )}
      </motion.button>
    </>
  )
}
