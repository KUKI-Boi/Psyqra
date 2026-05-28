import { motion } from 'framer-motion'

export default function Card({
  variant = 'default',
  padding = 'md',
  hoverable = false,
  clickable = false,
  onClick,
  children,
  className = '',
  style = {},
  ...props
}) {
  const baseStyles = 'transition-[transform,border-color,background-color] duration-[var(--duration-quick)] ease-[var(--ease-snap)]'

  const variantStyles = {
    default: 'bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-lg)]',
    elevated: 'bg-[#13161F] border border-[var(--color-border)] rounded-[var(--radius-lg)]',
    outlined: 'bg-transparent border border-[var(--color-border)] rounded-[var(--radius-lg)]',
    accent: 'bg-[rgba(79,142,247,0.06)] border border-[rgba(79,142,247,0.2)] rounded-[var(--radius-lg)]',
    ghost: 'bg-transparent border-none rounded-[var(--radius-lg)]',
  }

  const paddingStyles = {
    none: 'p-0',
    sm: 'p-[var(--space-3)]',
    md: 'p-[var(--space-5)]',
    lg: 'p-[var(--space-7)]',
  }

  const isInteractive = clickable || hoverable
  const hoverStyles = isInteractive ? 'hover:-translate-y-[2px] hover:border-[color-mix(in_srgb,var(--color-accent)_40%,transparent)]' : ''
  const clickStyles = clickable ? 'cursor-pointer select-none' : ''

  const motionProps = clickable ? {
    whileTap: { scale: 0.99 }
  } : {}

  return (
    <motion.div
      className={`${baseStyles} ${variantStyles[variant]} ${paddingStyles[padding]} ${hoverStyles} ${clickStyles} ${className}`}
      onClick={clickable ? onClick : undefined}
      style={style}
      {...motionProps}
      {...props}
    >
      {children}
    </motion.div>
  )
}

export function CardHeader({ children, border = false, className = '', ...props }) {
  const borderStyle = border ? 'border-b border-[var(--color-border)]' : ''
  return (
    <div className={`pb-[var(--space-4)] mb-[var(--space-4)] ${borderStyle} ${className}`} {...props}>
      {children}
    </div>
  )
}

export function CardTitle({ children, size = 'md', className = '', style = {}, ...props }) {
  const sizeStyles = {
    sm: 'text-[13px] text-[var(--color-text-muted)] tracking-[0.1em] font-[var(--font-mono)] uppercase',
    md: 'text-[16px] font-medium text-[var(--color-text-primary)]',
    lg: 'text-[20px] font-semibold text-[var(--color-text-primary)]',
  }

  return (
    <h3 className={`${sizeStyles[size]} ${className}`} style={style} {...props}>
      {children}
    </h3>
  )
}

export function CardBody({ children, className = '', ...props }) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  )
}

export function CardFooter({ children, border = false, className = '', ...props }) {
  const borderStyle = border ? 'border-t border-[var(--color-border)]' : ''
  return (
    <div className={`pt-[var(--space-4)] mt-[var(--space-4)] flex justify-end gap-[var(--space-2)] ${borderStyle} ${className}`} {...props}>
      {children}
    </div>
  )
}

export function StatCard({ label, value, sub, accent = false, className = '', ...props }) {
  const valueColor = accent ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-primary)]'

  return (
    <Card variant="default" padding="md" className={className} {...props}>
      <div className="text-[11px] font-[var(--font-mono)] text-[var(--color-text-muted)] tracking-[0.12em] uppercase mb-[var(--space-2)]">
        {label}
      </div>
      <div className={`text-[32px] font-semibold font-[var(--font-mono)] mb-[var(--space-1)] ${valueColor}`}>
        {value}
      </div>
      {sub && (
        <div className="text-[12px] text-[var(--color-text-muted)]">
          {sub}
        </div>
      )}
    </Card>
  )
}
