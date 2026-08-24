import { LANGUAGES } from '../lib/i18n'
import { useStore } from '../lib/store'
import { Button, Card, Toggle, cx } from '../components/ui'
import { IconGlobe, IconSpeaker, IconText } from '../components/Icons'
import { StatusPill } from '../components/Status'

export default function Settings() {
  const store = useStore()
  const { language, largeText, voiceEnabled, t } = store

  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-32 pt-6">
      <h1 className="text-[30px] font-extrabold leading-none tracking-tight">{t('settings.title')}</h1>
      <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed text-muted-foreground">
        {t('settings.intro')}
      </p>

      <div className="mt-7 space-y-4">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex gap-3">
              <span className="text-primary">
                <IconText className="h-6 w-6" />
              </span>
              <div>
                <div className="text-lg font-bold tracking-tight">{t('settings.largeText')}</div>
                <p className="mt-1 max-w-[34ch] text-sm text-muted-foreground">
                  {t('settings.largeTextHint')}
                </p>
              </div>
            </div>
            <Toggle checked={largeText} onChange={store.setLargeText} label={t('settings.largeText')} />
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex gap-3">
              <span className="text-primary">
                <IconSpeaker className="h-6 w-6" />
              </span>
              <div>
                <div className="text-lg font-bold tracking-tight">{t('settings.voice')}</div>
                <p className="mt-1 max-w-[34ch] text-sm text-muted-foreground">{t('settings.voiceHint')}</p>
              </div>
            </div>
            <Toggle checked={voiceEnabled} onChange={store.setVoiceEnabled} label={t('settings.voice')} />
          </div>
          {voiceEnabled && (
            <Button
              variant="outline"
              className="mt-4"
              onClick={() =>
                store.speak(
                  `${t('speak.onTray', { item: 'Keys' })} ${t('speak.removed', { item: 'Wallet', time: '9:05' })}`,
                )
              }
            >
              <IconSpeaker className="h-4 w-4" /> {t('settings.testVoice')}
            </Button>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex gap-3">
            <span className="text-primary">
              <IconGlobe className="h-6 w-6" />
            </span>
            <div className="text-lg font-bold tracking-tight">{t('settings.language')}</div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                onClick={() => store.setLanguage(l.code)}
                className={cx(
                  'rounded-2xl border px-4 py-3 text-left transition-colors',
                  language === l.code
                    ? 'border-primary bg-primary/12'
                    : 'border-border hover:bg-white/[0.04]',
                )}
              >
                <div className="text-[15px] font-bold">{l.native}</div>
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {l.label}
                </div>
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <p className="mono-label mb-3">{t('settings.preview')}</p>
          <ul className="space-y-2.5 a11y-scale">
            <li className="flex items-center gap-3">
              <span className="flex-1 text-[17px] font-semibold">Keys</span>
              <StatusPill state="home" label={t('status.home')} />
            </li>
            <li className="flex items-center gap-3">
              <span className="flex-1 text-[17px] font-semibold">Wallet</span>
              <StatusPill state="missing" label={t('status.missing')} />
            </li>
            <li className="flex items-center gap-3">
              <span className="flex-1 text-[17px] font-semibold">Glasses</span>
              <StatusPill state="wrong" label={t('status.wrongTray')} />
            </li>
          </ul>
        </Card>
      </div>
    </div>
  )
}
