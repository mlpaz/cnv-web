import { cx } from './cx'

/** Contenedor con borde suave. `variant="organic"` usa las esquinas asimétricas del boceto. */
export function Panel({
  as: Tag = 'section',
  variant = 'default',
  className,
  children,
}: {
  as?: 'section' | 'div' | 'article' | 'aside'
  variant?: 'default' | 'organic' | 'highlight'
  className?: string
  children: React.ReactNode
}) {
  return (
    <Tag
      className={cx(
        'card',
        variant === 'organic' && 'card--organic',
        variant === 'highlight' && 'card--highlight',
        className
      )}
    >
      {children}
    </Tag>
  )
}
