import { cx } from './ui'

/**
 * Retrayce wordmark, drawn in type rather than shipped as an image so it sits
 * on any ground with no background plate. "tray" is the cyan lockup, cradled by
 * a thin tray lip that echoes the product's LED light bar.
 */
export function Wordmark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <span
      className={cx('inline-flex select-none items-baseline font-extrabold tracking-[-0.04em]', className)}
      style={{ fontSize: size, lineHeight: 1 }}
      aria-label="Retrayce"
      role="img"
    >
      <span className="text-foreground">Re</span>
      <span className="relative px-[0.04em] text-primary">
        tray
        <span
          className="absolute inset-x-0 -bottom-[0.16em] block rounded-b-[0.22em] border-x border-b border-primary/70"
          style={{ height: '0.2em' }}
          aria-hidden
        />
        <span
          className="absolute inset-x-[0.08em] -bottom-[0.05em] block rounded-full bg-primary"
          style={{ height: '0.045em', boxShadow: '0 0 10px var(--primary)' }}
          aria-hidden
        />
      </span>
      <span className="text-foreground">ce</span>
    </span>
  )
}
