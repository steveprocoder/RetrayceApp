import { IconAlertTriangle, IconCheckCircle, IconCrossCircle } from './Icons'
import { cx } from './ui'

export type ItemState = 'home' | 'missing' | 'wrong'

/**
 * State is always shown as icon + word + colour together, never colour alone,
 * so colour-blind carers get the same information.
 */
export function StatusPill({ state, label }: { state: ItemState; label: string }) {
  const map = {
    home: { icon: IconCheckCircle, tone: 'text-[color:var(--ok)]', bg: 'bg-[color:var(--ok)]/12 border-[color:var(--ok)]/40' },
    missing: { icon: IconCrossCircle, tone: 'text-danger', bg: 'bg-danger/12 border-danger/40' },
    wrong: { icon: IconAlertTriangle, tone: 'text-accent', bg: 'bg-accent/12 border-accent/40' },
  }[state]
  const Icon = map.icon
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold',
        map.bg,
        map.tone,
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </span>
  )
}
