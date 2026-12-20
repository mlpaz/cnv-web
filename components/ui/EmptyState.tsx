import { cx } from './cx'

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cx('card border-dashed text-center', className)}>
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mx-auto mt-1 max-w-[52ch] text-on-surface-variant">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}
