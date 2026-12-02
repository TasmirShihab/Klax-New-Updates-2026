import type { ButtonHTMLAttributes } from 'react'
import { Icon } from './Icon'

type Variant = 'plain' | 'outline' | 'brand'

const variants: Record<Variant, string> = {
  plain: 'rounded-[var(--radius-pill)] hover:bg-grey-50',
  outline:
    'rounded-[var(--radius-card)] bg-surface border-[0.25px] border-rule hover:bg-grey-50',
  brand:
    'rounded-[var(--radius-card)] bg-brand-50 border-[0.25px] border-grey-500 hover:bg-brand-300/40',
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: string
  label: string
  variant?: Variant
  /** Outer button size in px (Figma uses 32 throughout). */
  box?: number
  iconSize?: number
}

export function IconButton({
  icon,
  label,
  variant = 'plain',
  box = 32,
  iconSize = 20,
  className = '',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      style={{ width: box, height: box }}
      className={`flex shrink-0 cursor-pointer items-center justify-center transition-colors ${variants[variant]} ${className}`}
      {...rest}
    >
      <Icon src={icon} size={iconSize} />
    </button>
  )
}
