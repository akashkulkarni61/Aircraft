import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import partsManifest from './partsManifest.json'
import { buildSeed } from './data/seed.js'
import { computeAlerts, docState, evaluateTask, fleetRates, intervalText, limitText } from './utils/maintenance.js'
import { todayISO, fmtDate, weekStart } from './utils/dates.js'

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

function Navbar() {
  return (
    <header className="nav">
      <a className="brand" href="#home" aria-label="Aeronex F-01 home">AERONEX <b>F-01</b></a>
      <nav aria-label="Main navigation">
        <a href="#home">Aircraft</a><a href="#parts-story">Systems</a><a href="#maintenance">Maintenance</a>
      </nav>
      <a className="nav-status" href="#maintenance"><i /> MAINTENANCE CONTROL / 001</a>
    </header>
  )
}

const Hero3D = lazy(() => import('./components/Hero3D.jsx'))

// Page-scroll progress (0..1) over the hero, shaped like a framer-motion value so Hero3D can read .get()
function useHeroProgress(ref) {
  const prog = useRef({ v: 0, get() { return this.v } })
  useEffect(() => {
    const on = () => {
      const el = ref.current; if (!el) return
      const r = el.getBoundingClientRect()
      prog.current.v = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)))
    }
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [ref])
  return prog.current
}

function LandingHero() {
  const heroRef = useRef(null)
  const progress = useHeroProgress(heroRef)
  return (
    <section className="landing-hero" id="home" ref={heroRef}>
      <div className="hero-media" role="img" aria-label="Interactive 3D model of the fighter aircraft. Drag to rotate.">
        <Suspense fallback={<div className="hero-3d"><p className="hero-3d-loading">LOADING F-01</p></div>}>
          <Hero3D progress={progress} />
        </Suspense>
      </div>
      <div className="hero-content">
        <span className="eyebrow"><i /> AERONEX / FLIGHT SYSTEMS / 001</span>
        <h1>FIGHTER<br /><em>ONE.</em></h1>
        <p className="hero-lead">Engineered presence. Precision in every system.</p>
        <a className="hero-cta" href="#maintenance">Open maintenance control <span>↘</span></a>
      </div>
      <div className="hero-bottom"><span>CONCEPT AIRCRAFT / F-01</span><span>MAINTENANCE PLANNING INTERFACE</span></div>
    </section>
  )
}

const modules = [
  ['overview', '01', 'Aircraft overview'], ['schedule', '02', 'Maintenance schedule'],
  ['hours', '03', 'Flight-hour tracking'], ['inspections', '04', 'Inspection history'],
  ['documents', '05', 'Technical documents'], ['alerts', '06', 'Maintenance alerts'],
  ['analytics', '07', 'Maintenance analytics'],
]

function Metric({ label, value, note }) {
  return <article className="maint-metric"><span>{label}</span><strong>{value}</strong><small>{note}</small></article>
}


/* ---------- v9: reference-style dashboard widgets (plain SVG, no libraries) ---------- */
const Ico = ({ d }) => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
const ICONS = {
  plane: <><path d="M10.5 13.5 3 11l1-2 8 .5L16 5a1.6 1.6 0 0 1 2.5 2l-3 4.5 4 .5-.5 2-5.5.5-3 5-2-.5 1-5Z"/></>,
  check: <><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>,
  alert: <><path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17v.01"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  gauge: <><path d="M4 16a8 8 0 1 1 16 0"/><path d="m12 16 4-5"/></>,
  cal: <><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/></>,
  file: <><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></>,
  search: <><circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/></>,
  chart: <><path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/></>,
  wrench: <><path d="M14 6a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9a4 4 0 0 0-2-2Z"/></>,
}
function Kpi({ icon, label, value, delta, tone = 'olive', up }) {
  return <div className={'kpi kpi-' + tone}><span className="kpi-ico"><Ico d={ICONS[icon]} /></span><div><small>{label}</small><b>{value}</b>{delta && <em className={up === false ? 'dn' : 'up'}>{up === undefined ? '' : up ? '▲ ' : '▼ '}{delta}</em>}</div></div>
}
function Gauge({ value, label }) {
  const r = 80, c = Math.PI * r, off = c * (1 - value / 100)
  const col = value >= 75 ? '#2fbf8f' : value >= 50 ? '#f2b33d' : 'var(--accent)'
  return <div className="gauge"><svg viewBox="0 0 200 118" role="img" aria-label={`${label} ${value}%`}>
    <path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke="rgba(160,200,240,.12)" strokeWidth="16" strokeLinecap="round"/>
    <path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke={col} strokeWidth="16" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={off} style={{ transition: 'stroke-dashoffset 1s ease' }}/>
  </svg><div className="gauge-val"><b>{value}%</b><small>{label}</small></div></div>
}
function Donut({ parts, center, unit = 'tasks' }) {
  const total = parts.reduce((s, p) => s + p.v, 0) || 1, r = 52, c = 2 * Math.PI * r
  let acc = 0
  return <div className="donut2"><svg viewBox="0 0 140 140"><circle cx="70" cy="70" r={r} fill="none" stroke="rgba(160,200,240,.1)" strokeWidth="18"/>
    {parts.map(p => { const len = p.v / total * c, el = <circle key={p.n} cx="70" cy="70" r={r} fill="none" stroke={p.c} strokeWidth="18" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc} transform="rotate(-90 70 70)"/>; acc += len; return el })}
  </svg><div className="donut2-c"><b>{center}</b><small>{unit}</small></div></div>
}
function LineChart({ labels, values, unit }) {
  const W = 420, H = 190, pl = 34, pb = 26, pt = 14, n = values.length
  const max = Math.max(...values, 1) * 1.15
  const X = i => pl + (n === 1 ? 0 : i * (W - pl - 10) / (n - 1)), Y = v => pt + (H - pt - pb) * (1 - v / max)
  const pts = values.map((v, i) => [X(i), Y(v)])
  const line = pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ')
  const area = line + ` L${X(n - 1)} ${H - pb} L${X(0)} ${H - pb}Z`
  return <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Flight hours trend">
    <defs><linearGradient id="lg9" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5eb0f0" stopOpacity=".28"/><stop offset="1" stopColor="#5eb0f0" stopOpacity="0"/></linearGradient></defs>
    {[0, .5, 1].map(f => <g key={f}><line x1={pl} x2={W - 6} y1={Y(max * f)} y2={Y(max * f)} stroke="rgba(160,200,240,.12)" strokeDasharray="3 4"/><text x={pl - 6} y={Y(max * f) + 4} textAnchor="end">{Math.round(max * f)}</text></g>)}
    <path d={area} fill="url(#lg9)"/><path d={line} fill="none" stroke="#5eb0f0" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" className="chart-line"/>
    {pts.map((q, i) => <g key={i}><circle cx={q[0]} cy={q[1]} r="4" fill="#123a63" stroke="#5eb0f0" strokeWidth="2.2"><title>{labels[i]}: {values[i].toFixed(0)} {unit}</title></circle><text x={q[0]} y={H - 7} textAnchor="middle">{labels[i]}</text></g>)}
  </svg>
}
function HBars({ rows }) {
  const max = Math.max(...rows.map(r => r.v), 1)
  return <div className="hbars">{rows.map(r => <div className="hbar" key={r.n}><span>{r.n}</span><i><b style={{ width: Math.max(r.v / max * 100, r.v ? 6 : 0) + '%', background: r.c }}/></i><em>{r.v}</em></div>)}</div>
}
function PlaneMark() { return <svg viewBox="0 0 120 60" aria-hidden="true"><path d="M8 32 52 28 78 6l8 2-12 21 26-2c6 0 11 2 11 4s-5 4-11 4l-26-2 12 21-8 2L52 36 8 34Z" fill="currentColor"/></svg> }

