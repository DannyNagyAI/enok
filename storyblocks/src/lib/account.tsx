import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, type Me } from './api'
import { clearScope, setScope } from './storage'
import { pullStudentData, setSyncActive } from './sync'

interface AccountState {
  /** A Storyblocks server answered – accounts and sync are available. */
  server: boolean
  signup: boolean
  me: Me | null
  logout: () => Promise<void>
  /** Re-read the session after logging in (reloads so every screen uses the right data). */
  afterLogin: () => void
  refresh: () => Promise<void>
}

const Ctx = createContext<AccountState>({
  server: false,
  signup: false,
  me: null,
  logout: async () => {},
  afterLogin: () => {},
  refresh: async () => {},
})

export const useAccount = () => useContext(Ctx)

const scopeFor = (me: Me) => `u:${me.id}`

export function AccountProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [server, setServer] = useState(false)
  const [signup, setSignup] = useState(false)
  const [me, setMe] = useState<Me | null>(null)

  const load = async () => {
    try {
      if (import.meta.env.VITE_OFFLINE_ONLY === 'true') throw new Error('offline build')
      const h = await api.health()
      setServer(true)
      setSignup(h.signup)
      const r = await api.me()
      if (r.me?.role === 'student') {
        // A student's data lives in its own scope on this device and syncs to the server.
        setScope(scopeFor(r.me))
        setSyncActive(true)
        try {
          await pullStudentData()
        } catch {
          /* offline right now – local copy is used */
        }
      }
      setMe(r.me)
    } catch {
      // No server (demo, artifact, offline): the app works fully on this device.
      setServer(false)
    } finally {
      setReady(true)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const logout = async () => {
    try {
      await api.logout()
    } catch {
      /* the session expires on the server anyway */
    }
    // Shared classroom computers: remove the student's data from this device.
    if (me?.role === 'student') clearScope(scopeFor(me))
    setScope(null)
    setSyncActive(false)
    window.location.hash = '#/'
    window.location.reload()
  }

  const afterLogin = () => {
    window.location.hash = '#/'
    window.location.reload()
  }

  if (!ready)
    return (
      <div className="world-bg grid min-h-full place-items-center">
        <div className="h-14 w-14 animate-spin rounded-full border-[6px] border-white border-t-[#2b2f4a]" aria-label="Laddar" />
      </div>
    )

  return <Ctx.Provider value={{ server, signup, me, logout, afterLogin, refresh: load }}>{children}</Ctx.Provider>
}
