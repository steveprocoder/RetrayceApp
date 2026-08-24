import { itemIcon } from './Icons'
import type { ItemKind, Tag } from '../lib/types'
import { cx } from './ui'

/**
 * Top-down illustration of a single-item tray. The LED bar reads its state at a
 * glance: cyan = the right item is home, amber = away, red = concern or a
 * foreign tag sitting in it.
 */
export function TrayGraphic({
  tags,
  trayId,
  kind,
  label,
  tone = 'ok',
  compact,
  motion,
  onSlotClick,
}: {
  /** Every tag currently resting in this tray — usually one, more if misplaced. */
  tags: Tag[]
  trayId: string
  kind?: ItemKind
  label?: string
  tone?: 'ok' | 'warn' | 'danger' | 'idle'
  compact?: boolean
  motion?: boolean
  onSlotClick?: (tag: Tag) => void
}) {
  const led = {
    ok: 'var(--primary)',
    warn: 'var(--accent)',
    danger: 'var(--danger)',
    idle: 'rgba(139,150,214,0.45)',
  }[tone]

  const resting = tags.filter((t) => t.presentIn === trayId)

  return (
    <div
      className={cx(
        'relative w-full rounded-[26px] border border-white/10 p-3',
        'bg-[linear-gradient(160deg,rgba(255,255,255,0.09),rgba(255,255,255,0.02)_40%,rgba(0,0,0,0.35))]',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_24px_50px_-30px_rgba(0,0,0,0.9)]',
      )}
    >
      <div
        className={cx(
          'relative flex flex-wrap items-center justify-center gap-2 rounded-[18px] bg-black/45 p-3',
          compact ? 'min-h-[84px]' : 'min-h-[116px]',
        )}
        style={{ boxShadow: 'inset 0 6px 18px rgba(0,0,0,0.65)' }}
      >
        {/* Ghosted outline of the item this tray is meant to hold. */}
        {resting.length === 0 && (
          <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-dashed border-white/12 px-6 py-3 text-muted-foreground">
            {kind && itemIcon(kind, 'w-6 h-6 opacity-45')}
            <span className="font-mono text-[9px] uppercase tracking-[0.18em]">
              {label ? `${label} away` : 'Empty'}
            </span>
          </div>
        )}

        {resting.map((tag) => {
          const wrong = tag.trayId !== trayId
          const Wrap = onSlotClick ? 'button' : 'div'
          return (
            <Wrap
              key={tag.id}
              onClick={onSlotClick ? () => onSlotClick(tag) : undefined}
              title={wrong ? `${tag.label} — wrong tray` : `${tag.label} — in place`}
              className={cx(
                'relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-6 py-3 transition-all',
                wrong
                  ? 'border-danger/60 bg-danger/12 text-danger'
                  : 'border-primary/45 bg-primary/10 text-primary',
                onSlotClick && 'hover:brightness-125',
              )}
            >
              {tag.bleeping && (
                <span
                  className="pointer-events-none absolute inset-0 rounded-2xl border border-danger"
                  style={{ animation: 'retrayce-pulse 1s ease-out infinite' }}
                />
              )}
              {itemIcon(tag.kind, compact ? 'w-5 h-5' : 'w-7 h-7')}
              <span className="max-w-[12ch] truncate font-mono text-[9px] uppercase tracking-[0.14em]">
                {wrong ? 'Wrong tray' : tag.label}
              </span>
            </Wrap>
          )
        })}
      </div>

      {/* LED light bar along the front lip */}
      <div className="relative mx-4 mt-3 h-[3px] overflow-hidden rounded-full" style={{ background: led }}>
        <div
          className="absolute inset-y-0 w-1/3 bg-white/70"
          style={{
            animation: motion ? 'retrayce-sweep 1.1s linear infinite' : 'none',
            opacity: motion ? 1 : 0,
          }}
        />
      </div>
      <div className="mx-6 h-6 rounded-b-full blur-[10px]" style={{ background: led, opacity: 0.35 }} />
    </div>
  )
}
