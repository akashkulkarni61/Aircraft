import { useLayoutEffect } from 'react'
import { animate, inView } from 'framer-motion'

const EASE = [0.22, 1, 0.36, 1]

/**
 * Fades + lifts every element matching `selector` (inside rootRef) as it scrolls into view.
 * Siblings are staggered. Re-runs when `deps` change, so new tab content reveals too.
 */
export function useScrollReveal(rootRef, selector, deps = [], { y = 28, stagger = 0.08, duration = 0.8 } = {}) {
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Skip anything already handled on an earlier run
    const els = Array.from(root.querySelectorAll(selector)).filter(el => !el.dataset.revealed)
    if (!els.length) return

    const counts = new Map()
    const delays = new Map()
    const done = new Set()

    els.forEach(el => {
      const n = counts.get(el.parentElement) ?? 0
      counts.set(el.parentElement, n + 1)
      delays.set(el, Math.min(n * stagger, 0.4))
      el.dataset.revealed = '1'
      el.style.opacity = '0'
    })

    const stop = inView(
      els,
      el => {
        done.add(el)
        const controls = animate(el, { opacity: [0, 1], y: [y, 0] }, { duration, delay: delays.get(el), ease: EASE })
        controls.then(() => { el.style.opacity = ''; el.style.transform = '' })
      },
      { margin: '0px 0px -80px 0px' }
    )

    return () => {
      stop()
      // If we get cleaned up before an element was revealed, never leave it invisible
      els.forEach(el => { if (!done.has(el)) el.style.opacity = '' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
