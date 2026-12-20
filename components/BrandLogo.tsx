/** Logotipo del boceto: dos corazones entrelazados y una jirafa con "CNV". */
export default function BrandLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 84" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="60" cy="44" rx="52" ry="35" fill="var(--color-primary-container)" />
      <path
        d="M44 65C44 65 20 50 20 33.5C20 25.5 26.2 20 33.5 20C38.4 20 42.2 22.8 44 26.5C45.8 22.8 49.6 20 54.5 20C61.8 20 68 25.5 68 33.5C68 50 44 65 44 65Z"
        fill="var(--color-primary)"
        fillOpacity="0.9"
      />
      <path
        d="M63 68C63 68 41 54 41 38.5C41 31.2 46.8 26 53.5 26C58 26 61.5 28.5 63 32C64.5 28.5 68 26 72.5 26C79.2 26 85 31.2 85 38.5C85 54 63 68 63 68Z"
        fill="var(--color-tertiary)"
        fillOpacity="0.86"
      />
      <path
        d="M77 65C79 52 83 36 86.5 23.5L88.5 16.5C89 14.5 91 13.5 93 13.8L99.5 15.2C101.5 15.7 102.3 17.7 101.2 19.4L98.5 23.2C97.4 24.8 95.3 25.2 93.8 24.4L90.2 39C88.5 47.5 87.5 56.5 87 65Z"
        fill="var(--color-on-surface)"
      />
      <path d="M89.5 14L88.5 8.5M93.5 14.2L94.5 8.8" stroke="var(--color-on-surface)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="88.3" cy="7.8" r="1.7" fill="var(--color-primary)" />
      <circle cx="94.7" cy="8.1" r="1.7" fill="var(--color-tertiary)" />
      <path d="M87.2 15.5L82.5 14.2C83.2 17 85.4 18.4 87.6 18.2Z" fill="var(--color-on-surface)" />
      <circle cx="86.5" cy="34" r="2" fill="var(--color-primary-container)" />
      <circle cx="84.5" cy="44" r="2.3" fill="var(--color-primary-container)" />
      <circle cx="83" cy="54" r="2" fill="var(--color-primary-container)" />
      <text
        x="48"
        y="47"
        textAnchor="middle"
        fill="var(--color-on-primary)"
        fontFamily="var(--font-literata), serif"
        fontSize="11.5"
        fontWeight="700"
        letterSpacing="0.04em"
      >
        CNV
      </text>
    </svg>
  )
}
