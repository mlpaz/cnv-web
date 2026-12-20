import Link from 'next/link'
import { cx } from './cx'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'danger-solid' | 'ghost'
export type ButtonSize = 'sm' | 'md'

type CommonProps = {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Ancho completo. */
  block?: boolean
  className?: string
  children?: React.ReactNode
}

export function buttonClasses({ variant = 'primary', size = 'md', block, className }: Omit<CommonProps, 'children'> = {}) {
  return cx('btn', `btn--${variant}`, size === 'sm' && 'btn--sm', block && 'btn--block', className)
}

/** Botón del sistema. Para navegar usar `ButtonLink`. */
export function Button({
  variant,
  size,
  block,
  className,
  type = 'button',
  ...rest
}: CommonProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={buttonClasses({ variant, size, block, className })} {...rest} />
}

/** Link con aspecto de botón. */
export function ButtonLink({
  href,
  variant,
  size,
  block,
  className,
  ...rest
}: CommonProps & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  return <Link href={href} className={buttonClasses({ variant, size, block, className })} {...rest} />
}
