import { cx } from './cx'

export function Alert({
  variant = 'info',
  className,
  children,
}: {
  variant?: 'info' | 'success' | 'error' | 'warning'
  className?: string
  children: React.ReactNode
}) {
  return (
    <div role={variant === 'error' ? 'alert' : 'status'} className={cx('alert', `alert--${variant}`, className)}>
      {children}
    </div>
  )
}