function FleetOverview({ data, taskRows, activeAlerts, overdue, dueSoon, completionRate, weeklyHours, setActive, dismissAlert }) {
  const ac = data.aircraft, activeN = ac.filter(a => a.status === 'Active').length
  const avail = ac.length ? Math.round(activeN / ac.length * 100) : 0
  const readiness = Math.max(0, Math.min(100, Math.round((avail + completionRate) / 2 - overdue * 3)))
  const prevWeek = data.flights.filter(f => { const t = Date.now(); const d = new Date(f.date).getTime(); return d < t - 7 * 864e5 && d >= t - 14 * 864e5 }).reduce((s, f) => s + f.hours, 0)
  const wd = prevWeek ? Math.round((weeklyHours - prevWeek) / prevWeek * 100) : 0
  const months = {}
  data.flights.forEach(f => { const k = f.date.slice(0, 7); months[k] = (months[k] || 0) + f.hours })
  const mk = Object.keys(months).sort().slice(-6)
  const okN = taskRows.filter(t => t.ev.status === 'ok').length
  const per = ac.map(a => ({ n: a.reg, v: taskRows.filter(t => t.aircraftId === a.id && t.ev.status !== 'ok').length, c: taskRows.some(t => t.aircraftId === a.id && t.ev.status === 'overdue') ? 'var(--accent)' : '#f2b33d' })).sort((a, b) => b.v - a.v)
  const pill = s => 'status-pill ' + (s === 'Active' ? 'good' : s === 'AOG' ? 'bad' : 'warn')
  return <>
    <div className="kpi-row">
      <Kpi icon="plane" label="Aircraft availability" value={avail + '%'} delta={`${activeN} of ${ac.length} active`} up={avail >= 60} tone="olive"/>
      <Kpi icon="check" label="Tasks on schedule" value={completionRate + '%'} delta={`${okN} of ${taskRows.length} tasks`} up={completionRate >= 60} tone="sage"/>
      <Kpi icon="alert" label="Open alerts" value={activeAlerts.length} delta={`${overdue} overdue`} up={false} tone="terra"/>
      <Kpi icon="clock" label="Due soon" value={dueSoon} delta="next interval window" tone="amber"/>
      <Kpi icon="gauge" label="Hours · last 7 days" value={weeklyHours.toFixed(0) + ' h'} delta={prevWeek ? Math.abs(wd) + '% vs prior week' : 'this week'} up={wd >= 0} tone="olive"/>
    </div>

    <div className="dash-grid">
      <div className="maint-panel dash-trend"><div className="maint-panel-head"><div><span>FLIGHT OPERATIONS</span><h4>Flight hours trend</h4></div><span className="maint-count">LAST {mk.length} MONTHS</span></div>
        {mk.length ? <LineChart labels={mk.map(k => new Date(k + '-01').toLocaleDateString('en-GB', { month: 'short' }))} values={mk.map(k => months[k])} unit="h"/> : <p className="empty-state">No flights logged yet.</p>}</div>
      <div className="maint-panel dash-gauge"><div className="maint-panel-head"><div><span>FLEET HEALTH</span><h4>Readiness</h4></div></div>
        <Gauge value={readiness} label="Fleet readiness"/>
        <div className="gauge-legend"><span><i style={{ background: 'var(--accent)' }}/>Overdue {overdue}</span><span><i style={{ background: '#f2b33d' }}/>Due soon {dueSoon}</span><span><i style={{ background: '#2fbf8f' }}/>OK {okN}</span></div></div>
      <div className="maint-panel dash-donut"><div className="maint-panel-head"><div><span>WORK STATUS</span><h4>Task status</h4></div></div>
        <div className="donut-wrap"><Donut center={taskRows.length} parts={[{ n: 'On schedule', v: okN, c: '#2fbf8f' }, { n: 'Due soon', v: dueSoon, c: '#f2b33d' }, { n: 'Overdue', v: overdue, c: '#ff7a2f' }]}/>
          <ul className="donut-key"><li><i style={{ background: '#2fbf8f' }}/>On schedule <b>{okN}</b></li><li><i style={{ background: '#f2b33d' }}/>Due soon <b>{dueSoon}</b></li><li><i style={{ background: '#ff7a2f' }}/>Overdue <b>{overdue}</b></li></ul></div></div>
      <div className="maint-panel dash-bars"><div className="maint-panel-head"><div><span>BY AIRCRAFT</span><h4>Open items per aircraft</h4></div></div><HBars rows={per}/></div>
    </div>

    <div className="maint-panel"><div className="maint-panel-head"><div><span>MY FLEET</span><h4>Aircraft</h4></div><span className="maint-count">{ac.length} AIRCRAFT</span></div>
      <div className="fleet-cards">{ac.map(a => { const open = taskRows.filter(t => t.aircraftId === a.id && t.ev.status !== 'ok').length; return <article className={'fleet-card st-' + a.status.replace(/\s/g, '').toLowerCase()} key={a.id}>
        <div className="fleet-art"><PlaneMark/><span className={pill(a.status)}>{a.status}</span></div>
        <b>{a.reg}</b><small>{a.type} · {a.base}</small>
        <dl><div><dt>Hours</dt><dd>{a.hours.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</dd></div><div><dt>Cycles</dt><dd>{a.cycles.toLocaleString('en-IN')}</dd></div><div><dt>Open</dt><dd>{open}</dd></div></dl></article> })}</div></div>

    <div className="maint-two-col">
      <div className="maint-panel"><div className="maint-panel-head"><div><span>ACTIVE FAULTS & ALERTS</span><h4>Needs attention</h4></div><button className="text-action" onClick={() => setActive('alerts')}>View all ↗</button></div>
        {activeAlerts.length ? activeAlerts.slice(0, 5).map(a => <div className="fault-row" key={a.id}><span className={'status-pill ' + (a.severity === 'critical' ? 'bad' : 'warn')}>{a.severity === 'critical' ? 'Critical' : 'Warning'}</span><div><b>{a.title}</b><small>{a.detail}</small></div><button className="text-action" onClick={() => dismissAlert(a.id)}>Dismiss</button></div>) : <p className="empty-state">No open alerts. Fleet is clear.</p>}</div>
      <div className="maint-panel"><div className="maint-panel-head"><div><span>SERVICE PIPELINE</span><h4>Next due tasks</h4></div><button className="text-action" onClick={() => setActive('schedule')}>Schedule ↗</button></div>
        {taskRows.slice(0, 5).map(t => <div className="fault-row" key={t.id}><span className={'status-pill ' + (t.ev.status === 'overdue' ? 'bad' : t.ev.status === 'soon' ? 'warn' : 'good')}>{t.ev.status === 'overdue' ? 'Overdue' : t.ev.status === 'soon' ? 'Due soon' : 'OK'}</span><div><b>{t.title}</b><small>{t.aircraft} · {limitText(t.ev.driver)}</small></div></div>)}</div>
    </div>
  </>
}

const MOD_ICON = { overview:'plane', schedule:'cal', hours:'gauge', inspections:'search', documents:'file', alerts:'alert', analytics:'chart' }
const PAL = ['#3b9be0', '#35c2d8', '#ff7a2f', '#f2b33d', '#2fbf8f', '#8fa8c4']
const countBy = (arr, fn) => { const m = {}; arr.forEach(x => { const k = fn(x) || 'Other'; m[k] = (m[k] || 0) + 1 }); return Object.entries(m).map(([n, v]) => ({ n, v })).sort((a, b) => b.v - a.v) }
const withColor = rows => rows.map((r, i) => ({ ...r, c: r.c || PAL[i % PAL.length] }))
function DonutPanel({ eyebrow, title, rows, unit = 'records' }) {
  const r = withColor(rows), total = r.reduce((s, x) => s + x.v, 0)
  return <div className="maint-panel"><div className="maint-panel-head"><div><span>{eyebrow}</span><h4>{title}</h4></div></div>
    {total ? <div className="donut-wrap"><Donut center={total} parts={r} unit={unit}/><ul className="donut-key">{r.map(x => <li key={x.n}><i style={{ background: x.c }}/>{x.n} <b>{x.v}</b></li>)}</ul></div> : <p className="empty-state">No records yet.</p>}</div>
}
function BarsPanel({ eyebrow, title, rows }) {
  return <div className="maint-panel"><div className="maint-panel-head"><div><span>{eyebrow}</span><h4>{title}</h4></div></div>{rows.length ? <HBars rows={withColor(rows)}/> : <p className="empty-state">No records yet.</p>}</div>
}
function ModuleInsights({ kind, data, taskRows, activeAlerts, docStatus, weeklyHours, totalHours, totalCycles, overdue, dueSoon, completedCount }) {
  const reg = id => data.aircraft.find(a => a.id === id)?.reg || id
  const n = x => x.toLocaleString('en-IN')
  if (kind === 'schedule') return <>
    <div className="kpi-row kpi-4"><Kpi icon="cal" label="Tasks in register" value={taskRows.length} delta="all aircraft" tone="olive"/><Kpi icon="check" label="On schedule" value={completedCount} tone="sage"/><Kpi icon="clock" label="Due soon" value={dueSoon} tone="amber"/><Kpi icon="alert" label="Overdue" value={overdue} tone="terra"/></div>
    <div className="dash-2"><DonutPanel eyebrow="STATUS" title="Task status" rows={[{ n: 'On schedule', v: completedCount, c: '#2fbf8f' }, { n: 'Due soon', v: dueSoon, c: '#f2b33d' }, { n: 'Overdue', v: overdue, c: '#ff7a2f' }]}/><BarsPanel eyebrow="CATEGORY" title="Tasks by category" rows={countBy(data.tasks, t => t.category)}/></div></>
  if (kind === 'hours') {
    const wk = {}; data.flights.forEach(f => { const k = weekStart(f.date); wk[k] = (wk[k] || 0) + f.hours })
    const keys = Object.keys(wk).sort().slice(-10)
    const cut = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10)
    const per = {}; data.flights.filter(f => f.date >= cut).forEach(f => { per[f.aircraftId] = (per[f.aircraftId] || 0) + f.hours })
    return <>
      <div className="kpi-row kpi-4"><Kpi icon="file" label="Flight log entries" value={n(data.flights.length)} tone="olive"/><Kpi icon="gauge" label="Fleet flight hours" value={n(Math.round(totalHours)) + ' h'} tone="sage"/><Kpi icon="plane" label="Flight cycles" value={n(totalCycles)} tone="amber"/><Kpi icon="clock" label="Hours · last 7 days" value={weeklyHours.toFixed(0) + ' h'} tone="terra"/></div>
      <div className="dash-2 wide-first"><div className="maint-panel"><div className="maint-panel-head"><div><span>WEEKLY TREND</span><h4>Flight hours per week</h4></div><span className="maint-count">LAST {keys.length} WEEKS</span></div>{keys.length ? <LineChart labels={keys.map(k => new Date(k).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))} values={keys.map(k => wk[k])} unit="h"/> : <p className="empty-state">No flights logged yet.</p>}</div>
        <BarsPanel eyebrow="LAST 30 DAYS" title="Hours by aircraft" rows={Object.entries(per).map(([id, v]) => ({ n: reg(id), v: Math.round(v) })).sort((a, b) => b.v - a.v)}/></div></>
  }
  if (kind === 'inspections') {
    const c = r => data.inspections.filter(i => i.result === r).length
    return <>
      <div className="kpi-row kpi-4"><Kpi icon="search" label="Inspections" value={data.inspections.length} tone="olive"/><Kpi icon="check" label="Pass" value={c('Pass')} tone="sage"/><Kpi icon="wrench" label="Pass with findings" value={c('Pass with findings')} tone="amber"/><Kpi icon="alert" label="Fail" value={c('Fail')} tone="terra"/></div>
      <div className="dash-2"><DonutPanel eyebrow="OUTCOMES" title="Inspection results" rows={[{ n: 'Pass', v: c('Pass'), c: '#2fbf8f' }, { n: 'With findings', v: c('Pass with findings'), c: '#f2b33d' }, { n: 'Fail', v: c('Fail'), c: '#ff7a2f' }]}/><BarsPanel eyebrow="TYPE" title="Inspections by type" rows={countBy(data.inspections, i => i.type)}/></div></>
  }
  if (kind === 'documents') {
    const st = data.docs.map(docStatus), c = k => st.filter(x => x === k).length
    const good = data.docs.length - c('expired') - c('expiring') - c('superseded')
    return <>
      <div className="kpi-row kpi-4"><Kpi icon="file" label="Documents" value={data.docs.length} tone="olive"/><Kpi icon="check" label="Current" value={good} tone="sage"/><Kpi icon="clock" label="Expiring soon" value={c('expiring')} tone="amber"/><Kpi icon="alert" label="Expired / superseded" value={c('expired') + c('superseded')} tone="terra"/></div>
      <div className="dash-2"><DonutPanel eyebrow="COMPLIANCE" title="Document status" rows={[{ n: 'Current', v: good, c: '#2fbf8f' }, { n: 'Expiring', v: c('expiring'), c: '#f2b33d' }, { n: 'Expired', v: c('expired'), c: '#ff7a2f' }, { n: 'Superseded', v: c('superseded'), c: '#8fa8c4' }]}/><BarsPanel eyebrow="CATEGORY" title="Documents by category" rows={countBy(data.docs, d => d.category)}/></div></>
  }
  if (kind === 'alerts') {
    const crit = activeAlerts.filter(a => a.severity === 'critical').length
    return <>
      <div className="kpi-row kpi-4"><Kpi icon="alert" label="Active alerts" value={activeAlerts.length} tone="terra"/><Kpi icon="alert" label="Critical" value={crit} tone="olive"/><Kpi icon="clock" label="Warnings" value={activeAlerts.length - crit} tone="amber"/><Kpi icon="check" label="Dismissed" value={data.dismissed.length} tone="sage"/></div>
      <div className="dash-2"><DonutPanel eyebrow="SOURCE" title="Alerts by category" rows={countBy(activeAlerts, a => a.category)}/><BarsPanel eyebrow="BY AIRCRAFT" title="Alerts per aircraft" rows={countBy(activeAlerts, a => reg(a.aircraftId))}/></div></>
  }
  if (kind === 'analytics') return <div className="kpi-row kpi-4"><Kpi icon="cal" label="Tasks in register" value={taskRows.length} tone="olive"/><Kpi icon="alert" label="Overdue tasks" value={overdue} tone="terra"/><Kpi icon="clock" label="Due soon" value={dueSoon} tone="amber"/><Kpi icon="search" label="Inspection records" value={data.inspections.length} tone="sage"/></div>
  return null
}

