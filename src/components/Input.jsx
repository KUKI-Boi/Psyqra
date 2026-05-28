import React from 'react'

export default function Input({
  variant = 'default',
  size = 'md',
  label = '',
  placeholder = '',
  value = '',
  onChange,
  type = 'text',
  disabled = false,
  error = '',
  success = false,
  icon = null,
  rightIcon = null,
  fullWidth = false,
  autoFocus = false,
  onKeyDown,
  className = '',
  ...props
}) {
  const baseInputStyles = 'w-full outline-none transition-[border-color] duration-[var(--duration-quick)] ease-[var(--ease-snap)] placeholder:text-[var(--color-text-muted)] placeholder:opacity-60 font-[var(--font-sans)] text-[var(--color-text-primary)]'

  const variantStyles = {
    default: 'bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-md)] focus:border-[var(--color-accent)]',
    ghost: 'bg-transparent border-none border-b border-[var(--color-border)] rounded-0 pl-0 pr-0 focus:border-b-[var(--color-accent)]',
  }

  // Base padding per size (no icons)
  const sizeStyles = {
    sm: 'py-[var(--space-2)] px-[var(--space-3)] text-[13px]',
    md: 'py-[var(--space-3)] px-[var(--space-4)] text-[14px]',
    lg: 'py-[var(--space-4)] px-[var(--space-5)] text-[16px]',
  }

  // Dynamic padding overrides if icons are present
  const iconPaddingStyles = {
    sm: {
      left: icon ? 'pl-[32px]' : '',
      right: rightIcon ? 'pr-[32px]' : '',
    },
    md: {
      left: icon ? 'pl-[38px]' : '',
      right: rightIcon ? 'pr-[38px]' : '',
    },
    lg: {
      left: icon ? 'pl-[46px]' : '',
      right: rightIcon ? 'pr-[46px]' : '',
    },
  }

  // State styling overrides
  let borderOverrideClass = ''
  if (error) {
    borderOverrideClass = variant === 'ghost' 
      ? 'border-b-[var(--color-accent-warm)] focus:border-b-[var(--color-accent-warm)]'
      : 'border-[var(--color-accent-warm)] focus:border-[var(--color-accent-warm)]'
  } else if (success) {
    borderOverrideClass = variant === 'ghost'
      ? 'border-b-[var(--tier-high)] focus:border-b-[var(--tier-high)]'
      : 'border-[var(--tier-high)] focus:border-[var(--tier-high)]'
  }

  const disabledStyles = disabled ? 'opacity-40 cursor-not-allowed' : ''
  const containerWidthStyles = fullWidth ? 'w-full' : 'w-auto'

  return (
    <div className={`flex flex-col ${containerWidthStyles} ${className}`}>
      {label && (
        <label className="text-[12px] text-[var(--color-text-muted)] font-[var(--font-mono)] tracking-[0.08em] uppercase mb-[var(--space-2)] block">
          {label}
        </label>
      )}
      <div className="relative w-full flex items-center">
        {icon && (
          <span className="absolute left-[var(--space-3)] text-[var(--color-text-muted)] flex items-center justify-center pointer-events-none">
            {icon}
          </span>
        )}
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          disabled={disabled}
          autoFocus={autoFocus}
          onKeyDown={onKeyDown}
          className={`${baseInputStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${iconPaddingStyles[size].left} ${iconPaddingStyles[size].right} ${borderOverrideClass} ${disabledStyles}`}
          {...props}
        />
        {rightIcon && (
          <span className="absolute right-[var(--space-3)] text-[var(--color-text-muted)] flex items-center justify-center pointer-events-none">
            {rightIcon}
          </span>
        )}
      </div>
      {error && (
        <span className="text-[12px] text-[var(--color-accent-warm)] mt-[var(--space-1)] block font-[var(--font-sans)]">
          {error}
        </span>
      )}
    </div>
  )
}

export function Textarea({
  variant = 'default',
  size = 'md',
  label = '',
  placeholder = '',
  value = '',
  onChange,
  disabled = false,
  error = '',
  success = false,
  fullWidth = false,
  rows = 4,
  className = '',
  ...props
}) {
  const baseTextareaStyles = 'w-full outline-none transition-[border-color] duration-[var(--duration-quick)] ease-[var(--ease-snap)] placeholder:text-[var(--color-text-muted)] placeholder:opacity-60 font-[var(--font-sans)] text-[var(--color-text-primary)] resize-y'

  const variantStyles = {
    default: 'bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-md)] focus:border-[var(--color-accent)]',
    ghost: 'bg-transparent border-none border-b border-[var(--color-border)] rounded-0 pl-0 pr-0 focus:border-b-[var(--color-accent)]',
  }

  const sizeStyles = {
    sm: 'py-[var(--space-2)] px-[var(--space-3)] text-[13px]',
    md: 'py-[var(--space-3)] px-[var(--space-4)] text-[14px]',
    lg: 'py-[var(--space-4)] px-[var(--space-5)] text-[16px]',
  }

  let borderOverrideClass = ''
  if (error) {
    borderOverrideClass = variant === 'ghost'
      ? 'border-b-[var(--color-accent-warm)] focus:border-b-[var(--color-accent-warm)]'
      : 'border-[var(--color-accent-warm)] focus:border-[var(--color-accent-warm)]'
  } else if (success) {
    borderOverrideClass = variant === 'ghost'
      ? 'border-b-[var(--tier-high)] focus:border-b-[var(--tier-high)]'
      : 'border-[var(--tier-high)] focus:border-[var(--tier-high)]'
  }

  const disabledStyles = disabled ? 'opacity-40 cursor-not-allowed' : ''
  const containerWidthStyles = fullWidth ? 'w-full' : 'w-auto'

  return (
    <div className={`flex flex-col ${containerWidthStyles} ${className}`}>
      {label && (
        <label className="text-[12px] text-[var(--color-text-muted)] font-[var(--font-mono)] tracking-[0.08em] uppercase mb-[var(--space-2)] block">
          {label}
        </label>
      )}
      <textarea
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        rows={rows}
        className={`${baseTextareaStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${borderOverrideClass} ${disabledStyles}`}
        {...props}
      />
      {error && (
        <span className="text-[12px] text-[var(--color-accent-warm)] mt-[var(--space-1)] block font-[var(--font-sans)]">
          {error}
        </span>
      )}
    </div>
  )
}
