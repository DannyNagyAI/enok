/* Build-time render of the landing page to plain HTML, so search engines and link
   previews see the real text. The browser then renders the page again on top of it. */
import { renderToString } from 'react-dom/server'
import { MotionConfig } from 'motion/react'
import { SettingsProvider } from '../lib/settings'
import { Landing } from './Landing'

export function render() {
  return renderToString(
    <SettingsProvider>
      <MotionConfig reducedMotion="user">
        <Landing />
      </MotionConfig>
    </SettingsProvider>,
  )
}
