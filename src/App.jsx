import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import partsManifest from './partsManifest.json'
import { buildSeed } from './data/seed.js'
import { computeAlerts, docState, evaluateTask, fleetRates, intervalText, limitText } from './utils/maintenance.js'
import { todayISO, fmtDate } from './utils/dates.js'
import { motion, MotionConfig, AnimatePresence, animate, useInView, useScroll, useSpring, useTransform, useMotionValue, useMotionValueEvent } from 'framer-motion'
import { createPortal } from 'react-dom'
import { useScrollReveal } from './hooks/useScrollReveal.js'

// Register ScrollTrigger before any component creates a scroll animation.
gsap.registerPlugin(ScrollTrigger)



const PARTS = partsManifest.parts

const STORE_KEY = 'aeronex-demo-state-v1'

function readData() {
  try {
    const saved = localStorage.getItem(STORE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (parsed && Array.isArray(parsed.aircraft) && Array.isArray(parsed.tasks) && parsed.settings) return parsed
    }
  } catch {}
  return buildSeed()
}

const NAV_LINKS = [
  ['home', 'Aircraft'],
  ['maintenance', 'Maintenance'],
  ['parts-story', 'Systems'],
]

function Navbar() {
  const { scrollY, scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 })
  const [hidden, setHidden] = useState(false)
  const [active, setActive] = useState('home')

  // Hide on scroll down, show on scroll up
  useMotionValueEvent(scrollY, 'change', latest => {
    const prev = scrollY.getPrevious() ?? 0
    setHidden(latest > prev && latest > 160)
  })

  // Highlight the section currently in view
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => entries.forEach(e => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -45% 0px' }
    )
    NAV_LINKS.forEach(([id]) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])

  return (
    <motion.header
      className="nav"
      initial={{ y: '-100%' }}
      animate={{ y: hidden ? '-100%' : 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <a className="brand" href="#home" aria-label="Aeronex F-01 home">AERONEX <b>F-01</b></a>
      <nav aria-label="Main navigation">
        {NAV_LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} className={active === id ? 'is-active' : ''}>{label}</a>
        ))}
      </nav>
      <a className="nav-status" href="#maintenance"><i /> MAINTENANCE CONTROL / 001</a>
      <motion.div className="nav-progress" style={{ scaleX: progress }} />
    </motion.header>
  )
}

const EASE = [0.22, 1, 0.36, 1]
const heroContainer = { hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.25 } } }
const heroRise = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } } }
const heroLine = { hidden: { y: '110%' }, show: { y: 0, transition: { duration: 1.1, ease: EASE } } }

function LandingHero() {
  const heroRef = useRef(null)
  const videoRef = useRef(null)
  const [videoReady, setVideoReady] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)

  // Parallax: video drifts slower than the page, text drifts up and fades
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const mediaY = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '-10%'])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const markReady = () => { setVideoReady(true); video.play().catch(() => {}) }
    const fail = () => setVideoFailed(true)
    video.addEventListener('loadeddata', markReady); video.addEventListener('error', fail)
    if (video.readyState >= 2) markReady()
    return () => { video.removeEventListener('loadeddata', markReady); video.removeEventListener('error', fail) }
  }, [])

  return (
    <section className="landing-hero" id="home" ref={heroRef}>
      <div className="hero-media" aria-hidden="true">
        <motion.div className="hero-parallax" style={{ y: mediaY, scale: 1.12 }}>
          <video ref={videoRef} className={videoReady ? 'hero-video is-ready' : 'hero-video'} src="/videos/f01-scroll-sequence.mp4" poster="/images/f01-hero.webp" autoPlay muted loop playsInline preload="auto" disablePictureInPicture />
          <div className="hero-shade" />
        </motion.div>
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
      {videoFailed && <div className="video-fallback">Aircraft film unavailable — showing the AERONEX visual identity.</div>}
    </section>
  )
}

const modules = [
  ['overview', '01', 'Aircraft overview'], ['schedule', '02', 'Maintenance schedule'],
  ['hours', '03', 'Flight-hour tracking'], ['inspections', '04', 'Inspection history'],
  ['documents', '05', 'Technical documents'], ['alerts', '06', 'Maintenance alerts'],
  ['analytics', '07', 'Maintenance analytics'],
]

const fmtNum = (v, d, suffix) => v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }) + suffix
const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function CountUp({ value }) {
  const ref = useRef(null)
  const seen = useInView(ref, { once: true, margin: '0px 0px -40px 0px' })
  const current = useRef(0)
  const parsed = useMemo(() => {
    const m = String(value).replace(/,/g, '').match(/^(-?\d+(?:\.\d+)?)(.*)$/)
    return m ? { n: parseFloat(m[1]), d: (m[1].split('.')[1] || '').length, suffix: m[2] } : null
  }, [value])
  const [text, setText] = useState(() => (parsed && !prefersReduced() ? fmtNum(0, parsed.d, parsed.suffix) : String(value)))

  useEffect(() => {
    if (!seen) return
    if (!parsed || prefersReduced()) { setText(String(value)); return }
    const c = animate(current.current, parsed.n, {
      duration: 1.2, ease: EASE,
      onUpdate: v => { current.current = v; setText(fmtNum(v, parsed.d, parsed.suffix)) },
      onComplete: () => setText(String(value)),
    })
    return () => c.stop()
  }, [seen, parsed, value])

  return <strong ref={ref}>{text}</strong>
}

