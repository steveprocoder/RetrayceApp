import { useEffect, useState } from 'react'
import { M5STACK_IP, ITEM_KINDS, nextUid, useStore } from '../lib/store'
import type { ItemKind, Tag } from '../lib/types'
import { Badge, Button, Card, Field, Input, cx } from '../components/ui'
import { IconCheck, IconNfc, IconTray, itemIcon } from '../components/Icons'
import { TrayGraphic } from '../components/TrayGraphic'

const DISCOVERED = [
  { serial: 'RT-4471', rssi: 'strong' },
  { serial: 'RT-8820', rssi: 'good' },
  { serial: 'RT-1093', rssi: 'fair' },
  { serial: 'RT-6612', rssi: 'good' },
]

const NETWORKS = ['Beech Cottage 5G', 'Beech Cottage', 'BT-HUB-9F2A', 'Hallway Extender']

const ROOMS = ['Hallway', 'Kitchen', 'Living room', 'Bedroom', 'Porch']

type Step = 'discover' | 'wifi' | 'item' | 'tag' | 'done'

const STEPS: { id: Step; label: string }[] = [
  { id: 'discover', label: 'Find the tray' },
  { id: 'wifi', label: 'Connect to Wi-Fi' },
  { id: 'item', label: 'What lives here?' },
  { id: 'tag', label: 'Pair the tag' },
]

