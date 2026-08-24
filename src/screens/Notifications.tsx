import { useState } from 'react'
import { fmtMins, useStore } from '../lib/store'
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  SectionTitle,
  Segmented,
  Stepper,
  Toggle,
  cx,
} from '../components/ui'
import { IconPlus } from '../components/Icons'
import { Sheet } from '../components/Sheet'

const HOURS = Array.from({ length: 24 }, (_, i) => i * 60)

export default function Notifications() {
  const { contacts, rules, addContact, updateContact, removeContact, updateRule, panic, setPanic, patientName } =
    useStore()
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState({ name: '', number: '', relation: 'Family' })

  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-32 pt-6">
      <h1 className="text-[30px] font-extrabold leading-none tracking-tight">Alerts</h1>
      <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed text-muted-foreground">
        Who hears about {patientName || 'their'} routine, and how loudly — different hours of the day
        deserve different levels of concern.
      </p>

      <div className="mt-8">
        <SectionTitle
          action={
            <button
              onClick={() => setAdding(true)}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:opacity-80"
            >
              <IconPlus className="h-4 w-4" /> Add number
            </button>
          }
        >
          SMS recipients
        </SectionTitle>
        <Card className="divide-y divide-[color:var(--border)] overflow-hidden">
          {contacts.length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No numbers yet. Messages go nowhere until someone is listening.
            </div>
          )}
          {contacts.map((c) => (
            <div key={c.id} className="px-4 py-4">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{c.name}</div>
                  <div className="font-mono text-[12px] text-muted-foreground">
                    {c.number} · {c.relation}
                  </div>
                </div>
                <Toggle
                  checked={c.enabled}
                  onChange={(v) => updateContact(c.id, { enabled: v })}
                  label={`Messages to ${c.name}`}
                />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={() => updateContact(c.id, { urgentOnly: !c.urgentOnly })}
                  className={cx(
                    'rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors',
                    c.urgentOnly
                      ? 'border-danger/45 bg-danger/12 text-danger'
                      : 'border-border text-muted-foreground hover:text-foreground',
                  )}
                >
                  {c.urgentOnly ? 'Urgent only' : 'All updates'}
                </button>
                <button
                  onClick={() => removeContact(c.id)}
                  className="ml-auto text-[12px] text-muted-foreground hover:text-danger"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </Card>
      </div>

      <div className="mt-8">
        <SectionTitle>Time windows</SectionTitle>
        <div className="space-y-4">
          {rules.map((r) => (
            <Card key={r.id} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-lg font-bold tracking-tight">{r.label}</div>
                  <div className="mono-label mt-1">
                    {fmtMins(r.from)} → {fmtMins(r.to)}
                  </div>
                </div>
                <Toggle checked={r.enabled} onChange={(v) => updateRule(r.id, { enabled: v })} label={r.label} />
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Starts">
                  <select
                    value={r.from}
                    onChange={(e) => updateRule(r.id, { from: Number(e.target.value) })}
                    className="h-12 w-full rounded-2xl border border-border bg-secondary/60 px-4 text-[15px] outline-none focus:border-primary/70"
                  >
                    {HOURS.map((h) => (
                      <option key={h} value={h} className="bg-card">
                        {fmtMins(h)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Ends">
                  <select
                    value={r.to}
                    onChange={(e) => updateRule(r.id, { to: Number(e.target.value) })}
                    className="h-12 w-full rounded-2xl border border-border bg-secondary/60 px-4 text-[15px] outline-none focus:border-primary/70"
                  >
                    {HOURS.map((h) => (
                      <option key={h} value={h} className="bg-card">
                        {fmtMins(h)}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="mt-5 space-y-4">
                <Field
                  label="Message style"
                  hint={
                    r.mode === 'single'
                      ? 'One message when an item leaves, one when it comes back.'
                      : 'Keeps messaging while the item is away.'
                  }
                >
                  <Segmented
                    value={r.mode}
                    onChange={(mode) => updateRule(r.id, { mode })}
                    options={[
                      { value: 'single', label: 'On change only' },
                      { value: 'repeat', label: 'Keep reminding' },
                    ]}
                  />
                </Field>

                {r.mode === 'repeat' && (
                  <Field label="Reminder frequency">
                    <Stepper value={r.every} onChange={(every) => updateRule(r.id, { every })} step={5} min={5} max={120} />
                  </Field>
                )}

                <Field
                  label="Concern threshold"
                  hint="How long an item may stay away before everyone — including urgent-only contacts — is told."
                >
                  <Stepper
                    value={r.concernAfter}
                    onChange={(concernAfter) => updateRule(r.id, { concernAfter })}
                    step={10}
                    min={10}
                    max={480}
                  />
                </Field>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div className="mt-8">
        <SectionTitle>Escalation</SectionTitle>
        <Card className={cx('p-5', panic && 'border-danger/60 bg-danger/5')}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight">Panic mode</span>
                {panic && <Badge tone="danger">Live</Badge>}
              </div>
              <p className="mt-2 max-w-[42ch] text-sm leading-relaxed text-muted-foreground">
                Ignores the schedule: every enabled number gets an update at least every five minutes
                until an item returns or you switch it off.
              </p>
            </div>
            <Toggle checked={panic} onChange={setPanic} label="Panic mode" />
          </div>
        </Card>
      </div>

      <Sheet open={adding} onClose={() => setAdding(false)} title="Add a recipient">
        <div className="space-y-4">
          <Field label="Name">
            <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Ellie Hart" />
          </Field>
          <Field label="Mobile number">
            <Input
              value={draft.number}
              onChange={(e) => setDraft({ ...draft, number: e.target.value })}
              placeholder="+44 7700 900431"
              inputMode="tel"
            />
          </Field>
          <Field label="Relationship">
            <Input value={draft.relation} onChange={(e) => setDraft({ ...draft, relation: e.target.value })} />
          </Field>
          <Button
            size="lg"
            className="w-full"
            disabled={!draft.name.trim() || !draft.number.trim()}
            onClick={() => {
              addContact({ ...draft, urgentOnly: false, enabled: true })
              setDraft({ name: '', number: '', relation: 'Family' })
              setAdding(false)
            }}
          >
            Save recipient
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
