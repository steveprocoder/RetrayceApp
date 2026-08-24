import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Contact, ItemKind, LogEvent, Prompt, Rule, Tag, Tray } from './types'
import { playBleep, playBlob, playTone } from './audio'
import { translate, voiceFor, type Lang } from './i18n'

export const M5STACK_IP = "172.20.10.11"; // CHANGE THIS WHEN USING A NEW ESP32

const uid = () => Math.random().toString(36).slice(2, 9)

export const DEFAULT_PROMPTS: Prompt[] = [
  { id: 'chime', name: 'Soft chime', type: 'tone', tone: [880, 1180] },
  { id: 'marimba', name: 'Marimba', type: 'tone', tone: [523, 659, 784] },
  { id: 'doorbell', name: 'Doorbell', type: 'tone', tone: [660, 494] },
  { id: 'rise', name: 'Rising cue', type: 'tone', tone: [440, 587, 880, 1046] },
]

const DEFAULT_RULES: Rule[] = [
  {
    id: 'day',
    label: 'Daytime',
    from: 7 * 60,
    to: 20 * 60,
    mode: 'single',
    every: 30,
    concernAfter: 120,
    enabled: true,
  },
  {
    id: 'night',
    label: 'Overnight',
    from: 20 * 60,
    to: 7 * 60,
    mode: 'repeat',
    every: 10,
    concernAfter: 20,
    enabled: true,
  },
]

export const ITEM_KINDS: { kind: ItemKind; label: string }[] = [
  { kind: 'keys', label: 'Keys' },
  { kind: 'wallet', label: 'Wallet' },
  { kind: 'glasses', label: 'Glasses' },
  { kind: 'phone', label: 'Phone' },
  { kind: 'medication', label: 'Medication' },
  { kind: 'other', label: 'Other' },
]

type State = {
  patientName: string
  trays: Tray[]
  tags: Tag[]
  contacts: Contact[]
  rules: Rule[]
  prompts: Prompt[]
  events: LogEvent[]
  panic: boolean
  /** Demo clock multiplier: 1x is real time, 60x makes a "10 min" repeat land in 10s. */
  speed: number
  now: number
  /** Accessibility preferences for older carers. */
  language: Lang
  largeText: boolean
  voiceEnabled: boolean
}

type Ctx = State & {
  activeRule: Rule
  addTray: (t: { name: string; kind: ItemKind; room: string; wifi: string; serial: string }) => Tray
  removeTray: (id: string) => void
  updateTray: (id: string, patch: Partial<Tray>) => void
  addTag: (t: { trayId: string; label: string; kind: ItemKind; uid?: string }) => Tag
  removeTag: (id: string) => void
  /** Move a tag into a tray (any tray) or lift it out with `null`. */
  setPlacement: (tagId: string, trayId: string | null) => void
  findItem: (tagId: string) => void
  triggerMotion: (trayId: string) => void
  setPanic: (on: boolean) => void
  setPatientName: (n: string) => void
  addContact: (c: Omit<Contact, 'id'>) => void
  updateContact: (id: string, patch: Partial<Contact>) => void
  removeContact: (id: string) => void
  updateRule: (id: string, patch: Partial<Rule>) => void
  addPrompt: (p: Omit<Prompt, 'id'>) => Prompt
  removePrompt: (id: string) => void
  previewPrompt: (id: string, volume?: number) => void
  setSpeed: (s: number) => void
  log: (e: Omit<LogEvent, 'id' | 'at'>) => void
  seedDemo: () => void
  resetAll: () => void
  ageTag: (tagId: string, minutes: number) => void
  setLanguage: (l: Lang) => void
  setLargeText: (v: boolean) => void
  setVoiceEnabled: (v: boolean) => void
  /** Translate a key in the current language. */
  t: (key: string, vars?: Record<string, string>) => string
  /** Speak arbitrary text in the current language's voice. */
  speak: (text: string) => void
  /** Speak a plain-language summary of every item's status. */
  readStatus: () => void
}

const StoreContext = createContext<Ctx | null>(null)

/** Voice recordings live outside React state so blobs aren't serialised around. */
const voiceUrls = new Map<string, string>()
export const setVoiceUrl = (id: string, url: string) => voiceUrls.set(id, url)
export const getVoiceUrl = (id: string) => voiceUrls.get(id)

const minsOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes()

/** A tag is only "home" when it is resting in the tray it was paired to. */
export const isHome = (tag: Tag) => tag.presentIn === tag.trayId

