import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ')

export function Card({
  children,
  className,
  as: As = 'div',
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'section' | 'li'
}) {
  return (
    <As
      className={cx(
        'rounded-[var(--radius)] border border-border bg-card/70 backdrop-blur-sm',
        className,
      )}
    >
      {children}
    </As>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'outline' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}

export function Button({ variant = 'primary', size = 'md', className, ...rest }: BtnProps) {
  const sizes = {
    sm: 'h-9 px-3 text-[13px]',
    md: 'h-11 px-4 text-sm',
    lg: 'h-14 px-6 text-[15px]',
  }[size]
  const variants = {
    primary:
      'bg-primary text-primary-foreground hover:brightness-110 shadow-[0_10px_30px_-12px_rgba(79,230,242,0.8)]',
    ghost: 'text-secondary-foreground hover:bg-white/5',
    outline: 'border border-border text-foreground hover:border-primary/60 hover:bg-white/5',
    danger: 'bg-danger/15 text-danger border border-danger/40 hover:bg-danger/25',
  }[variant]
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-tight',
        'transition-all duration-150 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        sizes,
        variants,
        className,
      )}
    />
  )
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mono-label">{label}</span>
      <div className="mt-2">{children}</div>
      {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </label>
  )
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...rest}
      className={cx(
        'w-full h-12 rounded-2xl bg-secondary/60 border border-border px-4 text-[15px]',
        'placeholder:text-muted-foreground/70 outline-none transition',
        'focus:border-primary/70 focus:bg-secondary',
        className,
      )}
    />
  )
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative h-7 w-12 shrink-0 rounded-full border transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        checked ? 'bg-primary/85 border-primary' : 'bg-secondary border-border',
      )}
    >
      <span
        className={cx(
          'absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all duration-200 flex items-center justify-center',
          checked ? 'left-6' : 'left-0.5',
        )}
      >
        {checked && (
          <svg viewBox="0 0 24 24" className="w-3 h-3" stroke="#04122a" strokeWidth="3.4" fill="none">
            <path d="m5 12.5 4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
    </button>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <div className="inline-flex rounded-full border border-border bg-secondary/50 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'rounded-full px-4 h-9 text-[13px] font-semibold transition-colors',
            value === o.value
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Stepper({
  value,
  onChange,
  step = 5,
  min = 1,
  max = 720,
  suffix = 'min',
}: {
  value: number
  onChange: (v: number) => void
  step?: number
  min?: number
  max?: number
  suffix?: string
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v))
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/50 p-1">
      <button
        onClick={() => onChange(clamp(value - step))}
        aria-label="decrease"
        className="h-9 w-9 rounded-full text-lg leading-none hover:bg-white/5"
      >
        −
      </button>
      <span className="min-w-[74px] text-center font-mono text-sm tabular-nums">
        {value} {suffix}
      </span>
      <button
        onClick={() => onChange(clamp(value + step))}
        aria-label="increase"
        className="h-9 w-9 rounded-full text-lg leading-none hover:bg-white/5"
      >
        +
      </button>
    </div>
  )
}

export function Row({
  title,
  subtitle,
  right,
  onClick,
}: {
  title: ReactNode
  subtitle?: ReactNode
  right?: ReactNode
  onClick?: () => void
}) {
  const Wrap = onClick ? 'button' : 'div'
  return (
    <Wrap
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-3 px-4 py-3.5 text-left',
        onClick && 'transition-colors hover:bg-white/[0.04]',
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-semibold">{title}</div>
        {subtitle && <div className="mt-0.5 truncate text-[13px] text-muted-foreground">{subtitle}</div>}
      </div>
      {right}
    </Wrap>
  )
}

export function Badge({
  children,
  tone = 'muted',
}: {
  children: ReactNode
  tone?: 'muted' | 'ok' | 'warn' | 'danger' | 'primary'
}) {
  const tones = {
    muted: 'bg-white/5 text-muted-foreground border-border',
    ok: 'bg-[color:var(--ok)]/12 text-[color:var(--ok)] border-[color:var(--ok)]/35',
    warn: 'bg-accent/12 text-accent border-accent/35',
    danger: 'bg-danger/12 text-danger border-danger/40',
    primary: 'bg-primary/12 text-primary border-primary/40',
  }[tone]
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em]',
        tones,
      )}
    >
      {children}
    </span>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="mono-label">{children}</h2>
      {action}
    </div>
  )
}
