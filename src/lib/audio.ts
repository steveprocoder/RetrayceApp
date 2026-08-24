let ctx: AudioContext | null = null

function context() {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Plays a short sequence of soft sine tones — used for tray prompt previews. */
export function playTone(freqs: number[], volume = 0.7) {
  try {
    const ac = context()
    let t = ac.currentTime
    for (const f of freqs) {
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, t)
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(0.18 * volume, t + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38)
      osc.connect(gain).connect(ac.destination)
      osc.start(t)
      osc.stop(t + 0.4)
      t += 0.24
    }
  } catch {
    /* Audio is a nicety in the prototype; never block the demo on it. */
  }
}

/** The tag's find-me bleep: a hard, locatable square-wave chirp. */
export function playBleep(volume = 0.8) {
  try {
    const ac = context()
    let t = ac.currentTime
    for (let i = 0; i < 6; i++) {
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(i % 2 ? 2600 : 3200, t)
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(0.06 * volume, t + 0.01)
      gain.gain.setValueAtTime(0.06 * volume, t + 0.1)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
      osc.connect(gain).connect(ac.destination)
      osc.start(t)
      osc.stop(t + 0.16)
      t += 0.22
    }
  } catch {
    /* no-op */
  }
}

export function playBlob(url: string) {
  const el = new Audio(url)
  void el.play().catch(() => {})
}
