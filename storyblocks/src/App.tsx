import { MotionConfig } from 'motion/react'
import { SettingsProvider, useSettings } from './lib/settings'
import { useRoute } from './lib/router'
import { Home } from './screens/Home'
import { SentenceHub, SentenceSession } from './screens/SentenceScreens'
import { WordHub, WordSession } from './screens/WordScreens'
import { StoryStudio } from './screens/StoryStudio'
import { Bookshelf, BookReader } from './screens/Books'
import { AuthorSecrets } from './screens/Authors'
import { Teacher } from './screens/Teacher'
import { Gallery } from './screens/Gallery'

function Router() {
  const r = useRoute()
  const [a, b] = r
  switch (a) {
    case 'meningar':
      return b === 'spela' ? <SentenceSession /> : <SentenceHub />
    case 'ord':
      return b === 'spela' ? <WordSession /> : <WordHub />
    case 'saga':
      return <StoryStudio key={b ?? 'new'} editId={b} />
    case 'bocker':
      return <Bookshelf />
    case 'bok':
      return <BookReader id={b} />
    case 'hemligheter':
      return <AuthorSecrets openId={b} />
    case 'larare':
      return <Teacher />
    case 'galleri':
      return <Gallery />
    default:
      return <Home />
  }
}

function Shell() {
  const { calm } = useSettings()
  return (
    <MotionConfig reducedMotion={calm ? 'always' : 'user'}>
      <div className="world-bg min-h-full">
        <Router />
      </div>
    </MotionConfig>
  )
}

export default function App() {
  return (
    <SettingsProvider>
      <Shell />
    </SettingsProvider>
  )
}