function Metric({ label, value, note }) {
  return <article className="maint-metric"><span>{label}</span><CountUp value={value} /><small>{note}</small></article>
}

function Bar({ pct }) {
  return (
    <div className="bar-track">
      <motion.i initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, delay: 0.15, ease: EASE }} />
    </div>
  )
}

function Donut({ value }) {
  const [p, setP] = useState(0)
  useEffect(() => {
    if (prefersReduced()) { setP(value); return }
    const c = animate(0, value, { duration: 1.3, ease: EASE, onUpdate: setP })
    return () => c.stop()
  }, [value])
  return (
    <div className="analytics-donut" style={{ '--progress': `${p}%` }}>
      <div><strong>{Math.round(p)}%</strong><small>ON SCHEDULE</small></div>
    </div>
  )
}

function Modal({ open, onClose, label, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = e => e.key === 'Escape' && onClose()
    const prev = document.body.style.overflow
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="modal-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <motion.div className="modal-card" role="dialog" aria-modal="true" aria-label={label} onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, y: 28, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} transition={{ duration: 0.35, ease: EASE }}>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}

function MaintenanceDashboard() {
  const [data, setData] = useState(readData)
  const [active, setActive] = useState('overview')
  const [showScheduleForm, setShowScheduleForm] = useState(false)
  const [showFlightForm, setShowFlightForm] = useState(false)
  const [showInspectionForm, setShowInspectionForm] = useState(false)
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState(null)
  const [completeForm, setCompleteForm] = useState({ inspector: 'Maintenance team', findings: 'Task completed; refer to approved maintenance documentation.', result: 'Pass' })
  const [fileUrls, setFileUrls] = useState({})
  const [scheduleForm, setScheduleForm] = useState({ aircraftId: 'ac1', title: '', category: 'Scheduled check', ref: '', intervalHours: 0, intervalCycles: 0, intervalDays: 0 })
  const [flightForm, setFlightForm] = useState({ aircraftId: 'ac1', date: todayISO(), route: '', hours: '', cycles: '' })
  const [inspectionForm, setInspectionForm] = useState({ aircraftId: 'ac1', date: todayISO(), title: '', type: 'Inspection', inspector: '', result: 'Pass', findings: '', workOrder: '' })

  useEffect(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)) } catch {}
  }, [data])

  const rootRef = useRef(null)
  useScrollReveal(
    rootRef,
    '.maintenance-heading > *, .maint-sidebar, .maint-view-heading, .maint-metric, .maint-panel, .maintenance-disclaimer',
    [active]
  )
  useScrollReveal(rootRef, '.maint-table tbody tr', [active], { y: 10, stagger: 0.035, duration: 0.5 })
  const lastModal = useRef(null)
  if (modal) lastModal.current = modal
  const shown = modal || lastModal.current

  const rates = useMemo(() => fleetRates(data.flights), [data.flights])
  const aircraftById = useMemo(() => Object.fromEntries(data.aircraft.map(a => [a.id, a])), [data.aircraft])
  const taskRows = useMemo(() => data.tasks.map(task => {
    const ev = evaluateTask(task, aircraftById[task.aircraftId], rates[task.aircraftId], data.settings)
    return { ...task, ev, aircraft: aircraftById[task.aircraftId]?.reg || task.aircraftId }
  }).sort((a,b) => ({overdue:0,soon:1,ok:2}[a.ev.status] - {overdue:0,soon:1,ok:2}[b.ev.status]) || (a.ev.dueDays ?? 99999) - (b.ev.dueDays ?? 99999)), [data.tasks, aircraftById, rates, data.settings])
  const alerts = useMemo(() => computeAlerts(data, rates), [data, rates])
  const activeAlerts = alerts.filter(a => !data.dismissed.includes(a.id))
  const totalHours = data.aircraft.reduce((sum, a) => sum + a.hours, 0)
  const totalCycles = data.aircraft.reduce((sum, a) => sum + a.cycles, 0)
  const loggedHours = data.flights.reduce((sum, f) => sum + f.hours, 0)
  const completedTasks = data.inspections.filter(i => i.taskId).length
  const dueSoon = taskRows.filter(t => t.ev.status === 'soon').length
  const overdue = taskRows.filter(t => t.ev.status === 'overdue').length
  const completedCount = taskRows.filter(t => t.ev.status === 'ok').length
  const completionRate = taskRows.length ? Math.round(completedCount / taskRows.length * 100) : 0
  const title = modules.find(item => item[0] === active)?.[2]

  const update = (key, value) => setData(prev => ({ ...prev, [key]: value }))
  const notify = message => { setToast(message); window.setTimeout(() => setToast(''), 2600) }
  const addSchedule = e => {
    e.preventDefault()
    const ac = aircraftById[scheduleForm.aircraftId]
    const task = { ...scheduleForm, id: `t-new-${Date.now()}`, intervalHours: Number(scheduleForm.intervalHours), intervalCycles: Number(scheduleForm.intervalCycles), intervalDays: Number(scheduleForm.intervalDays), lastDate: todayISO(), lastHours: ac.hours, lastCycles: ac.cycles }
    update('tasks', [...data.tasks, task])
    setShowScheduleForm(false); setScheduleForm({ aircraftId:'ac1', title:'', category:'Scheduled check', ref:'', intervalHours:0, intervalCycles:0, intervalDays:0 }); notify('Maintenance task added')
  }
  const addFlight = e => {
    e.preventDefault()
    const hours = Number(flightForm.hours), cycles = Number(flightForm.cycles)
    if (!(hours > 0) || !(cycles >= 0)) return
    const flight = { ...flightForm, id:`fl-new-${Date.now()}`, hours, cycles }
    update('flights', [flight, ...data.flights])
    update('aircraft', data.aircraft.map(a => a.id === flight.aircraftId ? { ...a, hours: Math.round((a.hours + hours)*10)/10, cycles: a.cycles + cycles } : a))
    setShowFlightForm(false); setFlightForm({ aircraftId:'ac1', date:todayISO(), route:'', hours:'', cycles:'' }); notify('Flight logged and aircraft counters updated')
  }
  const addInspection = e => {
    e.preventDefault()
    update('inspections', [{ ...inspectionForm, id:`i-new-${Date.now()}`, taskId:'', hours:aircraftById[inspectionForm.aircraftId]?.hours || 0 }, ...data.inspections])
    setShowInspectionForm(false); setInspectionForm({ aircraftId:'ac1', date:todayISO(), title:'', type:'Inspection', inspector:'', result:'Pass', findings:'', workOrder:'' }); notify('Inspection record saved')
  }
  const completeTask = task => {
    setCompleteForm({ inspector: 'Maintenance team', findings: 'Task completed; refer to approved maintenance documentation.', result: 'Pass' })
    setModal({ type: 'complete', task })
  }
  const submitComplete = e => {
    e.preventDefault()
    const task = modal.task
    const ac = aircraftById[task.aircraftId]
    const workOrder = `WO-${Date.now().toString().slice(-6)}`
    update('tasks', data.tasks.map(t => t.id === task.id ? { ...t, lastDate: todayISO(), lastHours: ac.hours, lastCycles: ac.cycles } : t))
    update('inspections', [{ id: `i-complete-${Date.now()}`, aircraftId: ac.id, taskId: task.id, title: task.title, type: task.category, date: todayISO(), inspector: completeForm.inspector, result: completeForm.result, findings: completeForm.findings, workOrder, hours: ac.hours }, ...data.inspections])
    setModal(null)
    notify('Task interval reset and inspection history updated')
  }
  const removeFlight = flight => setModal({
    type: 'confirm', title: 'Remove flight log?', confirmLabel: 'Remove',
    message: 'This removes the flight and reverses its hours and cycles from the aircraft totals.',
    onConfirm: () => {
      update('flights', data.flights.filter(f => f.id !== flight.id))
      update('aircraft', data.aircraft.map(a => a.id === flight.aircraftId ? { ...a, hours: Math.max(0, Math.round((a.hours - flight.hours) * 10) / 10), cycles: Math.max(0, a.cycles - flight.cycles) } : a))
      notify('Flight log removed and counters reversed')
    },
  })
  const uploadDocument = e => {
    const file = e.target.files?.[0]; if (!file) return
    const id = `d-upload-${Date.now()}`, url = URL.createObjectURL(file)
    setFileUrls(prev => ({ ...prev, [id]:url }))
    update('docs', [{ id, aircraftId:'ac1', title:file.name, category:'Uploaded document', ref:'LOCAL UPLOAD', issued:todayISO(), expires:'', status:'Current', fileName:file.name, notes:'Added in this browser session.' }, ...data.docs])
    notify('Document added to this browser session'); e.target.value=''
  }
  const dismissAlert = id => update('dismissed', [...new Set([...data.dismissed, id])])
  const resetDemo = () => setModal({
    type: 'confirm', title: 'Restore demo data?', confirmLabel: 'Restore',
    message: 'This restores the original Aeronex demo records. All local changes will be lost.',
    onConfirm: () => { setData(buildSeed()); notify('Original Aeronex demo records restored') },
  })
  const aircraftName = id => aircraftById[id]?.reg || id
  const statusLabel = status => status === 'overdue' ? 'Overdue' : status === 'soon' ? 'Due soon' : 'On schedule'
  const docStatus = doc => docState(doc, data.settings)
  const totalTasks = data.tasks.length
  const weeklyHours = data.flights.filter(f => f.date >= new Date(Date.now()-7*86400000).toISOString().slice(0,10)).reduce((s,f)=>s+f.hours,0)

  return (
    <section className="maintenance-shell" id="maintenance" ref={rootRef}>
      <div className="maintenance-heading">
        <div><span className="maint-kicker">AERONEX / OPERATIONS SUITE / 01</span><h2>MAINTENANCE<br /><em>CONTROL.</em></h2><p>Aircraft servicing, inspection records and fleet readiness in one operational workspace.</p></div>
        <div className="maint-heading-status"><i /> AERONEX DEMO RECORDS <small>LOCAL DEMO DATA</small></div>
      </div>
      <div className="maintenance-layout">
        <aside className="maint-sidebar">
          <div className="maint-sidebar-label">WORKSPACE / MODULES</div>
          {modules.map(([key, number, label]) => (
            <button key={key} className={active===key?'active':''} onClick={()=>setActive(key)}>
              {active===key && <motion.i layoutId="maint-active" className="maint-active-bar" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <span>{number}</span>{label}<b>↗</b>
            </button>
          ))}
          <div className="maint-sidebar-foot">FLEET / {data.aircraft.length} AIRCRAFT<br/>RECORDSET / AERONEX DEMO</div>
        </aside>
        <div className="maint-main">
          <div className="maint-view-heading"><div><span className="maint-kicker">MAINTENANCE MANAGEMENT / {modules.findIndex(item=>item[0]===active)+1}</span><h3>{title}</h3></div><span className="maint-date">{new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</span></div>

          {active==='overview' && <>
            <div className="maint-metrics">
              <Metric label="REGISTERED AIRCRAFT" value={data.aircraft.length} note="Aeronex demo fleet records"/>
              <Metric label="TOTAL FLEET HOURS" value={totalHours.toLocaleString('en-IN',{maximumFractionDigits:1})} note="Airframe accumulated hours"/>
              <Metric label="TOTAL FLIGHT CYCLES" value={totalCycles.toLocaleString('en-IN')} note="Airframe cycles"/>
              <Metric label="OPEN MAINTENANCE ALERTS" value={activeAlerts.length} note={`${overdue} overdue · ${dueSoon} due soon`}/>
            </div>
            <div className="maint-panel">
              <div className="maint-panel-head"><div><span>FLEET REGISTER / AERONEX DEMO</span><h4>Aircraft overview</h4></div><span className="maint-count">{data.aircraft.length} AIRCRAFT</span></div>
              <div className="maint-table-wrap"><table className="maint-table"><thead><tr><th>Registration / Aircraft type</th><th>MSN / Year</th><th>Base</th><th>Flight hours</th><th>Cycles</th><th>Status</th></tr></thead><tbody>{data.aircraft.map(a=><tr key={a.id}><td><b>{a.reg}</b><small>{a.type}</small></td><td>{a.msn} / {a.year}</td><td>{a.base}</td><td>{a.hours.toLocaleString('en-IN',{maximumFractionDigits:1})} h</td><td>{a.cycles.toLocaleString('en-IN')}</td><td><span className={'status-pill '+(a.status==='Active'?'good':a.status==='AOG'?'bad':'warn')}>{a.status}</span></td></tr>)}</tbody></table></div>
            </div>
            <div className="maint-two-col">
              <div className="maint-panel"><div className="maint-panel-head"><div><span>MAINTENANCE CONTROL</span><h4>Next due tasks</h4></div><button className="text-action" onClick={()=>setActive('schedule')}>View schedule ↗</button></div>{taskRows.slice(0,5).map(t=><div className="maint-list-row" key={t.id}><div><b>{t.title}</b><small>{t.aircraft} · {limitText(t.ev.driver)} · {intervalText(t)}</small></div><span className={'status-pill '+(t.ev.status==='overdue'?'bad':t.ev.status==='soon'?'warn':'good')}>{statusLabel(t.ev.status)}</span></div>)}</div>
              <div className="maint-panel"><div className="maint-panel-head"><div><span>DOCUMENT CONTROL</span><h4>Certificate status</h4></div><button className="text-action" onClick={()=>setActive('documents')}>View docs ↗</button></div>{data.docs.filter(d=>['expired','expiring','superseded'].includes(docStatus(d))).slice(0,5).map(d=><div className="maint-list-row" key={d.id}><div><b>{d.title}</b><small>{aircraftName(d.aircraftId)} · {d.ref}</small></div><span className="status-pill warn">{docStatus(d)}</span></div>)}{!data.docs.some(d=>['expired','expiring','superseded'].includes(docStatus(d)))&&<p className="empty-state">No expired or expiring certificates.</p>}<p className="maint-note">{data.docs.length} controlled documents in the source register.</p></div>
            </div>
          </>}

          {active==='schedule' && <div className="maint-panel"><div className="maint-panel-head"><div><span>FH / FC / CALENDAR INTERVALS</span><h4>Maintenance schedule</h4></div><button className="maint-primary" onClick={()=>setShowScheduleForm(!showScheduleForm)}>+ Add task</button></div>
            {showScheduleForm && <form className="maint-form" onSubmit={addSchedule}>
              <label>Aircraft<select value={scheduleForm.aircraftId} onChange={e=>setScheduleForm({...scheduleForm,aircraftId:e.target.value})}>{data.aircraft.map(a=><option value={a.id} key={a.id}>{a.reg} — {a.type}</option>)}</select></label>
              <label>Task title<input required value={scheduleForm.title} onChange={e=>setScheduleForm({...scheduleForm,title:e.target.value})} placeholder="e.g. A-check"/></label>
              <label>Category<select value={scheduleForm.category} onChange={e=>setScheduleForm({...scheduleForm,category:e.target.value})}>{['Scheduled check','Inspection','Test','Regulatory'].map(x=><option key={x}>{x}</option>)}</select></label>
              <label>Reference<input value={scheduleForm.ref} onChange={e=>setScheduleForm({...scheduleForm,ref:e.target.value})} placeholder="AMM reference"/></label>
              <label>Interval (flight hours)<input type="number" min="0" value={scheduleForm.intervalHours} onChange={e=>setScheduleForm({...scheduleForm,intervalHours:e.target.value})}/></label>
              <label>Interval (flight cycles)<input type="number" min="0" value={scheduleForm.intervalCycles} onChange={e=>setScheduleForm({...scheduleForm,intervalCycles:e.target.value})}/></label>
              <label>Interval (calendar days)<input type="number" min="0" value={scheduleForm.intervalDays} onChange={e=>setScheduleForm({...scheduleForm,intervalDays:e.target.value})}/></label>
              <button className="maint-primary" type="submit">Save maintenance task</button>
            </form>}
            <div className="maint-table-wrap"><table className="maint-table"><thead><tr><th>Task / Aircraft</th><th>Reference</th><th>Interval</th><th>Remaining</th><th>Projected due</th><th>Status / Action</th></tr></thead><tbody>{taskRows.map(t=><tr key={t.id}><td><b>{t.title}</b><small>{t.aircraft} · {t.category}</small></td><td>{t.ref||'—'}</td><td>{intervalText(t)}</td><td>{limitText(t.ev.driver)}</td><td>{t.ev.dueDate?fmtDate(t.ev.dueDate):'Not projected'}</td><td><span className={'status-pill '+(t.ev.status==='overdue'?'bad':t.ev.status==='soon'?'warn':'good')}>{statusLabel(t.ev.status)}</span><button className="text-action" onClick={()=>completeTask(t)}>Record completion</button></td></tr>)}</tbody></table></div>
          </div>}

          {active==='hours' && <>
            <div className="maint-metrics"><Metric label="FLIGHT LOG ENTRIES" value={data.flights.length.toLocaleString('en-IN')} note="150-day generated source log"/><Metric label="FLEET FLIGHT HOURS" value={`${totalHours.toLocaleString('en-IN',{maximumFractionDigits:1})} h`} note="Accumulated aircraft hours"/><Metric label="FLIGHT CYCLES" value={totalCycles.toLocaleString('en-IN')} note="Accumulated aircraft cycles"/><Metric label="HOURS / LAST 7 DAYS" value={`${weeklyHours.toFixed(1)} h`} note="Based on flight records"/></div>
            <div className="maint-panel"><div className="maint-panel-head"><div><span>FLIGHT OPERATIONS / AIRFRAME COUNTERS</span><h4>Flight-hour tracking</h4></div><button className="maint-primary" onClick={()=>setShowFlightForm(!showFlightForm)}>+ Log flight</button></div>
              {showFlightForm&&<form className="maint-form" onSubmit={addFlight}><label>Aircraft<select value={flightForm.aircraftId} onChange={e=>setFlightForm({...flightForm,aircraftId:e.target.value})}>{data.aircraft.map(a=><option key={a.id} value={a.id}>{a.reg}</option>)}</select></label><label>Flight date<input type="date" required value={flightForm.date} onChange={e=>setFlightForm({...flightForm,date:e.target.value})}/></label><label>Route<input required value={flightForm.route} onChange={e=>setFlightForm({...flightForm,route:e.target.value})} placeholder="BLR-DEL-BLR"/></label><label>Flight hours<input type="number" min=".1" step=".1" required value={flightForm.hours} onChange={e=>setFlightForm({...flightForm,hours:e.target.value})}/></label><label>Flight cycles<input type="number" min="0" step="1" required value={flightForm.cycles} onChange={e=>setFlightForm({...flightForm,cycles:e.target.value})}/></label><button className="maint-primary" type="submit">Save flight log</button></form>}
              <div className="maint-table-wrap"><table className="maint-table"><thead><tr><th>Date</th><th>Aircraft</th><th>Route</th><th>Flight hours</th><th>Cycles</th><th>Action</th></tr></thead><tbody>{[...data.flights].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,100).map(f=><tr key={f.id}><td>{fmtDate(f.date)}</td><td>{aircraftName(f.aircraftId)}</td><td>{f.route}</td><td>{f.hours.toFixed(1)} h</td><td>{f.cycles}</td><td><button className="text-action" onClick={()=>removeFlight(f)}>Remove</button></td></tr>)}</tbody></table></div><p className="maint-note">Showing the latest 100 of {data.flights.length.toLocaleString('en-IN')} source flight records.</p>
            </div>
          </>}

          {active==='inspections' && <div className="maint-panel"><div className="maint-panel-head"><div><span>QUALITY / COMPLIANCE RECORDS</span><h4>Inspection history</h4></div><button className="maint-primary" onClick={()=>setShowInspectionForm(!showInspectionForm)}>+ Add inspection</button></div>
            {showInspectionForm&&<form className="maint-form" onSubmit={addInspection}><label>Aircraft<select value={inspectionForm.aircraftId} onChange={e=>setInspectionForm({...inspectionForm,aircraftId:e.target.value})}>{data.aircraft.map(a=><option key={a.id} value={a.id}>{a.reg}</option>)}</select></label><label>Inspection date<input type="date" required value={inspectionForm.date} onChange={e=>setInspectionForm({...inspectionForm,date:e.target.value})}/></label><label>Inspection title<input required value={inspectionForm.title} onChange={e=>setInspectionForm({...inspectionForm,title:e.target.value})}/></label><label>Inspection type<input required value={inspectionForm.type} onChange={e=>setInspectionForm({...inspectionForm,type:e.target.value})}/></label><label>Inspector<input required value={inspectionForm.inspector} onChange={e=>setInspectionForm({...inspectionForm,inspector:e.target.value})}/></label><label>Result<select value={inspectionForm.result} onChange={e=>setInspectionForm({...inspectionForm,result:e.target.value})}><option>Pass</option><option>Pass with findings</option><option>Fail</option></select></label><label>Work order<input value={inspectionForm.workOrder} onChange={e=>setInspectionForm({...inspectionForm,workOrder:e.target.value})}/></label><label>Findings<input value={inspectionForm.findings} onChange={e=>setInspectionForm({...inspectionForm,findings:e.target.value})}/></label><button className="maint-primary" type="submit">Save inspection</button></form>}
            <div className="maint-table-wrap"><table className="maint-table"><thead><tr><th>Date / Aircraft</th><th>Inspection</th><th>Inspector</th><th>Result</th><th>Work order</th><th>Findings</th></tr></thead><tbody>{[...data.inspections].sort((a,b)=>b.date.localeCompare(a.date)).map(i=><tr key={i.id}><td><b>{fmtDate(i.date)}</b><small>{aircraftName(i.aircraftId)}</small></td><td>{i.title}<small>{i.type}</small></td><td>{i.inspector}</td><td><span className={'status-pill '+(i.result==='Pass'?'good':i.result==='Fail'?'bad':'warn')}>{i.result}</span></td><td>{i.workOrder||'—'}</td><td>{i.findings}</td></tr>)}</tbody></table></div>
          </div>}

          {active==='documents' && <div className="maint-panel"><div className="maint-panel-head"><div><span>CONTROLLED INFORMATION / CERTIFICATES / DIRECTIVES</span><h4>Technical documentation</h4></div><label className="maint-primary upload-button">↑ Upload file<input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg" onChange={uploadDocument}/></label></div>
            <p className="maint-note">Aeronex demo document register with certificate references, issue dates, expiry dates and status.</p>
            <div className="maint-table-wrap"><table className="maint-table"><thead><tr><th>Document</th><th>Aircraft</th><th>Category / Reference</th><th>Issued</th><th>Expires</th><th>Status</th><th>File / Notes</th></tr></thead><tbody>{data.docs.map(d=><tr key={d.id}><td><b>{d.title}</b></td><td>{aircraftName(d.aircraftId)}</td><td>{d.category}<small>{d.ref}</small></td><td>{fmtDate(d.issued)}</td><td>{d.expires?fmtDate(d.expires):'No expiry'}</td><td><span className={'status-pill '+(docStatus(d)==='current'?'good':docStatus(d)==='superseded'?'warn':'bad')}>{docStatus(d)}</span></td><td><b>{d.fileName}</b><small>{d.notes}</small>{fileUrls[d.id]&&<a href={fileUrls[d.id]} download={d.fileName}>Download</a>}</td></tr>)}</tbody></table></div>
          </div>}

          {active==='alerts' && <div className="maint-panel"><div className="maint-panel-head"><div><span>GENERATED FROM FH / FC / CALENDAR / DOCUMENT LIMITS</span><h4>Maintenance alerts</h4></div><span className="maint-count">{activeAlerts.length} ACTIVE ALERTS</span></div>
            {activeAlerts.map(a=><div className="alert-row" key={a.id}><span className="alert-mark">!</span><div><b>{a.title}</b><small>{aircraftName(a.aircraftId)} · {a.category} · {a.detail}</small></div><span className={'status-pill '+(a.severity==='critical'?'bad':'warn')}>{a.severity}</span><button className="text-action" onClick={()=>dismissAlert(a.id)}>Acknowledge</button></div>)}
            {!activeAlerts.length&&<p className="empty-state">No active maintenance alerts.</p>}
            <div className="maint-panel-head" style={{marginTop:'1.5rem'}}><div><span>ALERT THRESHOLDS</span><h4>Planning margins</h4></div></div>
            <form className="maint-form" onSubmit={e=>{e.preventDefault();notify('Alert thresholds saved')}}>
              <label>Warn before (flight hours)<input type="number" value={data.settings.warnHours} onChange={e=>update('settings',{...data.settings,warnHours:Number(e.target.value)})}/></label>
              <label>Warn before (flight cycles)<input type="number" value={data.settings.warnCycles} onChange={e=>update('settings',{...data.settings,warnCycles:Number(e.target.value)})}/></label>
              <label>Warn before (calendar days)<input type="number" value={data.settings.warnDays} onChange={e=>update('settings',{...data.settings,warnDays:Number(e.target.value)})}/></label>
              <label>Document expiry warning (days)<input type="number" value={data.settings.docWarnDays} onChange={e=>update('settings',{...data.settings,docWarnDays:Number(e.target.value)})}/></label>
            </form>
            <button className="text-action" onClick={resetDemo}>Reset demo data to Aeronex sample records</button>
          </div>}

          {active==='analytics' && <>
            <div className="maint-metrics"><Metric label="TASKS IN REGISTER" value={totalTasks} note="All scheduled maintenance plans"/><Metric label="OVERDUE TASKS" value={overdue} note="At least one interval exceeded"/><Metric label="DUE SOON TASKS" value={dueSoon} note="Inside configured warning margin"/><Metric label="INSPECTION RECORDS" value={data.inspections.length} note="Completed and ad-hoc records"/></div>
            <div className="maint-two-col">
              <div className="maint-panel"><div className="maint-panel-head"><div><span>MAINTENANCE STATUS</span><h4>Task interval health</h4></div></div><Donut value={completionRate}/><div className="analytics-legend"><span><i className="legend-done"/> On schedule · {completedCount}</span><span><i className="legend-warn"/> Due soon · {dueSoon}</span><span><i className="legend-bad"/> Overdue · {overdue}</span></div></div>
              <div className="maint-panel"><div className="maint-panel-head"><div><span>FLEET UTILISATION</span><h4>Airframe flight hours</h4></div></div>{data.aircraft.map(a=><div className="bar-row" key={a.id}><div><b>{a.reg}</b><span>{a.hours.toLocaleString('en-IN',{maximumFractionDigits:1})} FH</span></div><Bar pct={a.hours/Math.max(1,...data.aircraft.map(x=>x.hours))*100}/></div>)}</div>
            </div>
            <div className="maint-panel"><div className="maint-panel-head"><div><span>INSPECTION OUTCOMES</span><h4>Recorded inspection results</h4></div></div>{['Pass','Pass with findings','Fail'].map(result=>{const count=data.inspections.filter(i=>i.result===result).length;return <div className="bar-row" key={result}><div><b>{result}</b><span>{count} records</span></div><Bar pct={data.inspections.length?count/data.inspections.length*100:0}/></div>})}</div>
          </>}
        </div>
      </div>
      <AnimatePresence>
        {toast && (
          <motion.div key={toast} className="maint-toast" role="status"
            initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.35, ease: EASE }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <Modal open={!!modal} onClose={() => setModal(null)} label={shown?.type === 'complete' ? 'Record task completion' : shown?.title}>
        {shown?.type === 'confirm' && (
          <>
            <span className="maint-kicker">CONFIRM ACTION</span>
            <h4>{shown.title}</h4>
            <p>{shown.message}</p>
            <div className="modal-actions">
              <button className="text-action" onClick={() => setModal(null)}>Cancel</button>
              <button className="maint-primary" onClick={() => { shown.onConfirm(); setModal(null) }}>{shown.confirmLabel}</button>
            </div>
          </>
        )}
        {shown?.type === 'complete' && (
          <>
            <span className="maint-kicker">INSPECTION RECORD</span>
            <h4>Record completion</h4>
            <p>{shown.task.title} · {aircraftName(shown.task.aircraftId)}</p>
            <form className="maint-form modal-form" onSubmit={submitComplete}>
              <label>Inspector name<input required value={completeForm.inspector} onChange={e => setCompleteForm({ ...completeForm, inspector: e.target.value })} /></label>
              <label>Result
                <select value={completeForm.result} onChange={e => setCompleteForm({ ...completeForm, result: e.target.value })}>
                  <option>Pass</option><option>Pass with findings</option>
                </select>
              </label>
              <label style={{ gridColumn: '1 / -1' }}>Findings<input value={completeForm.findings} onChange={e => setCompleteForm({ ...completeForm, findings: e.target.value })} /></label>
              <div className="modal-actions">
                <button type="button" className="text-action" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="maint-primary">Save and reset interval</button>
              </div>
            </form>
          </>
        )}
      </Modal>
      <p className="maintenance-disclaimer">DEMONSTRATION DATA ONLY · FICTIONAL RECORDS · NOT FOR AIRWORTHINESS OR RELEASE-TO-SERVICE DECISIONS</p>
    </section>
  )
}

const copyVariants = {
  enter: dir => ({ opacity: 0, y: dir * 32 }),
  center: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, when: 'beforeChildren', staggerChildren: 0.07 } },
  exit: dir => ({ opacity: 0, y: dir * -24, transition: { duration: 0.22, ease: 'easeIn' } }),
}
const copyChild = {
  enter: { opacity: 0, y: 16 },
  center: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
}

