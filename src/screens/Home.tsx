import { useState } from 'react'
import { fmtMins, isHome, isMisplaced, since, useStore } from '../lib/store'
import type { Tray } from '../lib/types'
import { Badge, Button, Card, Field, Input, Row, SectionTitle, Toggle, cx } from '../components/ui'
import { IconBell, IconChevron, IconPlus, IconSpeaker, IconWave, itemIcon } from '../components/Icons'
import { StatusPill, type ItemState } from '../components/Status'
import { TrayGraphic } from '../components/TrayGraphic'
import { Sheet } from '../components/Sheet'

export default function Home({ onAddTray }: { onAddTray: () => void }) {
  const store = useStore()
  const { trays, tags, events, panic, setPanic, now, speed, activeRule, patientName } = store
  const [openTray, setOpenTray] = useState<Tray | null>(null)

  const away = tags.filter((t) => t.presentIn === null)
  const misplaced = tags.filter(isMisplaced)
  const concernMs = activeRule.concernAfter * 60_000
  const worried = away.filter((t) => (now - t.changedAt) * speed >= concernMs)

  const tone = worried.length ? 'danger' : away.length || misplaced.length ? 'warn' : 'ok'
  const headline = worried.length
    ? `${worried.length} item${worried.length > 1 ? 's' : ''} out longer than usual`
    : away.length
      ? `${away.length} item${away.length > 1 ? 's' : ''} out with ${patientName || 'them'}`
      : misplaced.length
        ? 'Something is in the wrong tray'
        : 'Everything is where it should be'

  const stateOf = (t: (typeof tags)[number]): ItemState =>
    isMisplaced(t) ? 'wrong' : t.presentIn === null ? 'missing' : 'home'
  const labelFor = (st: ItemState) =>
    st === 'home' ? store.t('status.home') : st === 'wrong' ? store.t('status.wrongTray') : store.t('status.missing')

  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-32 pt-6">
      {/* Plain-language status view — the first thing a carer sees. */}
      {tags.length > 0 && (
        <Card className="mb-4 overflow-hidden p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight">{store.t('status.title')}</h2>
            {store.voiceEnabled && (
              <Button size="sm" variant="outline" onClick={store.readStatus}>
                <IconSpeaker className="h-4 w-4" /> {store.t('status.readStatus')}
              </Button>
            )}
          </div>
          <ul className="space-y-2.5">
            {tags.map((t) => {
              const st = stateOf(t)
              return (
                <li key={t.id} className="flex items-center gap-3">
                  <span className={cx('shrink-0', st === 'home' ? 'text-primary' : 'text-muted-foreground')}>
                    {itemIcon(t.kind, 'w-6 h-6')}
                  </span>
                  <span className="flex-1 truncate text-[17px] font-semibold">{t.label}</span>
                  <StatusPill state={st} label={labelFor(st)} />
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      <Card className={cx('overflow-hidden p-5', panic && 'border-danger/60')}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mono-label">
              {patientName ? `${patientName}'s home` : 'Household'} · {activeRule.label} rules
            </p>
            <h1 className="mt-2 max-w-[22ch] text-[26px] font-extrabold leading-[1.1] tracking-tight">
              {headline}
            </h1>
          </div>
          <span
            className={cx(
              'mt-1 h-3 w-3 shrink-0 rounded-full',
              tone === 'ok' && 'bg-[color:var(--ok)]',
              tone === 'warn' && 'bg-accent',
              tone === 'danger' && 'bg-danger',
            )}
            style={{ boxShadow: '0 0 18px currentColor' }}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone={panic ? 'danger' : 'muted'}>
            {panic
              ? 'Panic mode on'
              : `Alerts ${activeRule.mode === 'repeat' ? `every ${activeRule.every}m` : 'on change'}`}
          </Badge>
          <Badge tone="muted">
            Window {fmtMins(activeRule.from)}–{fmtMins(activeRule.to)}
          </Badge>
          <Badge tone="muted">Concern after {activeRule.concernAfter}m</Badge>
        </div>

        {misplaced.length > 0 && (
          <div className="mt-4 space-y-2">
            {misplaced.map((t) => {
              const wrongTray = trays.find((x) => x.id === t.presentIn)
              const homeTray = trays.find((x) => x.id === t.trayId)
              return (
                <div
                  key={t.id}
                  className="flex items-center gap-3 rounded-2xl border border-danger/40 bg-danger/8 px-4 py-3"
                >
                  <span className="text-danger">{itemIcon(t.kind, 'w-5 h-5')}</span>
                  <p className="flex-1 text-[13px] leading-snug">
                    <span className="font-semibold">{t.label}</span> is in the{' '}
                    <span className="font-semibold">{wrongTray?.name}</span> tray — it belongs in{' '}
                    <span className="font-semibold">{homeTray?.name}</span>.
                  </p>
                  <Button size="sm" variant="outline" onClick={() => store.setPlacement(t.id, t.trayId)}>
                    Move back
                  </Button>
                </div>
              )
            })}
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-border bg-secondary/40 px-4 py-3">
          <div>
            <div className="text-sm font-semibold">Panic mode</div>
            <p className="text-xs text-muted-foreground">
              Overrides the schedule with 5-minute updates to every contact.
            </p>
          </div>
          <Toggle checked={panic} onChange={setPanic} label="Panic mode" />
        </div>
      </Card>

      <div className="mt-8">
        <SectionTitle
          action={
            <button
              onClick={onAddTray}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary transition-opacity hover:opacity-80"
            >
              <IconPlus className="h-4 w-4" /> Add tray
            </button>
          }
        >
          Trays · {trays.length}
        </SectionTitle>

        {trays.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-sm text-muted-foreground">No trays paired yet.</p>
            <Button className="mt-4" onClick={onAddTray}>
              Set up your first tray
            </Button>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {trays.map((tray) => {
              const own = tags.find((t) => t.trayId === tray.id)
              const resting = tags.filter((t) => t.presentIn === tray.id)
              const intruder = resting.find((t) => t.trayId !== tray.id)
              const home = own ? isHome(own) : false
              const worriedHere =
                own && own.presentIn === null && (now - own.changedAt) * speed >= concernMs
              return (
                <Card key={tray.id} className="overflow-hidden">
                  <button
                    onClick={() => setOpenTray(tray)}
                    className="flex w-full items-center gap-3 px-4 pt-4 text-left"
                  >
                    <span className={cx('shrink-0', home ? 'text-primary' : 'text-muted-foreground')}>
                      {itemIcon(tray.kind, 'w-5 h-5')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-bold">{tray.name}</div>
                      <div className="mono-label mt-0.5">
                        {tray.room} · {tray.serial}
                      </div>
                    </div>
                    <IconChevron className="h-4 w-4 text-muted-foreground" />
                  </button>
                  <div className="p-4">
                    <TrayGraphic
                      tags={resting}
                      trayId={tray.id}
                      kind={tray.kind}
                      label={own?.label}
                      tone={intruder || worriedHere ? 'danger' : home ? 'ok' : 'warn'}
                      onSlotClick={(tag) => store.setPlacement(tag.id, null)}
                    />
                  </div>

                  {intruder && (
                    <div className="mx-4 mb-3 flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/8 px-3 py-2 text-[12px] leading-snug text-danger">
                      <span className="mt-[3px] h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />
                      <span>
                        Wrong tray: tag {intruder.uid} is the {intruder.label} tag.
                      </span>
                    </div>
                  )}

                  <div className="border-t border-border">
                    {own ? (
                      <div className="flex items-center gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold">{own.label}</div>
                          <div className="text-[12px] text-muted-foreground">
                            {home
                              ? 'In its tray'
                              : own.presentIn
                                ? `In the ${trays.find((t) => t.id === own.presentIn)?.name} tray`
                                : `Away · ${since(own.changedAt, now, speed)}`}
                          </div>
                        </div>
                        {!home && (
                          <Button
                            size="sm"
                            variant={own.bleeping ? 'danger' : 'outline'}
                            onClick={() => store.findItem(own.id)}
                          >
                            <IconWave className="h-4 w-4" />
                            {own.bleeping ? 'Bleeping' : 'Find'}
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="px-4 py-3 text-[13px] text-muted-foreground">
                        No tag paired to this tray yet.
                      </div>
                    )}
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      <div className="mt-8">
        <SectionTitle>Activity & messages sent</SectionTitle>
        <Card className="divide-y divide-[color:var(--border)] overflow-hidden">
          {events.length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground">
              Nothing yet — activity from the trays will appear here.
            </div>
          )}
          {events.slice(0, 14).map((e) => (
            <div key={e.id} className="px-4 py-3.5">
              <div className="flex items-baseline gap-3">
                <span
                  className={cx(
                    'mt-1 h-1.5 w-1.5 shrink-0 rounded-full',
                    e.kind === 'placed' && 'bg-[color:var(--ok)]',
                    e.kind === 'removed' && 'bg-accent',
                    (e.kind === 'concern' || e.kind === 'panic' || e.kind === 'misplaced') && 'bg-danger',
                    e.kind === 'motion' && 'bg-primary',
                    (e.kind === 'system' || e.kind === 'find') && 'bg-muted-foreground',
                  )}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{e.text}</div>
                  {e.sms && (
                    <div className="mt-2 rounded-2xl rounded-tl-md border border-primary/25 bg-primary/8 p-3">
                      <div className="mono-label mb-1 flex items-center gap-1.5 text-primary">
                        <IconBell className="h-3 w-3" /> SMS → {e.recipients?.join(', ')}
                      </div>
                      <p className="text-[13px] leading-relaxed text-secondary-foreground">{e.sms}</p>
                    </div>
                  )}
                </div>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                  {new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}
        </Card>
      </div>

      <TraySheet tray={openTray} onClose={() => setOpenTray(null)} />
    </div>
  )
}

function TraySheet({ tray, onClose }: { tray: Tray | null; onClose: () => void }) {
  const { tags, prompts, updateTray, removeTray, removeTag, previewPrompt, triggerMotion } = useStore()
  if (!tray) return null
  const own = tags.filter((t) => t.trayId === tray.id)

  return (
    <Sheet open onClose={onClose} title={`${tray.name} tray`}>
      <div className="space-y-5">
        <Field label="Tray name" hint="Named after the item it holds.">
          <Input value={tray.name} onChange={(e) => updateTray(tray.id, { name: e.target.value })} />
        </Field>
        <Field label="Room">
          <Input value={tray.room} onChange={(e) => updateTray(tray.id, { room: e.target.value })} />
        </Field>

        <div className="flex items-center justify-between rounded-2xl border border-border bg-secondary/40 px-4 py-3">
          <div>
            <div className="text-sm font-semibold">Motion prompt</div>
            <p className="text-xs text-muted-foreground">Speak or chime when someone walks past.</p>
          </div>
          <Toggle
            checked={tray.motionArmed}
            onChange={(v) => updateTray(tray.id, { motionArmed: v })}
            label="Motion prompt"
          />
        </div>

        <Field label="Prompt played">
          <div className="space-y-2">
            {prompts.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  updateTray(tray.id, { promptId: p.id })
                  previewPrompt(p.id, tray.volume)
                }}
                className={cx(
                  'flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors',
                  tray.promptId === p.id
                    ? 'border-primary bg-primary/10'
                    : 'border-border hover:bg-white/[0.04]',
                )}
              >
                <IconWave
                  className={cx('h-4 w-4', tray.promptId === p.id ? 'text-primary' : 'text-muted-foreground')}
                />
                <span className="flex-1 text-sm font-semibold">{p.name}</span>
                <Badge tone={p.type === 'voice' ? 'warn' : 'muted'}>{p.type}</Badge>
              </button>
            ))}
          </div>
        </Field>

        <Field label={`Volume · ${Math.round(tray.volume * 100)}%`}>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={tray.volume}
            onChange={(e) => updateTray(tray.id, { volume: Number(e.target.value) })}
            className="w-full accent-[color:var(--primary)]"
          />
        </Field>

        <div>
          <p className="mono-label mb-2">Paired tag</p>
          <Card className="divide-y divide-[color:var(--border)] overflow-hidden">
            {own.map((t) => (
              <Row
                key={t.id}
                title={t.label}
                subtitle={`UID ${t.uid} · battery ${t.battery}%`}
                right={
                  <Button size="sm" variant="ghost" onClick={() => removeTag(t.id)}>
                    Unpair
                  </Button>
                }
              />
            ))}
            {own.length === 0 && (
              <div className="p-4 text-sm text-muted-foreground">No tag paired.</div>
            )}
          </Card>
        </div>

        <div className="flex gap-3 pt-1">
          <Button variant="outline" className="flex-1" onClick={() => triggerMotion(tray.id)}>
            Test prompt
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              removeTray(tray.id)
              onClose()
            }}
          >
            Remove tray
          </Button>
        </div>
      </div>
    </Sheet>
  )
}