function MaintenanceDashboard() {
  const [data, setData] = useState(readData)
  const [active, setActive] = useState('overview')
  const [showScheduleForm, setShowScheduleForm] = useState(false)
  const [showFlightForm, setShowFlightForm] = useState(false)
  const [showInspectionForm, setShowInspectionForm] = useState(false)
  const [toast, setToast] = useState('')
  const [fileUrls, setFileUrls] = useState({})
  const [scheduleForm, setScheduleForm] = useState({ aircraftId: 'ac1', title: '', category: 'Scheduled check', ref: '', intervalHours: 0, intervalCycles: 0, intervalDays: 0 })
  const [flightForm, setFlightForm] = useState({ aircraftId: 'ac1', date: todayISO(), route: '', hours: '', cycles: '' })
  const [inspectionForm, setInspectionForm] = useState({ aircraftId: 'ac1', date: todayISO(), title: '', type: 'Inspection', inspector: '', result: 'Pass', findings: '', workOrder: '' })

  useEffect(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)) } catch {}
  }, [data])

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
    const ac = aircraftById[task.aircraftId]
    const inspector = window.prompt('Inspector name (recorded in inspection history):', 'Maintenance team')
    if (inspector === null) return
    const findings = window.prompt('Inspection findings:', 'Task completed; refer to approved maintenance documentation.')
    if (findings === null) return
    const result = window.confirm('Did the task pass inspection? Choose Cancel for Pass with findings.') ? 'Pass' : 'Pass with findings'
    const workOrder = `WO-${Date.now().toString().slice(-6)}`
    update('tasks', data.tasks.map(t => t.id === task.id ? { ...t, lastDate:todayISO(), lastHours:ac.hours, lastCycles:ac.cycles } : t))
    update('inspections', [{ id:`i-complete-${Date.now()}`, aircraftId:ac.id, taskId:task.id, title:task.title, type:task.category, date:todayISO(), inspector, result, findings, workOrder, hours:ac.hours }, ...data.inspections])
    notify('Task interval reset and inspection history updated')
  }
  const removeFlight = flight => {
    if (!window.confirm('Remove this flight log and reverse its hours and cycles from the aircraft totals?')) return
    update('flights', data.flights.filter(f => f.id !== flight.id))
    update('aircraft', data.aircraft.map(a => a.id === flight.aircraftId ? { ...a, hours:Math.max(0,Math.round((a.hours-flight.hours)*10)/10), cycles:Math.max(0,a.cycles-flight.cycles) } : a))
    notify('Flight log removed and counters reversed')
  }
  const uploadDocument = e => {
    const file = e.target.files?.[0]; if (!file) return
    const id = `d-upload-${Date.now()}`, url = URL.createObjectURL(file)
    setFileUrls(prev => ({ ...prev, [id]:url }))
    update('docs', [{ id, aircraftId:'ac1', title:file.name, category:'Uploaded document', ref:'LOCAL UPLOAD', issued:todayISO(), expires:'', status:'Current', fileName:file.name, notes:'Added in this browser session.' }, ...data.docs])
    notify('Document added to this browser session'); e.target.value=''
  }
  const dismissAlert = id => update('dismissed', [...new Set([...data.dismissed, id])])
  const resetDemo = () => { if (window.confirm('Restore the original Aeronex demo records? All local changes will be lost.')) { setData(buildSeed()); notify('Original Aeronex demo records restored') } }
  const aircraftName = id => aircraftById[id]?.reg || id
  const statusLabel = status => status === 'overdue' ? 'Overdue' : status === 'soon' ? 'Due soon' : 'On schedule'
  const docStatus = doc => docState(doc, data.settings)
  const totalTasks = data.tasks.length
  const weeklyHours = data.flights.filter(f => f.date >= new Date(Date.now()-7*86400000).toISOString().slice(0,10)).reduce((s,f)=>s+f.hours,0)

  return (
    <section className="maintenance-shell" id="maintenance">
      <div className="maintenance-heading">
        <div><span className="maint-kicker">AERONEX / OPERATIONS SUITE</span><h2>MAINTENANCE<br /><em>CONTROL.</em></h2><p>Aircraft servicing, inspection records and fleet readiness in one operational workspace.</p></div>
        <div className="maint-heading-status"><i /> AERONEX DEMO RECORDS <small>LOCAL DEMO DATA</small></div>
      </div>
      <div className="maintenance-layout">
        <aside className="maint-sidebar">
          <div className="maint-sidebar-label">WORKSPACE / MODULES</div>
          {modules.map(([key, number, label]) => <button key={key} className={active===key?'active':''} onClick={()=>setActive(key)}><Ico d={ICONS[MOD_ICON[key]]}/>{label}<b>↗</b></button>)}
          <div className="maint-sidebar-foot">FLEET / {data.aircraft.length} AIRCRAFT<br/>RECORDSET / AERONEX DEMO</div>
        </aside>
        <div className="maint-main">
          <div className="maint-view-heading"><div><span className="maint-kicker">MAINTENANCE MANAGEMENT</span><h3><span className="view-ico"><Ico d={ICONS[MOD_ICON[active]]}/></span>{title}</h3></div><span className="maint-date">{new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</span></div>

          {active==='overview' && <FleetOverview data={data} taskRows={taskRows} activeAlerts={activeAlerts} overdue={overdue} dueSoon={dueSoon} completionRate={completionRate} weeklyHours={weeklyHours} setActive={setActive} dismissAlert={dismissAlert}/>}

          {active==='schedule' && <><ModuleInsights kind="schedule" data={data} taskRows={taskRows} activeAlerts={activeAlerts} docStatus={docStatus} weeklyHours={weeklyHours} totalHours={totalHours} totalCycles={totalCycles} overdue={overdue} dueSoon={dueSoon} completedCount={completedCount}/><div className="maint-panel"><div className="maint-panel-head"><div><span>FH / FC / CALENDAR INTERVALS</span><h4>Maintenance schedule</h4></div><button className="maint-primary" onClick={()=>setShowScheduleForm(!showScheduleForm)}>+ Add task</button></div>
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
          </div></>}

          {active==='hours' && <>
            <ModuleInsights kind="hours" data={data} taskRows={taskRows} activeAlerts={activeAlerts} docStatus={docStatus} weeklyHours={weeklyHours} totalHours={totalHours} totalCycles={totalCycles} overdue={overdue} dueSoon={dueSoon} completedCount={completedCount}/>
            <div className="maint-panel"><div className="maint-panel-head"><div><span>FLIGHT OPERATIONS / AIRFRAME COUNTERS</span><h4>Flight-hour tracking</h4></div><button className="maint-primary" onClick={()=>setShowFlightForm(!showFlightForm)}>+ Log flight</button></div>
              {showFlightForm&&<form className="maint-form" onSubmit={addFlight}><label>Aircraft<select value={flightForm.aircraftId} onChange={e=>setFlightForm({...flightForm,aircraftId:e.target.value})}>{data.aircraft.map(a=><option key={a.id} value={a.id}>{a.reg}</option>)}</select></label><label>Flight date<input type="date" required value={flightForm.date} onChange={e=>setFlightForm({...flightForm,date:e.target.value})}/></label><label>Route<input required value={flightForm.route} onChange={e=>setFlightForm({...flightForm,route:e.target.value})} placeholder="BLR-DEL-BLR"/></label><label>Flight hours<input type="number" min=".1" step=".1" required value={flightForm.hours} onChange={e=>setFlightForm({...flightForm,hours:e.target.value})}/></label><label>Flight cycles<input type="number" min="0" step="1" required value={flightForm.cycles} onChange={e=>setFlightForm({...flightForm,cycles:e.target.value})}/></label><button className="maint-primary" type="submit">Save flight log</button></form>}
              <div className="maint-table-wrap"><table className="maint-table"><thead><tr><th>Date</th><th>Aircraft</th><th>Route</th><th>Flight hours</th><th>Cycles</th><th>Action</th></tr></thead><tbody>{[...data.flights].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,100).map(f=><tr key={f.id}><td>{fmtDate(f.date)}</td><td>{aircraftName(f.aircraftId)}</td><td>{f.route}</td><td>{f.hours.toFixed(1)} h</td><td>{f.cycles}</td><td><button className="text-action" onClick={()=>removeFlight(f)}>Remove</button></td></tr>)}</tbody></table></div><p className="maint-note">Showing the latest 100 of {data.flights.length.toLocaleString('en-IN')} source flight records.</p>
            </div>
          </>}

          {active==='inspections' && <><ModuleInsights kind="inspections" data={data} taskRows={taskRows} activeAlerts={activeAlerts} docStatus={docStatus} weeklyHours={weeklyHours} totalHours={totalHours} totalCycles={totalCycles} overdue={overdue} dueSoon={dueSoon} completedCount={completedCount}/><div className="maint-panel"><div className="maint-panel-head"><div><span>QUALITY / COMPLIANCE RECORDS</span><h4>Inspection history</h4></div><button className="maint-primary" onClick={()=>setShowInspectionForm(!showInspectionForm)}>+ Add inspection</button></div>
            {showInspectionForm&&<form className="maint-form" onSubmit={addInspection}><label>Aircraft<select value={inspectionForm.aircraftId} onChange={e=>setInspectionForm({...inspectionForm,aircraftId:e.target.value})}>{data.aircraft.map(a=><option key={a.id} value={a.id}>{a.reg}</option>)}</select></label><label>Inspection date<input type="date" required value={inspectionForm.date} onChange={e=>setInspectionForm({...inspectionForm,date:e.target.value})}/></label><label>Inspection title<input required value={inspectionForm.title} onChange={e=>setInspectionForm({...inspectionForm,title:e.target.value})}/></label><label>Inspection type<input required value={inspectionForm.type} onChange={e=>setInspectionForm({...inspectionForm,type:e.target.value})}/></label><label>Inspector<input required value={inspectionForm.inspector} onChange={e=>setInspectionForm({...inspectionForm,inspector:e.target.value})}/></label><label>Result<select value={inspectionForm.result} onChange={e=>setInspectionForm({...inspectionForm,result:e.target.value})}><option>Pass</option><option>Pass with findings</option><option>Fail</option></select></label><label>Work order<input value={inspectionForm.workOrder} onChange={e=>setInspectionForm({...inspectionForm,workOrder:e.target.value})}/></label><label>Findings<input value={inspectionForm.findings} onChange={e=>setInspectionForm({...inspectionForm,findings:e.target.value})}/></label><button className="maint-primary" type="submit">Save inspection</button></form>}
            <div className="maint-table-wrap"><table className="maint-table"><thead><tr><th>Date / Aircraft</th><th>Inspection</th><th>Inspector</th><th>Result</th><th>Work order</th><th>Findings</th></tr></thead><tbody>{[...data.inspections].sort((a,b)=>b.date.localeCompare(a.date)).map(i=><tr key={i.id}><td><b>{fmtDate(i.date)}</b><small>{aircraftName(i.aircraftId)}</small></td><td>{i.title}<small>{i.type}</small></td><td>{i.inspector}</td><td><span className={'status-pill '+(i.result==='Pass'?'good':i.result==='Fail'?'bad':'warn')}>{i.result}</span></td><td>{i.workOrder||'—'}</td><td>{i.findings}</td></tr>)}</tbody></table></div>
          </div></>}

          {active==='documents' && <><ModuleInsights kind="documents" data={data} taskRows={taskRows} activeAlerts={activeAlerts} docStatus={docStatus} weeklyHours={weeklyHours} totalHours={totalHours} totalCycles={totalCycles} overdue={overdue} dueSoon={dueSoon} completedCount={completedCount}/><div className="maint-panel"><div className="maint-panel-head"><div><span>CONTROLLED INFORMATION / CERTIFICATES / DIRECTIVES</span><h4>Technical documentation</h4></div><label className="maint-primary upload-button">↑ Upload file<input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg" onChange={uploadDocument}/></label></div>
            <p className="maint-note">Aeronex demo document register with certificate references, issue dates, expiry dates and status.</p>
            <div className="maint-table-wrap"><table className="maint-table"><thead><tr><th>Document</th><th>Aircraft</th><th>Category / Reference</th><th>Issued</th><th>Expires</th><th>Status</th><th>File / Notes</th></tr></thead><tbody>{data.docs.map(d=><tr key={d.id}><td><b>{d.title}</b></td><td>{aircraftName(d.aircraftId)}</td><td>{d.category}<small>{d.ref}</small></td><td>{fmtDate(d.issued)}</td><td>{d.expires?fmtDate(d.expires):'No expiry'}</td><td><span className={'status-pill '+(docStatus(d)==='current'?'good':docStatus(d)==='superseded'?'warn':'bad')}>{docStatus(d)}</span></td><td><b>{d.fileName}</b><small>{d.notes}</small>{fileUrls[d.id]&&<a href={fileUrls[d.id]} download={d.fileName}>Download</a>}</td></tr>)}</tbody></table></div>
          </div></>}

          {active==='alerts' && <><ModuleInsights kind="alerts" data={data} taskRows={taskRows} activeAlerts={activeAlerts} docStatus={docStatus} weeklyHours={weeklyHours} totalHours={totalHours} totalCycles={totalCycles} overdue={overdue} dueSoon={dueSoon} completedCount={completedCount}/><div className="maint-panel"><div className="maint-panel-head"><div><span>GENERATED FROM FH / FC / CALENDAR / DOCUMENT LIMITS</span><h4>Maintenance alerts</h4></div><span className="maint-count">{activeAlerts.length} ACTIVE ALERTS</span></div>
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
          </div></>}

          {active==='analytics' && <>
            <ModuleInsights kind="analytics" data={data} taskRows={taskRows} activeAlerts={activeAlerts} docStatus={docStatus} weeklyHours={weeklyHours} totalHours={totalHours} totalCycles={totalCycles} overdue={overdue} dueSoon={dueSoon} completedCount={completedCount}/>
            <div className="maint-two-col">
              <div className="maint-panel"><div className="maint-panel-head"><div><span>MAINTENANCE STATUS</span><h4>Task interval health</h4></div></div><div className="analytics-donut" style={{'--progress':`${completionRate}%`}}><div><strong>{completionRate}%</strong><small>ON SCHEDULE</small></div></div><div className="analytics-legend"><span><i className="legend-done"/> On schedule · {completedCount}</span><span><i className="legend-warn"/> Due soon · {dueSoon}</span><span><i className="legend-bad"/> Overdue · {overdue}</span></div></div>
              <div className="maint-panel"><div className="maint-panel-head"><div><span>FLEET UTILISATION</span><h4>Airframe flight hours</h4></div></div>{data.aircraft.map(a=><div className="bar-row" key={a.id}><div><b>{a.reg}</b><span>{a.hours.toLocaleString('en-IN',{maximumFractionDigits:1})} FH</span></div><div className="bar-track"><i style={{width:`${a.hours/Math.max(1,...data.aircraft.map(x=>x.hours))*100}%`}}/></div></div>)}</div>
            </div>
            <div className="maint-panel"><div className="maint-panel-head"><div><span>INSPECTION OUTCOMES</span><h4>Recorded inspection results</h4></div></div>{['Pass','Pass with findings','Fail'].map(result=>{const count=data.inspections.filter(i=>i.result===result).length;return <div className="bar-row" key={result}><div><b>{result}</b><span>{count} records</span></div><div className="bar-track"><i style={{width:`${data.inspections.length?count/data.inspections.length*100:0}%`}}/></div></div>})}</div>
          </>}
        </div>
      </div>
      {toast&&<div className="maint-toast" role="status">{toast}</div>}
      <p className="maintenance-disclaimer">DEMONSTRATION DATA ONLY · FICTIONAL RECORDS · NOT FOR AIRWORTHINESS OR RELEASE-TO-SERVICE DECISIONS</p>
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
      id: 'aeronex-parts-film', trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.65, invalidateOnRefresh: true,
      onUpdate(self) {
        if (film.duration && Number.isFinite(film.duration)) {
          const target = startAt + self.progress * (Math.min(endAt, film.duration - 0.08) - startAt)
          if (Math.abs(film.currentTime - target) > 0.025) film.currentTime = target
        }
        const nextIndex = Math.min(PARTS.length - 1, Math.floor(self.progress * PARTS.length))
        if (lastIndex.current !== nextIndex) { lastIndex.current = nextIndex; setActiveIndex(nextIndex) }
      },
    })
    return () => trigger.kill()
  }, [filmReady])
  const goTo = i => {
    const st = ScrollTrigger.getById('aeronex-parts-film')
    if (!st) return
    const y = st.start + ((i + 0.5) / PARTS.length) * (st.end - st.start)
    window.scrollTo({ top: y, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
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
          <div className="parts-film-overline">AIRCRAFT SYSTEMS <span>— {String(activeIndex + 1).padStart(2, '0')} / 14</span></div>
          <div className="parts-film-progress"><span style={{ width: `${((activeIndex + 1) / PARTS.length) * 100}%` }} /></div>
          <div className="parts-film-copy" key={activePart.key}>
            <span className="parts-film-category">{activePart.category}</span><h2>{activePart.name}</h2><p>{activePart.description}</p>
            <div className="parts-film-function"><span>FUNCTION / SPECIALITY</span><p>{activePart.function}</p></div>
          </div>
          <nav className="parts-jump" aria-label="Jump to system">
            {PARTS.map((p, i) => <button key={p.key} type="button" className={i === activeIndex ? 'on' : ''} onClick={() => goTo(i)} aria-current={i === activeIndex ? 'true' : undefined}>{p.name}</button>)}
          </nav>
          <div className="parts-film-footer"><span>F-01 / TECHNICAL OVERVIEW</span><span>SCROLL TO CONTINUE</span></div>
        </aside>
      </div>
    </section>
  )
}

function About() {
  return <section className="about-section" id="about"><span className="section-code">04 / AERONEX F-01</span><h2>ONE AIRCRAFT.<br /><em>FOURTEEN SYSTEMS.</em></h2><p>Explore the AERONEX F-01 conceptual fighter, from its complete airframe to the individual assemblies that make up the aircraft.</p><a href="#home" className="back-top">Back to aircraft ↑</a><small>ORIGINAL CONCEPT DESIGN · NOT AN OPERATIONAL AIRCRAFT OR ENGINEERING REFERENCE</small></section>
}

function CountUp({ to }) {
  const ref = useRef(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      io.disconnect()
      if (reduce) { setN(to); return }
      const t0 = performance.now()
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / 1300)
        setN(Math.round(to * (1 - Math.pow(1 - k, 3))))
        if (k < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }, { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [to])
  return <span ref={ref}>{n}</span>
}

const TICKER = ['AERONEX F-01', 'TWIN-ENGINE CONCEPT', '14 MODELLED SYSTEMS', 'PREDICTIVE MAINTENANCE', 'FLIGHT-HOUR TRACKING', 'INSPECTION HISTORY', 'TECHNICAL DOCUMENTS']

function Ticker() {
  const row = TICKER.map((t, i) => <span key={i}>{t}<em>✦</em></span>)
  return (
    <div className="ticker-wrap" aria-hidden="true">
      <div className="ticker"><div className="ticker-track">{row}{row}</div></div>
    </div>
  )
}

function Highlights() {
  const data = useMemo(readData, [])
  return (
    <section className="highlights" id="highlights">
      <div className="highlights-head">
        <span className="section-code">01 / OVERVIEW</span>
        <h2>Built to be understood<br /><em>at a glance.</em></h2>
        <p>One concept fighter, broken into its parts and backed by a maintenance control room, all in a single view.</p>
      </div>
      <div className="bento">
        <article className="bento-card bento-hero">
          <span className="bento-label">AIRFRAME</span>
          <strong className="bento-num"><CountUp to={PARTS.length} /></strong>
          <h3>Modelled aircraft systems</h3>
          <div className="bento-chips">{PARTS.slice(0, 7).map((x) => <span key={x.key}>{x.name}</span>)}<span>+ {PARTS.length - 7} more</span></div>
        </article>
        <article className="bento-card bento-fan">
          <div className="fan" aria-hidden="true" />
          <span className="bento-label">PROPULSION</span>
          <strong className="bento-num"><CountUp to={2} /></strong>
          <h3>Turbofan engines</h3>
        </article>
        <article className="bento-card bento-accent">
          <span className="bento-label">DEMO FLEET</span>
          <strong className="bento-num"><CountUp to={data.aircraft.length} /></strong>
          <h3>Aircraft tracked</h3>
        </article>
        <article className="bento-card bento-wide">
          <span className="bento-label">MAINTENANCE CONTROL</span>
          <strong className="bento-num"><CountUp to={modules.length} /></strong>
          <h3>Connected modules</h3>
          <div className="bento-chips dark">{modules.map((m) => <span key={m[0]}>{m[2]}</span>)}</div>
        </article>
        <a className="bento-card bento-cta" href="#maintenance">
          <span className="bento-label">TRY IT</span>
          <h3>Open the maintenance control room</h3>
          <b>↘</b>
        </a>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <a className="brand" href="#home">AERONEX <b>F-01</b></a>
        <nav aria-label="Footer navigation"><a href="#home">Aircraft</a><a href="#parts-story">Systems</a><a href="#maintenance">Maintenance</a></nav>
        <a href="#home" className="footer-top-link">Back to top ↑</a>
      </div>
      <p>Original concept design and demonstration data. Not an operational aircraft, engineering reference or airworthiness record.</p>
    </footer>
  )
}

export default function App() {
  return <div className="site-shell"><Navbar /><main><LandingHero /><PartsStory /><MaintenanceDashboard /><About /></main><Footer /></div>
}