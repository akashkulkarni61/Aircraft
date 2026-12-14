import { lazy, Suspense, useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import './hero3d.css'

// Three.js + the jet load in their own chunk, so the text and navbar appear straight away.
const Hero3D = lazy(() => import('./Hero3D.jsx'))

const EASE = [0.22, 1, 0.36, 1]
const heroContainer = { hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.25 } } }
const heroRise = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } } }
const heroLine = { hidden: { y: '110%' }, show: { y: 0, transition: { duration: 1.1, ease: EASE } } }

export default function LandingHero() {
  const heroRef = useRef(null)

  // Text drifts up and fades; the same scroll progress also turns the 3D jet.
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '-10%'])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  return (
    <section className="landing-hero" id="home" ref={heroRef}>
      <div className="hero-media" role="img" aria-label="Interactive 3D model of the fighter aircraft">
        <Suspense fallback={<div className="hero-3d"><p className="hero-3d-loading">LOADING F-01</p></div>}>
          <Hero3D progress={scrollYProgress} />
        </Suspense>
      </div>

      <motion.div className="hero-content" variants={heroContainer} initial="hidden" animate="show" style={{ y: contentY, opacity: contentOpacity }}>
        <motion.span className="eyebrow" variants={heroRise}><i /> AERONEX / FLIGHT SYSTEMS / 001</motion.span>
        <h1>
          <span className="line"><motion.span className="line-inner" variants={heroLine}>FIGHTER</motion.span></span>
          <span className="line"><motion.span className="line-inner" variants={heroLine}><em>ONE.</em></motion.span></span>
        </h1>
        <motion.p className="hero-lead" variants={heroRise}>Engineered presence. Precision in every system.</motion.p>
        <motion.a className="hero-cta" href="#maintenance" variants={heroRise} whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }}>
          Open maintenance control <span>↘</span>
        </motion.a>
      </motion.div>

      <motion.div className="hero-bottom" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4, duration: 1 }}>
        <span>CONCEPT AIRCRAFT / F-01</span><span>MAINTENANCE PLANNING INTERFACE</span>
      </motion.div>
    </section>
  )
}