function PartsStory() {
  const sectionRef = useRef(null)
  const filmRef = useRef(null)
  const triggerRef = useRef(null)
  const lastIndex = useRef(-1)
  const direction = useRef(1)
  const progress = useMotionValue(0)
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
      id: 'aeronex-parts-film', trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.65, invalidateOnRefresh: true,
      onUpdate(self) {
        if (film.duration && Number.isFinite(film.duration)) {
          const target = startAt + self.progress * (Math.min(endAt, film.duration - 0.08) - startAt)
          if (Math.abs(film.currentTime - target) > 0.025) film.currentTime = target
        }
        progress.set(self.progress)
        const nextIndex = Math.min(PARTS.length - 1, Math.floor(self.progress * PARTS.length))
        if (lastIndex.current !== nextIndex) {
          direction.current = nextIndex > lastIndex.current ? 1 : -1
          lastIndex.current = nextIndex
          setActiveIndex(nextIndex)
        }
      },
    })
    triggerRef.current = trigger

    // The page height changes (dashboard tabs, forms, new rows), so keep scroll positions in sync
    let timer
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => ScrollTrigger.refresh(), 150) })
    ro.observe(document.body)

    return () => { clearTimeout(timer); ro.disconnect(); trigger.kill(); triggerRef.current = null }
  }, [filmReady, progress])

  // Jump the page to the scroll position that shows part i
  const goTo = i => {
    const st = triggerRef.current
    if (!st) return
    const y = st.start + ((i + 0.5) / PARTS.length) * (st.end - st.start)
    window.scrollTo({ top: y, behavior: prefersReduced() ? 'auto' : 'smooth' })
  }

  return (
    <section className="parts-film-story" id="parts-story" ref={sectionRef}>
      <div className="parts-film-sticky">
        <div className="parts-film-visual">
          <video ref={filmRef} className="parts-film" src="/videos/f01-scroll-sequence.mp4" poster="/images/f01-fighter-hero.webp" muted playsInline preload="auto" aria-label="AERONEX F-01 aircraft cinematic component reveal" />
          <div className="parts-film-vignette" />
          <div className="parts-film-topline"><span /> AERONEX F-01 <i> / </i> COMPONENT STUDY</div>
          <div className="parts-film-corner">SCROLL TO INSPECT <b>↓</b></div>
        </div>
        <aside className="parts-film-panel" aria-live="polite">
          <div className="parts-film-overline">
            AIRCRAFT SYSTEMS{' '}
            <motion.span key={activeIndex} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }}>
              — {String(activeIndex + 1).padStart(2, '0')} / {PARTS.length}
            </motion.span>
          </div>
          <div className="parts-film-progress"><motion.span style={{ scaleX: progress }} /></div>

          <div className="parts-film-chips" aria-label="Jump to component">
            {PARTS.map((part, i) => (
              <button key={part.key} type="button" title={part.name} aria-label={`Show ${part.name}`} aria-current={i === activeIndex ? 'true' : undefined}
                className={i === activeIndex ? 'is-active' : ''} onClick={() => goTo(i)}>
                {String(i + 1).padStart(2, '0')}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait" initial={false} custom={direction.current}>
            <motion.div className="parts-film-copy" key={activePart.key} custom={direction.current} variants={copyVariants} initial="enter" animate="center" exit="exit">
              <motion.span className="parts-film-category" variants={copyChild}>{activePart.category}</motion.span>
              <motion.h2 variants={copyChild}>{activePart.name}</motion.h2>
              <motion.p variants={copyChild}>{activePart.description}</motion.p>
              <motion.div className="parts-film-function" variants={copyChild}><span>FUNCTION / SPECIALITY</span><p>{activePart.function}</p></motion.div>
            </motion.div>
          </AnimatePresence>

          <div className="parts-film-footer"><span>F-01 / TECHNICAL OVERVIEW</span><span>SCROLL TO CONTINUE</span></div>
        </aside>
      </div>
    </section>
  )
}

function About() {
  const ref = useRef(null)
  useScrollReveal(ref, ':scope > *', [], { y: 36, stagger: 0.12, duration: 0.9 })
  return (
    <section className="about-section" id="about" ref={ref}>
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
    <MotionConfig reducedMotion="user">
      <div className="site-shell"><Navbar /><main><LandingHero /><MaintenanceDashboard /><PartsStory /><About /></main></div>
    </MotionConfig>
  )
}