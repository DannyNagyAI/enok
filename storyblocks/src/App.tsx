import { AnimatePresence, MotionConfig, motion } from 'motion/react'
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
import { StudentLogin } from './screens/Login'
import { PathScreen } from './screens/Path'
import { WordWorldScreen } from './screens/WordWorldScreen'
import { AccountProvider } from './lib/account'

function Routes({ r }: { r: string[] }) {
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
    case 'logga-in':
      return <StudentLogin />
    case 'stig':
      return <PathScreen />
    case 'ordmagi':
      return <WordWorldScreen />
    case 'galleri':
      return <Gallery />
    default:
      return <Home />
  }
}

function Router() {
  const r = useRoute()
  const { calm } = useSettings()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={r.slice(0, 2).join('/')}
        initial={calm ? { opacity: 0 } : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, transition: { duration: 0.12 } }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="min-h-full"
      >
        <Routes r={r} />
      </motion.div>
    </AnimatePresence>
  )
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
    <AccountProvider>
      <SettingsProvider>
        <Shell />
      </SettingsProvider>
    </AccountProvider>
  )
}
