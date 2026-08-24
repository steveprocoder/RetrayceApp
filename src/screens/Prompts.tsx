import { useEffect, useRef, useState } from 'react'
import { setVoiceUrl, getVoiceUrl, useStore, M5STACK_IP } from '../lib/store'
import { Badge, Button, Card, Field, Input, SectionTitle, cx } from '../components/ui'
import { IconWave } from '../components/Icons'

const SUGGESTIONS = [
  'Mum, remember your keys',
  'Have you got your glasses?',
  'Wallet and phone before you go',
  'Welcome home — pop your keys in the tray',
]

// ==========================================
// WAV ENCODER UTILITY
// ==========================================
function audioBufferToWavBlob(audioBufferData: AudioBuffer, volumeMultiplier: number = 1.0): Blob {
  const numOfChan = audioBufferData.numberOfChannels;
  const length = audioBufferData.length * numOfChan * 2 + 44;
  const buffer = new ArrayBuffer(length);
  const view = new DataView(buffer);

  const writeString = (pos: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(pos + i, str.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + audioBufferData.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, 16000, true);
  view.setUint32(28, 16000 * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, audioBufferData.length * 2, true);

  const channelData = audioBufferData.getChannelData(0);
  let offset = 44;
  for (let i = 0; i < channelData.length; i++, offset += 2) {
    // Apply volume multiplier to boost quiet microphone recordings
    const s = Math.max(-1, Math.min(1, channelData[i] * volumeMultiplier));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

// Converts Mic WebM -> WAV
async function convertToWav(audioBlob: Blob): Promise<Blob> {
  const arrayBuffer = await audioBlob.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const audioContext = new AudioCtx({ sampleRate: 16000 });
  const audioBufferData = await audioContext.decodeAudioData(arrayBuffer);
  // Boost voice volume by 3.5x so it's loud on the M5Stack
  return audioBufferToWavBlob(audioBufferData, 3.5); 
}

// Synthesizes Frequencies -> WAV
async function generateToneWav(frequencies: number[]): Promise<Blob> {
  const sampleRate = 16000;
  const noteDuration = 0.3; // 300ms per note
  const length = Math.ceil(sampleRate * frequencies.length * noteDuration);
  
  const OfflineCtx = window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  const ctx = new OfflineCtx(1, length, sampleRate);
  
  let startTime = 0;
  for (const freq of frequencies) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine'; // Sine wave sounds like a chime
    osc.frequency.value = freq;
    
    // Create an envelope so it sounds like a bell (hard attack, slow decay) instead of a harsh beep
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(1, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, startTime + noteDuration - 0.01);
    gain.gain.setValueAtTime(0, startTime + noteDuration);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(startTime);
    osc.stop(startTime + noteDuration);
    
    startTime += noteDuration;
  }
  
  const audioBufferData = await ctx.startRendering();
  // Don't boost the tone volume, it will distort. Keep multiplier at 1.0
  return audioBufferToWavBlob(audioBufferData, 3.5)
}
// ==========================================

export default function Prompts() {
  const { prompts, trays, addPrompt, removePrompt, previewPrompt, updateTray } = useStore()
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [transcript, setTranscript] = useState(SUGGESTIONS[0])
  const [recordedBy, setRecordedBy] = useState('Ellie')
  const [uploadingTo, setUploadingTo] = useState<string | null>(null)
  
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const timer = useRef<number | null>(null)

  useEffect(() => () => stopTimer(), [])

  const stopTimer = () => {
    if (timer.current) window.clearInterval(timer.current)
    timer.current = null
  }

  const start = async () => {
    setSeconds(0)
    setRecording(true)
    timer.current = window.setInterval(() => setSeconds((s) => s + 0.1), 100)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      chunks.current = []
      const rec = new MediaRecorder(stream)
      rec.ondataavailable = (e) => chunks.current.push(e.data)
      rec.start()
      recorder.current = rec
    } catch {
      recorder.current = null
    }
  }

  const stop = () => {
    stopTimer()
    setRecording(false)
    const duration = Math.max(0.6, Number(seconds.toFixed(1)))
    
    const rec = recorder.current
    if (rec) {
      rec.onstop = async () => {
        const webmBlob = new Blob(chunks.current, { type: 'audio/webm' })
        const wavBlob = await convertToWav(webmBlob)
        
        const prompt = addPrompt({
          name: transcript.length > 26 ? `${transcript.slice(0, 24)}…` : transcript,
          type: 'voice',
          duration,
          recordedBy,
          transcript,
        })
        
        setVoiceUrl(prompt.id, URL.createObjectURL(wavBlob))
        rec.stream.getTracks().forEach((t) => t.stop())
      }
      rec.stop()
      recorder.current = null
    } else {
      addPrompt({
        name: transcript.length > 26 ? `${transcript.slice(0, 24)}…` : transcript,
        type: 'voice',
        duration,
        recordedBy,
        transcript,
      })
    }
  }

  // Uploads ANY prompt (voice or tone) to the M5Stack as a WAV
  const uploadPromptToTray = async (prompt: any, trayId: string) => {
    setUploadingTo(trayId);
    try {
      let wavBlob: Blob;
      
      if (prompt.type === 'voice') {
        const audioUrl = getVoiceUrl(prompt.id);
        if (!audioUrl) throw new Error("No audio found");
        const response = await fetch(audioUrl);
        wavBlob = await response.blob();
      } else {
        // Synthesize the built-in tone dynamically!
        wavBlob = await generateToneWav(prompt.tone || [880]);
      }

      const formData = new FormData();
      formData.append('audio', wavBlob, 'prompt.wav');

      await fetch(`http://${M5STACK_IP}/upload`, {
        method: 'POST',
        body: formData,
        mode: 'no-cors' // Stops the false CORS error popup
      });

    } catch (err) {
      console.error("Failed to upload audio to tray:", err);
    } finally {
      setUploadingTo(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-32 pt-6">
      <h1 className="text-[30px] font-extrabold leading-none tracking-tight">Prompts</h1>
      <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed text-muted-foreground">
        When the motion sensor sees someone walk past, the tray speaks. A familiar voice lands far
        better than a beep.
      </p>

      <Card className="mt-7 overflow-hidden p-6">
        <div className="flex flex-col items-center">
          <button
            onClick={recording ? stop : start}
            className={cx(
              'relative flex h-24 w-24 items-center justify-center rounded-full border-2 transition-all',
              recording
                ? 'border-danger bg-danger/15 text-danger'
                : 'border-primary bg-primary/12 text-primary hover:bg-primary/20',
            )}
            aria-label={recording ? 'Stop recording' : 'Start recording'}
          >
            {recording && (
              <span
                className="absolute inset-0 rounded-full border-2 border-danger"
                style={{ animation: 'retrayce-pulse 1.2s ease-out infinite' }}
              />
            )}
            {recording ? (
              <span className="h-7 w-7 rounded-md bg-danger" />
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-9 w-9">
                <rect x="9" y="2.5" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" strokeLinecap="round" />
              </svg>
            )}
          </button>
          <div className="mt-4 font-mono text-2xl tabular-nums">
            {seconds.toFixed(1)}
            <span className="text-sm text-muted-foreground">s</span>
          </div>
          <p className="mono-label mt-1">{recording ? 'Recording — tap to stop' : 'Tap to record a voice prompt'}</p>
        </div>

        <div className="mt-6 space-y-4 border-t border-border pt-5">
          <Field label="What are you saying?" hint="Shown in the app so carers know which clip is which.">
            <Input value={transcript} onChange={(e) => setTranscript(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => setTranscript(s)}
                className={cx(
                  'rounded-full border px-3 py-2 text-[13px] transition-colors',
                  transcript === s
                    ? 'border-primary bg-primary/12 text-primary'
                    : 'border-border text-muted-foreground hover:text-foreground',
                )}
              >
                “{s}”
              </button>
            ))}
          </div>
          <Field label="Recorded by">
            <Input value={recordedBy} onChange={(e) => setRecordedBy(e.target.value)} />
          </Field>
        </div>
      </Card>

      <div className="mt-8">
        <SectionTitle>Prompt library</SectionTitle>
        <Card className="divide-y divide-[color:var(--border)] overflow-hidden">
          {prompts.map((p) => {
            const usedBy = trays.filter((t) => t.promptId === p.id)
            return (
              <div key={p.id} className="flex items-center gap-3 px-4 py-4">
                <button
                  onClick={() => previewPrompt(p.id)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-primary transition-colors hover:border-primary/60 hover:bg-primary/10"
                  aria-label={`Play ${p.name}`}
                >
                  <IconWave className="h-5 w-5" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{p.name}</div>
                  <div className="mt-0.5 truncate text-[12px] text-muted-foreground">
                    {p.type === 'voice'
                      ? `${p.recordedBy ?? 'Voice'} · ${p.duration?.toFixed(1)}s`
                      : 'Built-in tone'}
                    {usedBy.length > 0 && ` · on ${usedBy.map((t) => t.name).join(', ')}`}
                  </div>
                </div>
                <Badge tone={p.type === 'voice' ? 'warn' : 'muted'}>{p.type}</Badge>
                {p.type === 'voice' && (
                  <button
                    onClick={() => removePrompt(p.id)}
                    className="text-[12px] text-muted-foreground hover:text-danger"
                  >
                    Delete
                  </button>
                )}
              </div>
            )
          })}
        </Card>
      </div>

      {trays.length > 0 && (
        <div className="mt-8">
          <SectionTitle>Assign to trays</SectionTitle>
          <div className="space-y-3">
            {trays.map((tray) => (
              <Card key={tray.id} className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="font-semibold">{tray.name}</div>
                  <span className="mono-label">{tray.room}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {prompts.map((p) => (
                    <button
                      key={p.id}
                      disabled={uploadingTo === tray.id}
                      onClick={() => {
                        updateTray(tray.id, { promptId: p.id })
                        previewPrompt(p.id, tray.volume)
                        
                        // Push BOTH voices and generated tones as WAV files
                        uploadPromptToTray(p, tray.id)
                      }}
                      className={cx(
                        'rounded-full border px-3 py-2 text-[13px] font-semibold transition-colors',
                        tray.promptId === p.id
                          ? 'border-primary bg-primary/15 text-primary'
                          : 'border-border text-muted-foreground hover:text-foreground',
                        uploadingTo === tray.id ? 'opacity-50 cursor-not-allowed' : ''
                      )}
                    >
                      {uploadingTo === tray.id && p.id === tray.promptId ? 'Uploading...' : p.name}
                    </button>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}