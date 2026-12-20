import { siFacebook, siInstagram, siYoutube, type SimpleIcon } from 'simple-icons'

/** Logos de redes (Simple Icons, CC0). lucide ya no incluye logos de marcas. */
const ICONS = {
  instagram: siInstagram,
  facebook: siFacebook,
  youtube: siYoutube,
} satisfies Record<string, SimpleIcon>

export type SocialNetwork = keyof typeof ICONS

export default function SocialIcon({ network, size = 18 }: { network: SocialNetwork; size?: number }) {
  const icon = ICONS[network]
  return (
    <svg role="img" aria-hidden width={size} height={size} viewBox="0 0 24 24" fill={`#${icon.hex}`} className="shrink-0">
      <path d={icon.path} />
    </svg>
  )
}