export default function Setup({ onFinish }: { onFinish: () => void }) {
  const { trays, addTray, addTag, patientName, setPatientName } = useStore()
  const [step, setStep] = useState<Step>('discover')
  const [scanning, setScanning] = useState(true)
  const [serial, setSerial] = useState<string | null>(null)
  const [network, setNetwork] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [kind, setKind] = useState<ItemKind>('keys')
  const [name, setName] = useState('Keys')
  const [room, setRoom] = useState('Hallway')
  const [trayId, setTrayId] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [tag, setTag] = useState<Tag | null>(null)
  const [tagLabel, setTagLabel] = useState('House keys')

  const first = trays.length === 0

  useEffect(() => {
    if (step !== 'discover') return
    setScanning(true)
    const t = setTimeout(() => setScanning(false), 1500)
    return () => clearTimeout(t)
  }, [step])

  const taken = new Set(trays.map((t) => t.serial))
  const available = DISCOVERED.filter((d) => !taken.has(d.serial))

  const pickKind = (k: ItemKind) => {
    const label = ITEM_KINDS.find((i) => i.kind === k)?.label ?? 'Item'
    setKind(k)
    setName(label)
    setTagLabel(k === 'keys' ? 'House keys' : label)
  }

  const createTray = (fastSerial?: string) => {
    const tray = addTray({
      name: name.trim() || 'Item',
      kind,
      room: room.trim() || 'Home',
      wifi: network ?? 'Beech Cottage 5G',
      serial: fastSerial ?? serial ?? `RT-${Math.floor(1000 + Math.random() * 8999)}`,
    })
    setTrayId(tray.id)
    setStep('tag')
    return tray
  }

  /** Demo shortcut: skips discovery, Wi-Fi and naming straight to tag pairing. */
  const instantTray = () => createTray(available[0]?.serial)

  const readTag = async () => {
      if (!trayId) return
      setReading(true)

      try {
        // 1. Ask the Arduino what tag is currently sitting in the tray
        //SET ARDUINO IP HERE
        const res = await fetch( `http://${M5STACK_IP}`)
        const data = await res.json()

        if (data.present && data.uid) {
          // 2. If a tag is there, pair it with the real physical UID
          const created = addTag({
            trayId,
            label: tagLabel.trim() || name,
            kind,
            uid: data.uid,
          })
          setTag(created)
        } else {
          alert("No tag detected! Please rest the tag in the physical tray and try again.")
        }
      } catch (err) {
        alert("Could not reach the tray. Make sure the Arduino is powered on.")
      } finally {
        setReading(false)
      }
    }

  const stepIndex = STEPS.findIndex((s) => s.id === step)

  return (
    <div className="mx-auto w-full max-w-xl px-5 pb-32 pt-6">
      <header className="mb-6">
        <Badge tone="primary">
          <IconTray className="h-3 w-3" /> {first ? 'First-time setup' : 'Add a tray'}
        </Badge>
        <h1 className="mt-3 text-[30px] font-extrabold leading-[1.05] tracking-tight">
          {step === 'done' ? `The ${name} tray is ready` : STEPS[Math.max(stepIndex, 0)]?.label}
        </h1>
      </header>

      {step !== 'done' && (
        <div className="mb-6 flex items-center gap-1.5">
          {STEPS.map((s, i) => (
            <div
              key={s.id}
              className={cx(
                'h-1 flex-1 rounded-full transition-colors',
                i <= stepIndex ? 'bg-primary' : 'bg-white/10',
              )}
            />
          ))}
        </div>
      )}

      {step === 'discover' && (
        <div className="rise space-y-4">
          <p className="text-[15px] leading-relaxed text-secondary-foreground">
            Plug the tray in and hold its front button for three seconds. The light bar breathes cyan
            when it is ready to pair. Each tray looks after one possession.
          </p>
          <Card className="overflow-hidden">
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              <span className="relative flex h-2 w-2">
                {scanning && (
                  <span
                    className="absolute inset-0 rounded-full bg-primary"
                    style={{ animation: 'retrayce-pulse 1.4s ease-out infinite' }}
                  />
                )}
                <span className="h-2 w-2 rounded-full bg-primary" />
              </span>
              <span className="mono-label">
                {scanning ? 'Scanning nearby' : `${available.length} trays found`}
              </span>
            </div>
            {scanning ? (
              <div className="space-y-2 p-4">
                {[0, 1].map((i) => (
                  <div key={i} className="h-12 animate-pulse rounded-2xl bg-white/5" />
                ))}
              </div>
            ) : available.length === 0 ? (
              <div className="p-5 text-sm text-muted-foreground">
                Every nearby tray is already paired to this household.
              </div>
            ) : (
              <ul className="divide-y divide-[color:var(--border)]">
                {available.map((d) => (
                  <li key={d.serial}>
                    <button
                      onClick={() => setSerial(d.serial)}
                      className="flex w-full items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.04]"
                    >
                      <IconTray className="h-5 w-5 text-primary" />
                      <div className="flex-1 text-left">
                        <div className="font-semibold">Retrayce tray {d.serial}</div>
                        <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                          signal {d.rssi}
                        </div>
                      </div>
                      {serial === d.serial ? (
                        <IconCheck className="h-5 w-5 text-primary" />
                      ) : (
                        <span className="mono-label">Select</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <div className="flex gap-3">
            <Button size="lg" className="flex-1" disabled={!serial} onClick={() => setStep('wifi')}>
              Continue
            </Button>
            <Button size="lg" variant="outline" onClick={instantTray}>
              Instant pair
            </Button>
          </div>
        </div>
      )}

      {step === 'wifi' && (
        <div className="rise space-y-4">
          <p className="text-[15px] leading-relaxed text-secondary-foreground">
            The tray needs Wi-Fi to send SMS alerts. Choose the household network.
          </p>
          <Card className="overflow-hidden">
            <ul className="divide-y divide-[color:var(--border)]">
              {NETWORKS.map((n) => (
                <li key={n}>
                  <button
                    onClick={() => setNetwork(n)}
                    className="flex w-full items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.04]"
                  >
                    <span className="flex-1 text-left font-semibold">{n}</span>
                    {network === n && <IconCheck className="h-5 w-5 text-primary" />}
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          {network && (
            <Field label="Network password" hint="Stored encrypted on the tray, never in the app.">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </Field>
          )}
          <div className="flex gap-3">
            <Button size="lg" variant="outline" onClick={() => setStep('discover')}>
              Back
            </Button>
            <Button size="lg" className="flex-1" disabled={!network} onClick={() => setStep('item')}>
              Connect
            </Button>
          </div>
        </div>
      )}

      {step === 'item' && (
        <div className="rise space-y-5">
          <p className="text-[15px] leading-relaxed text-secondary-foreground">
            One tray, one possession. The icon and label are printed on the tray face so the routine
            stays obvious.
          </p>
          {first && (
            <Field label="Who are we supporting?" hint="Used in the SMS messages sent to carers.">
              <Input
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Margaret"
              />
            </Field>
          )}
          <Field label="This tray holds">
            <div className="grid grid-cols-3 gap-2">
              {ITEM_KINDS.map((k) => (
                <button
                  key={k.kind}
                  onClick={() => pickKind(k.kind)}
                  className={cx(
                    'flex flex-col items-center gap-2 rounded-2xl border py-4 text-[13px] font-semibold transition-colors',
                    kind === k.kind
                      ? 'border-primary bg-primary/12 text-primary'
                      : 'border-border text-muted-foreground hover:text-foreground',
                  )}
                >
                  {itemIcon(k.kind, 'w-6 h-6')}
                  {k.label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Tray name" hint="Name it after the item — this is what alerts will say.">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Keys" />
          </Field>
          <Field label="Where does it live?">
            <div className="flex flex-wrap gap-2">
              {ROOMS.map((r) => (
                <button
                  key={r}
                  onClick={() => setRoom(r)}
                  className={cx(
                    'h-10 rounded-full border px-4 text-[13px] font-semibold transition-colors',
                    room === r
                      ? 'border-primary bg-primary/12 text-primary'
                      : 'border-border text-muted-foreground hover:text-foreground',
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </Field>
          <div className="flex gap-3">
            <Button size="lg" variant="outline" onClick={() => setStep('wifi')}>
              Back
            </Button>
            <Button size="lg" className="flex-1" onClick={() => createTray()}>
              Save tray
            </Button>
          </div>
        </div>
      )}

      {step === 'tag' && (
        <div className="rise space-y-5">
          <p className="text-[15px] leading-relaxed text-secondary-foreground">
            Clip a tag onto the {name.toLowerCase()}, then rest it in the {name} tray. The reader will
            claim the tag's UID and bind it to this tray only.
          </p>

          <Card className="p-5">
            <div className="flex flex-col items-center py-2 text-center">
              <div
                className={cx(
                  'relative mb-4 flex h-24 w-24 items-center justify-center rounded-full border transition-colors',
                  tag
                    ? 'border-[color:var(--ok)]/60 bg-[color:var(--ok)]/12 text-[color:var(--ok)]'
                    : 'border-primary/40 bg-primary/10 text-primary',
                )}
              >
                {reading && (
                  <span
                    className="absolute inset-0 rounded-full border border-primary"
                    style={{ animation: 'retrayce-pulse 1.2s ease-out infinite' }}
                  />
                )}
                {tag ? <IconCheck className="h-10 w-10" /> : <IconNfc className="h-10 w-10" />}
              </div>
              <p className="mono-label">
                {reading ? 'Reading tag…' : tag ? 'Tag bound to this tray' : 'Place the tag in the tray'}
              </p>
              {tag && (
                <p className="mt-2 font-mono text-sm tracking-[0.14em] text-foreground">{tag.uid}</p>
              )}
            </div>

            {!tag && (
              <div className="mt-4 space-y-4 border-t border-border pt-4">
                <Field label="Label for this possession" hint="Shown in alerts, e.g. “House keys”.">
                  <Input value={tagLabel} onChange={(e) => setTagLabel(e.target.value)} />
                </Field>
                <Button className="w-full" size="lg" onClick={readTag} disabled={reading}>
                  {reading ? 'Reading…' : 'Read the tag'}
                </Button>
              </div>
            )}
          </Card>

          {tag && (
            <>
              <Card className="p-4">
                <p className="mono-label mb-3">{name} tray</p>
                <TrayGraphic tags={[tag]} trayId={trayId ?? ''} />
                <div className="mt-4 space-y-1 border-t border-border pt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Tag UID</span>
                    <span className="text-foreground">{tag.uid}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Bound to</span>
                    <span className="text-foreground">{serial ?? 'tray'}</span>
                  </div>
                </div>
              </Card>
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                If this tag is later read by a different tray, you'll get a gentle "wrong tray"
                warning rather than a false all-clear.
              </p>
              <Button size="lg" className="w-full" onClick={() => setStep('done')}>
                Finish
              </Button>
            </>
          )}
        </div>
      )}

      {step === 'done' && tag && (
        <div className="rise space-y-5">
          <Card className="p-5">
            <TrayGraphic tags={[tag]} trayId={trayId ?? ''} />
            <div className="mt-4 text-center">
              <div className="text-lg font-bold">{name}</div>
              <p className="mt-1 text-sm text-muted-foreground">
                {tag.label} · {room} · tag {tag.uid}
              </p>
            </div>
          </Card>
          <Card className="p-5">
            <p className="mono-label mb-2">Next</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Record a familiar voice in the Prompts tab — "Mum, remember your{' '}
              {name.toLowerCase()}" works far better than a beep when the sensor sees someone walk
              past. Then add another tray for the next possession.
            </p>
          </Card>
          <div className="flex gap-3">
            <Button size="lg" className="flex-1" onClick={onFinish}>
              Go to home
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                setSerial(null)
                setNetwork(null)
                setTag(null)
                setTrayId(null)
                pickKind(ITEM_KINDS.find((k) => !trays.some((t) => t.kind === k.kind))?.kind ?? 'other')
                setStep('discover')
              }}
            >
              Add another
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
