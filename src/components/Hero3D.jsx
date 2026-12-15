import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import './hero3d.css'

const MODEL = '/models/rafale.glb'
const FIT = 8.6                  // longest side of the jet, in scene units (bigger = larger jet)
const BASE_YAW = Math.PI + 0.52  // model nose points +X; this turns it to the left in a three-quarter view
const AUTO_SPIN = 0.22           // rad/s idle rotation
const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Jet({ drag, progress, onReady }) {
  const { scene } = useGLTF(MODEL)
  const size = useThree(s => s.size)
  const group = useRef(null)
  const scrollYaw = useRef(0)
  const cur = useRef({ zoom: 1, tilt: 0, pan: 0 })

  // Centre the jet on the origin and scale it to a fixed size, whatever units the file was exported in.
  const { scale, offset } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene)
    const dim = box.getSize(new THREE.Vector3())
    return { scale: FIT / Math.max(dim.x, dim.y, dim.z), offset: box.getCenter(new THREE.Vector3()).negate() }
  }, [scene])

  useEffect(() => {
    scene.traverse(o => {
      if (!o.isMesh || !o.material) return
      const m = o.material
      ;['map', 'normalMap', 'roughnessMap', 'metalnessMap'].forEach(k => { if (m[k]) m[k].anisotropy = 8 })
      m.envMapIntensity = 1.5
    })
    onReady()
  }, [scene, onReady])

  // Keep the jet inside the ring at every rotation angle: its widest extent while turning is about
  // 1.23 x its length, so size it to ~78% of the visible width (6.98 = visible height at the camera distance).
  const fit = Math.min(1, (0.78 * (size.width / size.height) * 6.98) / (1.23 * FIT), (0.62 * 6.98) / (0.5 * FIT))

  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    const d = drag.current
    if (!d.down) {
      d.vel *= Math.exp(-3 * dt)
      d.yaw += d.vel * dt + (reduceMotion ? 0 : AUTO_SPIN * dt)
    }
    // Scrolling the page turns the jet as well.
    scrollYaw.current = THREE.MathUtils.damp(scrollYaw.current, (progress?.get() ?? 0) * 1.2, 3, dt)
    // Zoom / tilt / lift controls (buttons, ctrl+wheel, vertical drag) — eased so they feel smooth.
    const c = cur.current
    c.zoom = THREE.MathUtils.damp(c.zoom, d.zoom, 6, dt)
    c.tilt = THREE.MathUtils.damp(c.tilt, d.tilt, 6, dt)
    c.pan = THREE.MathUtils.damp(c.pan, d.pan, 6, dt)
    g.scale.setScalar(fit * c.zoom)
    g.rotation.x = c.tilt
    g.rotation.y = BASE_YAW + d.yaw + scrollYaw.current
    g.position.y = c.pan + (reduceMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.9) * 0.07)
  })

  return (
    <group ref={group}>
      <group scale={scale}>
        <primitive object={scene} position={offset} />
      </group>
    </group>
  )
}

class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFail?.() }
  render() {
    return this.state.failed
      ? <img className="hero-3d-fallback" src="/images/f01-hero.webp" alt="" />
      : this.props.children
  }
}

export default function Hero3D({ progress }) {
  const drag = useRef({ yaw: 0, vel: 0, down: false, x: 0, y: 0, t: 0, zoom: 1, tilt: 0, pan: 0 })
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [touched, setTouched] = useState(false)
  const onReady = useMemo(() => () => setReady(true), [])

  const down = e => {
    const d = drag.current
    d.down = true; d.x = e.clientX; d.y = e.clientY; d.mouse = e.pointerType === 'mouse'; d.t = performance.now(); d.vel = 0
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDragging(true); setTouched(true)
  }
  const move = e => {
    const d = drag.current
    if (!d.down) return
    const now = performance.now()
    const dx = e.clientX - d.x
    d.yaw += dx * 0.008
    d.y = e.clientY
    d.vel = THREE.MathUtils.clamp((dx * 0.008) / (Math.max(1, now - d.t) / 1000), -4, 4)
    d.x = e.clientX; d.t = now
  }
  const up = () => { drag.current.down = false; setDragging(false) }

  return (
    <div
      className={'hero-3d' + (ready || failed ? ' is-ready' : '') + (dragging ? ' is-dragging' : '')}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
    >
      <Boundary onFail={() => setFailed(true)}>
        <Canvas
          dpr={[1, 1.75]}
          camera={{ fov: 28, position: [0, 0.6, 14], near: 0.1, far: 60 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
        >
          <ambientLight intensity={0.7} color="#ffffff" />
          <directionalLight position={[5, 8, 6]} intensity={3.2} color="#ffffff" />
          <directionalLight position={[-6, 3, -5]} intensity={1.2} color="#ffd9bd" />
          <Environment resolution={128}>
            <Lightformer form="rect" intensity={3} position={[0, 5, 3]} scale={[10, 2, 1]} color="#ffffff" />
            <Lightformer form="rect" intensity={1.6} position={[-6, 1, 2]} scale={[2, 8, 1]} color="#fff3e8" />
            <Lightformer form="rect" intensity={1.6} position={[6, 0, -3]} scale={[2, 8, 1]} color="#ffb27a" />
            <Lightformer form="ring" intensity={1.2} position={[0, -3, -5]} scale={6} color="#ffffff" />
          </Environment>
          <Suspense fallback={null}>
            <Jet drag={drag} progress={progress} onReady={onReady} />
          </Suspense>
        </Canvas>
      </Boundary>
      {!failed && <p className="hero-3d-loading">LOADING F-01</p>}
      {!failed && <span className={'hero-3d-hint' + (touched ? ' is-hidden' : '')}>DRAG TO ROTATE</span>}
    </div>
  )
}

useGLTF.preload(MODEL)