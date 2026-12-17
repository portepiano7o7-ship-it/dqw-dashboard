import { useEffect, useState } from 'react'
import { HomePage } from './features/home/HomePage'
import { KokoroPage } from './features/kokoro/KokoroPage'
import { EquipmentPage } from './features/equipment/EquipmentPage'
import { JobsPage } from './features/jobs/JobsPage'
import { EventsPage } from './features/events/EventsPage'
import { PartyPage } from './features/party/PartyPage'
import { SettingsPage } from './features/settings/SettingsPage'

const TABS = [
  { id: 'home', label: 'ホーム', icon: '🏠' },
  { id: 'kokoro', label: 'こころ', icon: '💠' },
  { id: 'equip', label: '装備', icon: '🛡️' },
  { id: 'jobs', label: '職業', icon: '⚔️' },
  { id: 'events', label: 'イベント', icon: '📅' },
  { id: 'party', label: '編成', icon: '👥' },
  { id: 'settings', label: '設定', icon: '⚙️' },
] as const
type TabId = (typeof TABS)[number]['id']

const readHash = (): TabId => {
  const h = location.hash.slice(1)
  return (TABS.find((t) => t.id === h)?.id ?? 'home') as TabId
}

export default function App() {
  const [tab, setTab] = useState<TabId>(readHash)
  useEffect(() => {
    const on = () => setTab(readHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = (t: string) => {
    location.hash = t
    window.scrollTo(0, 0)
  }

  return (
    <>
      <main>
        {tab === 'home' && <HomePage go={go} />}
        {tab === 'kokoro' && <KokoroPage />}
        {tab === 'equip' && <EquipmentPage />}
        {tab === 'jobs' && <JobsPage />}
        {tab === 'events' && <EventsPage />}
        {tab === 'party' && <PartyPage />}
        {tab === 'settings' && <SettingsPage />}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button type="button" key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => go(t.id)}>
            <span className="tab-icon">{t.icon}</span>
            <span className="tab-label">{t.label}</span>
          </button>
        ))}
      </nav>
    </>
  )
}
