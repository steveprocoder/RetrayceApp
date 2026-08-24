import type { ItemKind } from '../lib/types'

type P = { className?: string }
const base = 'w-5 h-5'

export const IconKeys = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <circle cx="8" cy="8" r="4" />
    <path d="M11 11l8 8M16 16l2-2M14 14l2-2" strokeLinecap="round" />
  </svg>
)

export const IconWallet = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <rect x="3" y="6" width="18" height="13" rx="3" />
    <path d="M3 10h13a2 2 0 0 1 0 4H3" />
    <circle cx="17" cy="12" r="0.9" fill="currentColor" stroke="none" />
  </svg>
)

export const IconGlasses = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <circle cx="6" cy="14" r="3.4" />
    <circle cx="18" cy="14" r="3.4" />
    <path d="M9.4 13.6c1.6-1 3.6-1 5.2 0M2.6 12 4.4 8h2M21.4 12 19.6 8h-2" strokeLinecap="round" />
  </svg>
)

export const IconPhone = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <rect x="6" y="2.5" width="12" height="19" rx="3" />
    <path d="M10.5 18.5h3" strokeLinecap="round" />
  </svg>
)

export const IconPill = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <rect x="2.6" y="8.6" width="18.8" height="6.8" rx="3.4" transform="rotate(-40 12 12)" />
    <path d="M9 9l6 6" />
  </svg>
)

export const IconTag = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <path d="M4 11V5a1 1 0 0 1 1-1h6l8.5 8.5a1.5 1.5 0 0 1 0 2.1l-5.9 5.9a1.5 1.5 0 0 1-2.1 0L4 11Z" />
    <circle cx="8" cy="8" r="1.4" />
  </svg>
)

export const itemIcon = (kind: ItemKind, className?: string) => {
  switch (kind) {
    case 'keys':
      return <IconKeys className={className} />
    case 'wallet':
      return <IconWallet className={className} />
    case 'glasses':
      return <IconGlasses className={className} />
    case 'phone':
      return <IconPhone className={className} />
    case 'medication':
      return <IconPill className={className} />
    default:
      return <IconTag className={className} />
  }
}

export const IconNfc = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <path d="M12 10.5a1.6 1.6 0 0 1 0 3M8.8 7.6a5.4 5.4 0 0 1 0 8.8M5.6 4.6a9.6 9.6 0 0 1 0 14.8" strokeLinecap="round" />
    <path d="M15.2 16.4a5.4 5.4 0 0 0 0-8.8M18.4 19.4a9.6 9.6 0 0 0 0-14.8" strokeLinecap="round" />
  </svg>
)

export const IconBell = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <path d="M6 9a6 6 0 1 1 12 0c0 4 1.4 5.4 2 6H4c.6-.6 2-2 2-6Z" strokeLinejoin="round" />
    <path d="M10 19a2 2 0 0 0 4 0" strokeLinecap="round" />
  </svg>
)

export const IconWave = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
    <path d="M3 12h2M7 8.5v7M11 5v14M15 8.5v7M19 11v2" strokeLinecap="round" />
  </svg>
)

export const IconTray = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <rect x="2.5" y="6" width="19" height="12" rx="3.5" />
    <rect x="5.5" y="8.6" width="13" height="6.8" rx="2" opacity="0.5" />
  </svg>
)

export const IconPlus = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
    <path d="M12 5v14M5 12h14" strokeLinecap="round" />
  </svg>
)

export const IconCheck = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
    <path d="m5 12.5 4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const IconSliders = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" strokeLinecap="round" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </svg>
)

export const IconChevron = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
    <path d="m9 5 7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const IconCheckCircle = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
    <circle cx="12" cy="12" r="9.2" />
    <path d="m8 12.4 2.6 2.6L16 9.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const IconCrossCircle = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
    <circle cx="12" cy="12" r="9.2" />
    <path d="m9 9 6 6M15 9l-6 6" strokeLinecap="round" />
  </svg>
)

export const IconAlertTriangle = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
    <path d="M12 3.6 21 19a1 1 0 0 1-.9 1.5H3.9A1 1 0 0 1 3 19L12 3.6Z" strokeLinejoin="round" />
    <path d="M12 9.5v4.5M12 17h.01" strokeLinecap="round" />
  </svg>
)

export const IconSpeaker = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
    <path d="M4 9v6h3.5L13 19V5L7.5 9H4Z" strokeLinejoin="round" />
    <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" strokeLinecap="round" />
  </svg>
)

export const IconGlobe = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18" />
  </svg>
)

export const IconText = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className}>
    <path d="M4 7V5h16v2M9 19h6M12 5v14" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const IconFlask = ({ className = base }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
    <path d="M9.5 3v6L4.8 17.4A2 2 0 0 0 6.6 20.5h10.8a2 2 0 0 0 1.8-3.1L14.5 9V3" strokeLinejoin="round" />
    <path d="M8 3h8M7.6 14.5h8.8" strokeLinecap="round" />
  </svg>
)
