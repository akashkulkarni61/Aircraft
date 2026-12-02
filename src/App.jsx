import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import partsManifest from './partsManifest.json'

const PARTS = partsManifest.parts

gsap.registerPlugin(ScrollTrigger)

function Navbar() {
  return (
    <header className="nav">
      <a className="brand" href="#home" aria-label="Aeronex F-01 home">AERONEX <b>F-01</b></a>
      <nav aria-label="Main navigation">
        <a href="#home">Aircraft</a>
        <a href="#parts-story">Systems</a>
        <a href="#about">Explore</a>
      </nav>
      <span className="nav-status"><i /> FLIGHT SYSTEMS / 001</span>
    </header>
  )
}

function LandingHero() {
  const videoRef = useRef(null)
  const [videoReady, setVideoReady] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const markReady = () => {
      setVideoReady(true)
      video.play().catch(() => {})
    }
    const fail = () => setVideoFailed(true)
    video.addEventListener('loadeddata', markReady)
    video.addEventListener('error', fail)
    if (video.readyState >= 2) markReady()
    return () => {
      video.removeEventListener('loadeddata', markReady)
      video.removeEventListener('error', fail)
    }
  }, [])

  return (
    <section className="landing-hero" id="home">
      <div className="hero-media" aria-hidden="true">
        <video
          ref={videoRef}
          className={videoReady ? 'hero-video is-ready' : 'hero-video'}
          src="/videos/f01-scroll-sequence.mp4"
          poster="/images/f01-hero.webp"
          autoPlay muted loop playsInline preload="auto"
          disablePictureInPicture
        />
        <div className="hero-shade" />
      </div>
      <div className="hero-content">
        <span className="eyebrow"><i /> AERONEX / FLIGHT SYSTEMS / 001</span>
        <h1>FIGHTER<br /><em>ONE.</em></h1>
        <p className="hero-lead">Engineered presence. Precision in every system.</p>
        <a className="hero-cta" href="#parts-story">Explore the aircraft <span>↘</span></a>
      </div>
      <div className="hero-bottom">
        <span>CONCEPT AIRCRAFT / F-01</span>
        <span>FLIGHT FILM · AUTO PLAY</span>
      </div>
      {videoFailed && <div className="video-fallback">Aircraft film unavailable — showing the AERONEX visual identity.</div>}
    </section>
  )
}

function PartsStory() {
  const sectionRef = useRef(null)
  const filmRef = useRef(null)
  const lastIndex = useRef(-1)
  const [activeIndex, setActiveIndex] = useState(0)
  const [filmReady, setFilmReady] = useState(false)
  const activePart = PARTS[activeIndex]

  useEffect(() => {
    const film = filmRef.current
    if (!film) return
    const ready = () => setFilmReady(true)
    film.addEventListener('loadedmetadata', ready)
    if (film.readyState >= 1) ready()
    return () => film.removeEventListener('loadedmetadata', ready)
  }, [])

  useLayoutEffect(() => {
    const section = sectionRef.current
    const film = filmRef.current
    if (!section || !film) return

    const startAt = 4.15
    const endAt = 7.95
    const trigger = ScrollTrigger.create({
      id: 'aeronex-parts-film',
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.65,
      invalidateOnRefresh: true,
      onUpdate(self) {
        if (film.duration && Number.isFinite(film.duration)) {
          const target = startAt + self.progress * (Math.min(endAt, film.duration - 0.08) - startAt)
          if (Math.abs(film.currentTime - target) > 0.025) film.currentTime = target
        }
        const nextIndex = Math.min(PARTS.length - 1, Math.floor(self.progress * PARTS.length))
        if (lastIndex.current !== nextIndex) {
          lastIndex.current = nextIndex
          setActiveIndex(nextIndex)
        }
      },
    })

    return () => trigger.kill()
  }, [filmReady])

  return (
    <section className="parts-film-story" id="parts-story" ref={sectionRef}>
      <div className="parts-film-sticky">
        <div className="parts-film-visual">
          <video
            ref={filmRef}
            className="parts-film"
            src="/videos/f01-scroll-sequence.mp4"
            poster="/images/f01-fighter-hero.webp"
            muted
            playsInline
            preload="auto"
            aria-label="AERONEX F-01 aircraft cinematic component reveal"
          />
          <div className="parts-film-vignette" />
          <div className="parts-film-topline"><span /> AERONEX F-01 <i> / </i> COMPONENT STUDY</div>
          <div className="parts-film-corner">SCROLL TO INSPECT <b>↓</b></div>
        </div>

        <aside className="parts-film-panel" aria-live="polite">
          <div className="parts-film-overline">AIRCRAFT SYSTEMS <span>— {String(activeIndex + 1).padStart(2, '0')} / 14</span></div>
          <div className="parts-film-progress"><span style={{ width: `${((activeIndex + 1) / PARTS.length) * 100}%` }} /></div>
          <div className="parts-film-copy" key={activePart.key}>
            <span className="parts-film-category">{activePart.category}</span>
            <h2>{activePart.name}</h2>
            <p>{activePart.description}</p>
            <div className="parts-film-function">
              <span>FUNCTION / SPECIALITY</span>
              <p>{activePart.function}</p>
            </div>
          </div>
          <div className="parts-film-footer">
            <span>F-01 / TECHNICAL OVERVIEW</span>
            <span>SCROLL TO CONTINUE</span>
          </div>
        </aside>
      </div>
    </section>
  )
}

function About() {
  return (
    <section className="about-section" id="about">
      <span className="section-code">03 / AERONEX F-01</span>
      <h2>ONE AIRCRAFT.<br /><em>FOURTEEN SYSTEMS.</em></h2>
      <p>Explore the AERONEX F-01 conceptual fighter, from its complete airframe to the individual assemblies that make up the aircraft.</p>
      <a href="#home" className="back-top">Back to aircraft ↑</a>
      <small>ORIGINAL CONCEPT DESIGN · NOT AN OPERATIONAL AIRCRAFT OR ENGINEERING REFERENCE</small>
    </section>
  )
}

export default function App() {
  return (
    <div className="site-shell">
      <Navbar />
      <main>
        <LandingHero />
        <PartsStory />
        <About />
      </main>
    </div>
  )
}
