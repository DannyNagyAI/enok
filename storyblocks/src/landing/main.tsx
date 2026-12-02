import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/fredoka/400.css'
import '@fontsource/fredoka/500.css'
import '@fontsource/fredoka/600.css'
import '@fontsource/fredoka/700.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/700.css'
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
