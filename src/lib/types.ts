export type ItemKind = 'keys' | 'wallet' | 'glasses' | 'phone' | 'medication' | 'other'

export type Tag = {
  id: string
  /** Hardware UID read over NFC — the tag's identity, printed on its back. */
  uid: string
  /** The tray this tag was paired to; anywhere else counts as misplaced. */
  trayId: string
  label: string
  kind: ItemKind
  /** Tray the tag is physically sitting in right now, or null if carried away. */
  presentIn: string | null
  /** Epoch ms of the last placement/removal. */
  changedAt: number
  battery: number
  /** Tag speaker is bleeping so the item can be found. */
  bleeping: boolean
}

export type Tray = {
  id: string
  /** Each tray holds one item, so the tray is named for that item. */
  name: string
  kind: ItemKind
  /** Where in the home this tray lives. */
  room: string
  serial: string
  wifi: string
  online: boolean
  /** Motion sensor armed — plays the prompt when someone walks past. */
  motionArmed: boolean
  promptId: string
  volume: number
  pairedAt: number
}

/** A window of the day with its own alerting behaviour. */
export type Rule = {
  id: string
  label: string
  /** Minutes from midnight. */
  from: number
  to: number
  /** Alert once on place + once on removal, or repeat while an item is out. */
  mode: 'single' | 'repeat'
  /** Minutes between repeats when mode is "repeat". */
  every: number
  /** Minutes an item may be absent before it is treated as a concern. */
  concernAfter: number
  enabled: boolean
}

export type Contact = {
  id: string
  name: string
  number: string
  relation: string
  /** Only receives concern + panic messages, not routine ones. */
  urgentOnly: boolean
  enabled: boolean
}

export type Prompt = {
  id: string
  name: string
  type: 'tone' | 'voice'
  /** Tone: frequency pairs for the WebAudio chime. Voice: recorded duration. */
  tone?: number[]
  duration?: number
  recordedBy?: string
  transcript?: string
}

export type EventKind =
  | 'placed'
  | 'removed'
  | 'concern'
  | 'motion'
  | 'panic'
  | 'system'
  | 'find'
  | 'misplaced'

export type LogEvent = {
  id: string
  kind: EventKind
  at: number
  trayId?: string
  tagId?: string
  text: string
  /** SMS copy sent to carers, if this event triggered one. */
  sms?: string
  recipients?: string[]
}
