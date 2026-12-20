import { photoUrl } from '@/lib/photos'
import { cx } from '@/components/ui'

/** Foto de perfil o, si no hay, las iniciales sobre el color de la marca. */
export default function FacilitatorAvatar({
  name,
  photoId,
  size = 56,
  className,
}: {
  name: string
  photoId: string | null
  size?: number
  className?: string
}) {
  const src = photoUrl(photoId)
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
  const style = { width: size, height: size }

  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- la foto sale de /api/photos, ya optimizada en tamaño
    return <img src={src} alt={`Foto de ${name}`} style={style} className={cx('shrink-0 rounded-full object-cover', className)} />
  }
  return (
    <span
      aria-hidden
      style={{ ...style, fontSize: size * 0.36 }}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-primary-container font-headline font-bold text-on-primary-container',
        className
      )}
    >
      {initials || '?'}
    </span>
  )
}
