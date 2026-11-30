import { Faq } from './components/Faq'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { HowItWorks } from './components/HowItWorks'

function App() {
  return (
    <div className="shell" id="top">
      <Header />
      <main>
        <Hero />
        <HowItWorks />
        <Faq />
      </main>
      <Footer />
    </div>
  )
}

export default App
