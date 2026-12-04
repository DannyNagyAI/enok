import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../fonts.css'
import '../index.css'
import { MotionConfig } from 'motion/react'
import { SettingsProvider } from '../lib/settings'
import { Landing } from './Landing'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <MotionConfig reducedMotion="user">
        <Landing />
      </MotionConfig>
    </SettingsProvider>
  </StrictMode>,
)