export const isMisplaced = (tag: Tag) => tag.presentIn !== null && tag.presentIn !== tag.trayId

/** NFC UIDs are printed on the tag; four hex bytes is plenty for the mock. */
const uidHex = () =>
  Array.from({ length: 4 }, () =>
    Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase(),
  ).join(':')

export const nextUid = uidHex

function ruleFor(rules: Rule[], at: number): Rule {
  const m = minsOfDay(new Date(at))
  const hit = rules.find((r) => {
    if (!r.enabled) return false
    return r.from <= r.to ? m >= r.from && m < r.to : m >= r.from || m < r.to
  })
  return hit ?? rules[0]
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => ({
    patientName: '',
    trays: [],
    tags: [],
    contacts: [],
    rules: DEFAULT_RULES,
    prompts: DEFAULT_PROMPTS,
    events: [],
    panic: false,
    speed: 60,
    now: Date.now(),
    language: 'en',
    largeText: false,
    voiceEnabled: true,
  }))

  /** Last reminder timestamp per absent tag, so repeats pace correctly. */
  const lastReminder = useRef<Record<string, number>>({})

  const log = useCallback((e: Omit<LogEvent, 'id' | 'at'>) => {
    setState((s) => ({
      ...s,
      events: [{ ...e, id: uid(), at: Date.now() }, ...s.events].slice(0, 120),
    }))
  }, [])

  const recipientsFor = useCallback(
    (urgent: boolean) =>
      state.contacts
        .filter((c) => c.enabled && (urgent || !c.urgentOnly))
        .map((c) => c.name),
    [state.contacts],
  )

  const activeRule = useMemo(() => ruleFor(state.rules, state.now), [state.rules, state.now])

  // Heartbeat: advances the demo clock and issues repeat / concern messages.
  useEffect(() => {
    const t = setInterval(() => {
      setState((s) => {
        const now = Date.now()
        const rule = ruleFor(s.rules, now)
        const scale = s.speed
        const repeatMs = (s.panic ? Math.min(rule.every, 5) : rule.every) * 60_000
        const concernMs = rule.concernAfter * 60_000
        const newEvents: LogEvent[] = []
        const to = s.contacts.filter((c) => c.enabled).map((c) => c.name)

        for (const tag of s.tags) {
          if (isHome(tag)) {
            delete lastReminder.current[tag.id]
            continue
          }
          const tray = s.trays.find((tr) => tr.id === tag.trayId)
          const elapsed = (now - tag.changedAt) * scale
          const shouldRepeat = s.panic || rule.mode === 'repeat'
          const last = lastReminder.current[tag.id] ?? tag.changedAt
          const sinceLast = (now - last) * scale

          if (shouldRepeat && to.length && sinceLast >= repeatMs) {
            lastReminder.current[tag.id] = now
            newEvents.push({
              id: uid(),
              at: now,
              kind: s.panic ? 'panic' : 'removed',
              trayId: tag.trayId,
              tagId: tag.id,
              text: `${tag.label} still away from ${tray?.name ?? 'tray'}`,
              sms: `${s.panic ? '[PANIC] ' : ''}Retrayce: ${tag.label} has been away from the ${
                tray?.name ?? 'tray'
              } for ${Math.round(elapsed / 60_000)} min.`,
              recipients: to,
            })
          }

          if (elapsed >= concernMs && !lastReminder.current[`concern:${tag.id}`]) {
            lastReminder.current[`concern:${tag.id}`] = now
            const urgent = s.contacts.filter((c) => c.enabled).map((c) => c.name)
            newEvents.push({
              id: uid(),
              at: now,
              kind: 'concern',
              trayId: tag.trayId,
              tagId: tag.id,
              text: `Concern threshold passed for ${tag.label}`,
              sms: `Retrayce concern: ${tag.label} has not returned to the ${
                tray?.name ?? 'tray'
              } for over ${rule.concernAfter} min. Consider checking in on ${
                s.patientName || 'them'
              }.`,
              recipients: urgent,
            })
          }
        }

        if (!newEvents.length) return { ...s, now }
        return { ...s, now, events: [...newEvents, ...s.events].slice(0, 120) }
      })
    }, 1000)
    return () => clearInterval(t)
  }, [])

  // --- START SMS WATCHER ---
  // This watches the activity log. If a new event appears with an SMS message, it sends it!
  const lastEventId = useRef<string | null>(null);

  useEffect(() => {
    if (state.events.length === 0) return;
    const latestEvent = state.events[0];

    // If this is a brand new event that we haven't seen yet...
    if (latestEvent.id !== lastEventId.current) {
      lastEventId.current = latestEvent.id;

      // ...and it contains an SMS and recipients
      if (latestEvent.sms && latestEvent.recipients && latestEvent.recipients.length > 0) {
        latestEvent.recipients.forEach((contactName) => {
          const contact = state.contacts.find((c) => c.name === contactName);
          
          if (contact && contact.enabled) {
            // Keep digits AND the '+' sign since the new API uses it
            const cleanNumber = contact.number.replace(/[^0-9+]/g, '');
            const apiKey = "JVs9kcDKurHr"; // Your TextMeBot API key
            
            // Encode the number just in case the '+' sign causes URL issues
            const url = `http://api.textmebot.com/send.php?recipient=${encodeURIComponent(cleanNumber)}&apikey=${apiKey}&text=${encodeURIComponent(latestEvent.sms!)}`;
            
            console.log("====== WHATSAPP DEBUG ======");
            console.log(`Trigger: ${latestEvent.kind} | Contact: ${contact.name}`);
            console.log(`Cleaned Number: ${cleanNumber}`);
            console.log(`URL: ${url}`);
            
            fetch(url, { mode: 'no-cors' })
              .then(() => console.log(`✅ Message fired to network for ${contact.name}!`))
              .catch((err) => console.error(`❌ Network failed for ${contact.name}:`, err));
          }
        });
      }
    }
  }, [state.events, state.contacts]);
  // --- END SMS WATCHER ---




