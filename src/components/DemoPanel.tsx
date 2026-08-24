import { useState } from 'react'
import { isHome, isMisplaced, useStore } from '../lib/store'
import { Badge, Button, Card, Segmented, cx } from '../components/ui'
import { IconFlask, itemIcon } from './Icons'
import { Sheet } from './Sheet'

/**
 * Stakeholder demo rig. Nothing in here ships with the real product — it fakes
 * the hardware events (NFC presence, motion, elapsed time) so every alerting
 * path can be shown in a two-minute walkthrough.
 */
export default function DemoPanel() {
  const [open, setOpen] = useState(false)
  const s = useStore()
  const { trays, tags, rules, speed, setSpeed, panic } = s

  /** Re-points a rule window over "now" so its behaviour is the one on show. */
  const runScenario = (id: 'day' | 'night') => {
    const now = new Date()
    const m = now.getHours() * 60 + now.getMinutes()
    const start = (m - 30 + 1440) % 1440
    const end = (m + 240) % 1440
    for (const r of rules) {
      if (r.id === id) s.updateRule(r.id, { from: start, to: end, enabled: true })
      else s.updateRule(r.id, { from: end, to: start, enabled: true })
    }
    s.log({
      kind: 'system',
      text:
        id === 'day'
          ? 'Scenario: noon departure — single alert on removal and return'
          : 'Scenario: midnight wander — repeat alerts and a short concern window',
    })
  }

  const seedTrays = () => {
    if (!trays.length) return s.seedDemo()
    const tray = s.addTray({
      name: 'Medication',
      kind: 'medication',
      room: 'Kitchen',
      wifi: 'Beech Cottage 5G',
      serial: `RT-${1000 + Math.floor(Math.random() * 8999)}`,
    })
    s.addTag({ trayId: tray.id, label: 'Pill box', kind: 'medication' })
  }

  /** Drop a tag into the first tray it does not belong to. */
  const misplace = (tagId: string, homeTrayId: string) => {
    const other = trays.find((t) => t.id !== homeTrayId)
    if (other) s.setPlacement(tagId, other.id)
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cx(
          'fixed bottom-24 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full border transition-all',
          'border-accent/50 bg-accent/15 text-accent backdrop-blur hover:bg-accent/25 sm:bottom-8',
        )}
        aria-label="Open demo controls"
      >
        <IconFlask className="h-6 w-6" />
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Demo controls">
        <p className="-mt-2 mb-5 text-sm leading-relaxed text-muted-foreground">
          Simulated hardware. Use these to walk stakeholders through placement, absence, escalation
          and find-me without touching a physical tray.
        </p>

        <div className="space-y-6">
          <section>
            <p className="mono-label mb-2">Clock speed</p>
            <Segmented
              value={String(speed)}
              onChange={(v) => setSpeed(Number(v))}
              options={[
                { value: '1', label: 'Real time' },
                { value: '60', label: '1 min = 1 s' },
                { value: '600', label: '10 min = 1 s' },
              ]}
            />
          </section>

          <section>
            <p className="mono-label mb-2">Scenarios</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="outline" onClick={() => runScenario('day')}>
                Noon departure
              </Button>
              <Button variant="outline" onClick={() => runScenario('night')}>
                Midnight wander
              </Button>
            </div>
          </section>

          <section>
            <p className="mono-label mb-2">Hardware</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="outline" onClick={seedTrays}>
                {trays.length ? 'Pair another tray' : 'Load demo household'}
              </Button>
              <Button variant={panic ? 'danger' : 'outline'} onClick={() => s.setPanic(!panic)}>
                {panic ? 'Clear panic mode' : 'Trigger panic mode'}
              </Button>
            </div>
          </section>

          {trays.length > 0 && (
            <section>
              <p className="mono-label mb-2">Walk past a tray</p>
              <div className="flex flex-wrap gap-2">
                {trays.map((t) => (
                  <Button key={t.id} size="sm" variant="outline" onClick={() => s.triggerMotion(t.id)}>
                    {t.name}
                  </Button>
                ))}
              </div>
            </section>
          )}

          {tags.length > 0 && (
            <section>
              <p className="mono-label mb-2">Items</p>
              <div className="space-y-2">
                {tags.map((t) => (
                  <Card key={t.id} className="p-3">
                    <div className="flex items-center gap-3">
                      <span className={isHome(t) ? 'text-primary' : 'text-muted-foreground'}>
                        {itemIcon(t.kind, 'w-5 h-5')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{t.label}</div>
                        <div className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground">
                          {t.uid}
                        </div>
                      </div>
                      <Badge tone={isHome(t) ? 'ok' : isMisplaced(t) ? 'danger' : 'warn'}>
                        {isHome(t) ? 'in tray' : isMisplaced(t) ? 'wrong tray' : 'away'}
                      </Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => s.setPlacement(t.id, isHome(t) ? null : t.trayId)}
                      >
                        {isHome(t) ? 'Take' : 'Place in own tray'}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => misplace(t.id, t.trayId)}>
                        Wrong tray
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Backdate this item's removal past the concern threshold"
                        onClick={() => {
                          s.setPlacement(t.id, null)
                          // Backdate in real minutes so the scaled clock reads
                          // it as "past the concern threshold".
                          setTimeout(() => s.ageTag(t.id, (s.activeRule.concernAfter * 1.2) / s.speed), 60)
                        }}
                      >
                        Missing
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          )}

          <section>
            <Button variant="danger" className="w-full" onClick={s.resetAll}>
              Reset everything
            </Button>
          </section>
        </div>
      </Sheet>
    </>
  )
}
