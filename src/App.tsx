import { useCallback, useEffect } from 'react'
import { Faq } from './components/Faq'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { useHashRoute } from './hooks/useHashRoute'
import { titleForRoute } from './lib/routes'
import { ExtractPage } from './pages/ExtractPage'
import { HomePage } from './pages/HomePage'
import { ImagesPage } from './pages/ImagesPage'
import { MergePage } from './pages/MergePage'

function App() {
  const route = useHashRoute()

  const openFaq = useCallback(() => {
    const target = document.getElementById('preguntas')
    const reduceMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

    target?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    document
      .getElementById('faq-title')
      ?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    document.title = titleForRoute(route)
    window.scrollTo(0, 0)
  }, [route])

  return (
    <div className="shell" id="top">
      <Header onOpenFaq={openFaq} />
      <main>
        {route === 'home' && <HomePage />}
        {route === 'merge' && <MergePage />}
        {route === 'extract' && <ExtractPage />}
        {route === 'images' && <ImagesPage />}
        <Faq />
      </main>
      <Footer />
    </div>
  )
}

export default App