// --- START ARDUINO POLLING LOOP ---
  useEffect(() => {
    let lastPresent = false;
    let lastUid: string | null = null;

    const poll = setInterval(async () => {
      try {
        const res = await fetch(`http://${M5STACK_IP}/?nocache=${Date.now()}`);
        if (!res.ok) return;
        const data = await res.json();

        if (data.present !== lastPresent || (data.present && data.uid !== lastUid)) {
          lastPresent = data.present;
          const currentUid = data.present ? data.uid : lastUid;
          if (data.present) lastUid = data.uid;

          setState((s) => {
            const physicalTray = s.trays[0]; // Assume the physical Arduino is the first tray
            const to = s.contacts.filter((c) => c.enabled && !c.urgentOnly).map((c) => c.name);
            const at = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            const tag = s.tags.find((t) => t.uid === currentUid);
            
            // ==========================================
            // 1. WHAT IF THE TAG IS COMPLETELY UNKNOWN?
            // ==========================================
            if (!tag) {
              if (data.present) {
                // An unknown item was placed IN the tray
                const text = `Unknown item placed in the ${physicalTray?.name ?? 'tray'} tray`;
                const sms = `Retrayce: An unknown item was placed in the ${physicalTray?.name ?? 'tray'} tray at ${at}.`;
                
                return {
                  ...s,
                  events: [
                    {
                      id: Math.random().toString(36).slice(2, 9),
                      at: Date.now(),
                      kind: 'misplaced',
                      trayId: physicalTray?.id || 'unknown-tray',
                      tagId: 'unknown',
                      text,
                      sms: to.length ? sms : undefined,
                      recipients: to.length ? to : undefined,
                    },
                    ...s.events,
                  ].slice(0, 120),
                };
              } else {
                // An unknown item was REMOVED from the tray
                return {
                  ...s,
                  events: [
                    {
                      id: Math.random().toString(36).slice(2, 9),
                      at: Date.now(),
                      kind: 'removed',
                      trayId: physicalTray?.id || 'unknown-tray',
                      tagId: 'unknown',
                      text: `Unknown item removed from the ${physicalTray?.name ?? 'tray'} tray`,
                      // We don't send an SMS for removing an unknown item, just log it visually
                    },
                    ...s.events,
                  ].slice(0, 120),
                };
              }
            }

            // ==========================================
            // 2. WHAT IF THE TAG IS KNOWN?
            // ==========================================
            const intoTrayId = data.present ? physicalTray?.id : null;
            if (tag.presentIn === intoTrayId) return s; // No change

            const home = s.trays.find((tr) => tr.id === tag.trayId);
            
            // WRONG TRAY LOGIC (If you eventually get a second tag setup)
            const wrongTray = data.present && physicalTray?.id !== tag.trayId;
            const kind = wrongTray ? 'misplaced' : intoTrayId ? 'placed' : 'removed';
            
            const text = wrongTray
              ? `${tag.label} placed in the ${physicalTray?.name} tray, not the ${home?.name ?? 'right'} tray`
              : `${tag.label} ${intoTrayId ? 'placed in' : 'taken from'} the ${home?.name ?? 'tray'} tray`;
              
            const sms = wrongTray
              ? `Retrayce: ${tag.label} was left in the ${physicalTray?.name} tray at ${at}, not its own tray.`
              : `Retrayce: ${tag.label} ${intoTrayId ? 'placed in' : 'taken from'} the ${home?.name ?? 'tray'} tray at ${at}.`;

            return {
              ...s,
              tags: s.tags.map((t) =>
                t.id === tag.id
                  ? { ...t, presentIn: intoTrayId, changedAt: Date.now(), bleeping: false }
                  : t
              ),
              events: [
                {
                  id: Math.random().toString(36).slice(2, 9),
                  at: Date.now(),
                  kind,
                  trayId: intoTrayId ?? tag.trayId,
                  tagId: tag.id,
                  text,
                  sms: to.length ? sms : undefined,
                  recipients: to.length ? to : undefined,
                },
                ...s.events,
              ].slice(0, 120),
            };
          });
        }
      } catch (e) {
        // Ignore network errors
      }
    }, 1000);
    return () => clearInterval(poll);
  }, []);
  // --- END ARDUINO POLLING LOOP ---

  const value: Ctx = {
    ...state,
    activeRule,
    log,

    setPatientName: (patientName) => setState((s) => ({ ...s, patientName })),

    addTray: ({ name, kind, room, wifi, serial }) => {
      const tray: Tray = {
        id: uid(),
        name,
        kind,
        room,
        wifi,
        serial,
        online: true,
        motionArmed: true,
        promptId: 'chime',
        volume: 0.7,
        pairedAt: Date.now(),
      }
      setState((s) => ({
        ...s,
        trays: [...s.trays, tray],
        events: [
          {
            id: uid(),
            at: Date.now(),
            kind: 'system',
            trayId: tray.id,
            text: `${tray.name} paired on ${wifi}`,
          },
          ...s.events,
        ],
      }))
      return tray
    },

    removeTray: (id) =>
      setState((s) => ({
        ...s,
        trays: s.trays.filter((t) => t.id !== id),
        tags: s.tags.filter((t) => t.trayId !== id),
      })),

    updateTray: (id, patch) =>
      setState((s) => ({
        ...s,
        trays: s.trays.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      })),

    addTag: ({ trayId, label, kind, uid: hardwareUid }) => {
      const tag: Tag = {
        id: uid(),
        uid: hardwareUid ?? uidHex(),
        trayId,
        label,
        kind,
        presentIn: trayId,
        changedAt: Date.now(),
        battery: 88 + Math.floor(Math.random() * 11),
        bleeping: false,
      }
      setState((s) => ({
        ...s,
        tags: [...s.tags, tag],
        events: [
          {
            id: uid(),
            at: Date.now(),
            kind: 'system',
            trayId,
            tagId: tag.id,
            text: `Tag ${tag.uid} paired as “${label}”`,
          },
          ...s.events,
        ],
      }))
      return tag
    },

    removeTag: (id) => setState((s) => ({ ...s, tags: s.tags.filter((t) => t.id !== id) })),

    setPlacement: (tagId, intoTrayId) => {
      delete lastReminder.current[tagId]
      delete lastReminder.current[`concern:${tagId}`]
      setState((s) => {
        const tag = s.tags.find((t) => t.id === tagId)
        if (!tag || tag.presentIn === intoTrayId) return s
        const home = s.trays.find((t) => t.id === tag.trayId)
        const into = intoTrayId ? s.trays.find((t) => t.id === intoTrayId) : null
        const to = s.contacts.filter((c) => c.enabled && !c.urgentOnly).map((c) => c.name)
        const at = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

        const wrongTray = into && into.id !== tag.trayId
        const kind = wrongTray ? ('misplaced' as const) : intoTrayId ? ('placed' as const) : ('removed' as const)
        const text = wrongTray
          ? `${tag.label} placed in the ${into.name} tray, not the ${home?.name ?? 'right'} tray`
          : `${tag.label} ${intoTrayId ? 'placed in' : 'taken from'} the ${home?.name ?? 'tray'} tray`
        const sms = wrongTray
          ? `Retrayce: ${tag.label} was left in the ${into.name} tray (${into.room}) at ${at}, not its own tray.`
          : `Retrayce: ${tag.label} ${intoTrayId ? 'placed in' : 'taken from'} the ${
              home?.name ?? 'tray'
            } tray at ${at}.`

        return {
          ...s,
          tags: s.tags.map((t) =>
            t.id === tagId
              ? {
                  ...t,
                  presentIn: intoTrayId,
                  changedAt: Date.now(),
                  bleeping: intoTrayId ? false : t.bleeping,
                }
              : t,
          ),
          events: [
            {
              id: uid(),
              at: Date.now(),
              kind,
              trayId: intoTrayId ?? tag.trayId,
              tagId,
              text,
              sms: to.length ? sms : undefined,
              recipients: to.length ? to : undefined,
            },
            ...s.events,
          ].slice(0, 120),
        }
      })
    },

    findItem: (tagId) => {
      playBleep()
      setState((s) => {
        const tag = s.tags.find((t) => t.id === tagId)
        if (!tag) return s
        return {
          ...s,
          tags: s.tags.map((t) => (t.id === tagId ? { ...t, bleeping: true } : t)),
          events: [
            {
              id: uid(),
              at: Date.now(),
              kind: 'find',
              trayId: tag.trayId,
              tagId,
              text: `Find-me bleep sent to ${tag.label} tag`,
            },
            ...s.events,
          ],
        }
      })
      setTimeout(
        () =>
          setState((s) => ({
            ...s,
            tags: s.tags.map((t) => (t.id === tagId ? { ...t, bleeping: false } : t)),
          })),
        6000,
      )
    },

    triggerMotion: (trayId) => {
      const tray = state.trays.find((t) => t.id === trayId)
      if (!tray) return
      const prompt = state.prompts.find((p) => p.id === tray.promptId)
      if (tray.motionArmed && prompt) {
        if (prompt.type === 'voice') {
          const url = getVoiceUrl(prompt.id)
          if (url) playBlob(url)
          else playTone([700, 900], tray.volume)
        } else {
          playTone(prompt.tone ?? [880, 1180], tray.volume)
        }
      }
      log({
        kind: 'motion',
        trayId,
        text: tray.motionArmed
          ? `Motion at ${tray.name} — played "${prompt?.name ?? 'prompt'}"`
          : `Motion at ${tray.name} — prompt muted`,
      })
    },

    setPanic: (on) => {
      lastReminder.current = {}
      setState((s) => ({
        ...s,
        panic: on,
        events: [
          {
            id: uid(),
            at: Date.now(),
            kind: 'panic',
            text: on ? 'Panic mode enabled — heightened alerting' : 'Panic mode cleared',
            sms: on
              ? `Retrayce: panic mode enabled for ${
                  s.patientName || 'your loved one'
                }. You will receive frequent updates until it is cleared.`
              : undefined,
            recipients: on ? s.contacts.filter((c) => c.enabled).map((c) => c.name) : undefined,
          },
          ...s.events,
        ],
      }))
    },

    addContact: (c) => {
      const newContact = { ...c, id: uid() };
      setState((s) => ({ ...s, contacts: [...s.contacts, newContact] }));
    },

    updateContact: (id, patch) => {
      setState((s) => ({
        ...s,
        contacts: s.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
    },

    removeContact: (id) =>
      setState((s) => ({ ...s, contacts: s.contacts.filter((c) => c.id !== id) })),

    updateRule: (id, patch) =>
      setState((s) => ({ ...s, rules: s.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),

    addPrompt: (p) => {
      const prompt = { ...p, id: uid() } as Prompt
      setState((s) => ({ ...s, prompts: [...s.prompts, prompt] }))
      return prompt
    },
    removePrompt: (id) =>
      setState((s) => ({
        ...s,
        prompts: s.prompts.filter((p) => p.id !== id),
        trays: s.trays.map((t) => (t.promptId === id ? { ...t, promptId: 'chime' } : t)),
      })),

    previewPrompt: (id, volume = 0.8) => {
      const prompt = state.prompts.find((p) => p.id === id)
      if (!prompt) return
      if (prompt.type === 'voice') {
        const url = getVoiceUrl(prompt.id)
        if (url) return playBlob(url)
        return playTone([700, 900], volume)
      }
      playTone(prompt.tone ?? [880], volume)
    },

    setSpeed: (speed) => setState((s) => ({ ...s, speed })),

    ageTag: (tagId, minutes) => {
      setState((s) => ({
        ...s,
        tags: s.tags.map((t) =>
          t.id === tagId ? { ...t, changedAt: t.changedAt - minutes * 60_000 } : t,
        ),
      }))
      delete lastReminder.current[`concern:${tagId}`]
    },

    setLanguage: (language) => setState((s) => ({ ...s, language })),
    setLargeText: (largeText) => setState((s) => ({ ...s, largeText })),
    setVoiceEnabled: (voiceEnabled) => setState((s) => ({ ...s, voiceEnabled })),

    t: (key, vars) => translate(state.language, key, vars),

    speak: (text) => {
      try {
        const synth = window.speechSynthesis
        synth.cancel()
        const u = new SpeechSynthesisUtterance(text)
        u.lang = voiceFor(state.language)
        u.rate = 0.92
        const match = synth.getVoices().find((v) => v.lang.startsWith(state.language))
        if (match) u.voice = match
        synth.speak(u)
      } catch {
        /* Speech is a progressive enhancement; never block the demo on it. */
      }
    },

    readStatus: () => {
      const tr = (k: string, v?: Record<string, string>) => translate(state.language, k, v)
      if (!state.tags.length) return value.speak(tr('status.nothing'))
      const parts = state.tags.map((tag) => {
        if (isHome(tag)) return tr('speak.onTray', { item: tag.label })
        if (isMisplaced(tag)) return tr('speak.wrong', { item: tag.label })
        const mins = Math.floor(((state.now - tag.changedAt) * state.speed) / 60_000)
        if (mins >= state.rules[0].concernAfter) return tr('speak.missing', { item: tag.label })
        return tr('speak.removed', {
          item: tag.label,
          time: new Date(tag.changedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        })
      })
      const allHome = state.tags.every(isHome)
      value.speak(allHome ? tr('speak.allHome') : parts.join(' '))
    },

    seedDemo: () => {
      const now = Date.now()
      const t = (name: string, kind: ItemKind, room: string, serial: string): Tray => ({
        id: uid(),
        name,
        kind,
        room,
        serial,
        wifi: 'Beech Cottage 5G',
        online: true,
        motionArmed: true,
        promptId: 'chime',
        volume: 0.7,
        pairedAt: now,
      })
      const keys = t('Keys', 'keys', 'Hallway', 'RT-4471')
      const wallet = t('Wallet', 'wallet', 'Hallway', 'RT-8820')
      const glasses = t('Glasses', 'glasses', 'Living room', 'RT-1093')
      const phone = t('Phone', 'phone', 'Bedroom', 'RT-6612')
      const mk = (tray: Tray, label: string, home: boolean): Tag => ({
        id: uid(),
        uid: uidHex(),
        trayId: tray.id,
        label,
        kind: tray.kind,
        presentIn: home ? tray.id : null,
        changedAt: now,
        battery: 91,
        bleeping: false,
      })
      lastReminder.current = {}
      setState((s) => ({
        ...s,
        patientName: s.patientName || 'Margaret',
        trays: [keys, wallet, glasses, phone],
        tags: [
          mk(keys, 'House keys', true),
          mk(wallet, 'Wallet', true),
          mk(glasses, 'Reading glasses', true),
          mk(phone, 'Mobile phone', false),
        ],
        contacts: s.contacts.length
          ? s.contacts
          : [
              {
                id: uid(),
                name: 'Ellie Hart',
                number: '+44 7700 900431',
                relation: 'Daughter',
                urgentOnly: false,
                enabled: true,
              },
              {
                id: uid(),
                name: 'Tom Hart',
                number: '+44 7700 900118',
                relation: 'Son',
                urgentOnly: true,
                enabled: true,
              },
            ],
        events: [
          {
            id: uid(),
            at: now,
            kind: 'system',
            text: 'Demo household loaded — 4 trays, one tagged item each',
          },
          ...s.events,
        ],
      }))
    },

    resetAll: () => {
      lastReminder.current = {}
      setState({
        patientName: '',
        trays: [],
        tags: [],
        contacts: [],
        rules: DEFAULT_RULES,
        prompts: DEFAULT_PROMPTS,
        events: [],
        panic: false,
        speed: 60,
        now: Date.now(),
        language: state.language,
        largeText: state.largeText,
        voiceEnabled: state.voiceEnabled,
      })
    },
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}

export const fmtTime = (ms: number) =>
  new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export const fmtMins = (m: number) => {
  const h = Math.floor(m / 60)
  return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** Human "3 min ago", scaled by the demo clock so it matches alert pacing. */
export function since(ms: number, now: number, speed: number) {
  const mins = Math.floor(((now - ms) * speed) / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const h = Math.floor(mins / 60)
  return `${h} hr${h > 1 ? 's' : ''} ago`
}
