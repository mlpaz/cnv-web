import { cx } from './cx'

export type BadgeVariant = 'neutral' | 'primary' | 'tertiary' | 'positive' | 'warning' | 'danger'

export function Badge({
  variant = 'neutral',
  className,
  children,
}: {
  variant?: BadgeVariant
  className?: string
  children: React.ReactNode
}) {
  return <span className={cx('chip', variant !== 'neutral' && `chip--${variant}`, className)}>{children}</span>
}
