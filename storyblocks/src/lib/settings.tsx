import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { load, save } from './storage'
import { setSoundEnabled } from './sound'
import { setSpeechEnabled } from './speech'

export type SupportLevel = 1 | 2 | 3 | 4

export interface Settings {
  sound: boolean
  speech: boolean
  animations: boolean
  focusMode: boolean
  /** Default support level for sentence exercises */
  supportLevel: SupportLevel
  /** Auto-read instructions aloud */
  autoRead: boolean
}

const DEFAULTS: Settings = {
  sound: true,
  speech: true,
  animations: true,
  focusMode: false,
  supportLevel: 1,
  autoRead: true,
}

interface Ctx {
  settings: Settings
  update: (patch: Partial<Settings>) => void
  /** true when motion should be calm */
  calm: boolean
}

const SettingsContext = createContext<Ctx | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => ({ ...DEFAULTS, ...load<Partial<Settings>>('settings', {}) }))

  useEffect(() => {
    save('settings', settings)
    setSoundEnabled(settings.sound)
    setSpeechEnabled(settings.speech)
    const root = document.documentElement
    root.classList.toggle('focus-mode', settings.focusMode)
    root.classList.toggle('reduce-motion', !settings.animations)
  }, [settings])

  const calm = !settings.animations || settings.focusMode

  return (
    <SettingsContext.Provider value={{ settings, update: (p) => setSettings((s) => ({ ...s, ...p })), calm }}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const c = useContext(SettingsContext)
  if (!c) throw new Error('SettingsProvider missing')
  return c
}
