import { useState, type ReactElement } from 'react'
import { StoreProvider, useStore } from './lib/store'
import Home from './screens/Home'
import Setup from './screens/Setup'
import Notifications from './screens/Notifications'
import Prompts from './screens/Prompts'
import Settings from './screens/Settings'
import DemoPanel from './components/DemoPanel'
import { IconBell, IconPlus, IconSliders, IconTray, IconWave } from './components/Icons'
import { cx } from './components/ui'
import { Wordmark } from './components/Wordmark'

type Tab = 'home' | 'alerts' | 'prompts' | 'setup' | 'settings'

const TABS: { id: Tab; key: string; icon: (c: string) => ReactElement }[] = [
  { id: 'home', key: 'nav.home', icon: (c) => <IconTray className={c} /> },
  { id: 'alerts', key: 'nav.alerts', icon: (c) => <IconBell className={c} /> },
  { id: 'prompts', key: 'nav.prompts', icon: (c) => <IconWave className={c} /> },
  { id: 'setup', key: 'nav.setup', icon: (c) => <IconPlus className={c} /> },
  { id: 'settings', key: 'nav.settings', icon: (c) => <IconSliders className={c} /> },
]

function Shell() {
  const { trays, panic, largeText, t } = useStore()
  const [tab, setTab] = useState<Tab>('setup')

  return (
    <div className={cx('min-h-full', largeText && 'a11y-large')}>
      {panic && (
        <div className="sticky top-0 z-30 bg-danger/90 px-5 py-2 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-[#2a0008]">
          Panic mode — all contacts receiving frequent updates
        </div>
      )}

      <div className="mx-auto flex w-full max-w-6xl gap-0 lg:gap-8">
        {/* Desktop rail */}
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border px-5 py-8 lg:flex">
          <Wordmark size={30} />
          <p className="mono-label mt-4">{t('tag.support')}</p>
          <nav className="mt-10 space-y-1">
            {TABS.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={cx(
                  'flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold transition-colors',
                  tab === item.id
                    ? 'bg-primary/12 text-primary'
                    : 'text-muted-foreground hover:bg-white/5 hover:text-foreground',
                )}
              >
                {item.icon('w-5 h-5')}
                {t(item.key)}
              </button>
            ))}
          </nav>
          <div className="mt-auto rounded-2xl border border-border p-4">
            <p className="mono-label">Prototype build</p>
            <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
              Hardware events are simulated. Use the flask button to drive the demo.
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="flex items-center justify-between px-5 pt-6 lg:hidden">
            <Wordmark size={24} />
            <span className="mono-label">Carer app</span>
          </header>

          {tab === 'home' && <Home onAddTray={() => setTab('setup')} />}
          {tab === 'alerts' && <Notifications />}
          {tab === 'prompts' && <Prompts />}
          {tab === 'setup' && <Setup onFinish={() => setTab('home')} />}
          {tab === 'settings' && <Settings />}
        </main>
      </div>

      {/* Mobile tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/85 backdrop-blur-lg lg:hidden">
        <div className="mx-auto flex max-w-2xl">
          {TABS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={cx(
                'flex flex-1 flex-col items-center gap-1 py-3 transition-colors',
                tab === item.id ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              {item.icon('w-5 h-5')}
              <span className="font-mono text-[10px] uppercase tracking-[0.12em]">{t(item.key)}</span>
            </button>
          ))}
        </div>
      </nav>

      <DemoPanel />
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
