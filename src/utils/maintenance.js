import { addDays, daysBetween, fmtDate, fmtNum, parseISO, startOfToday, toISO } from './dates.js';

export const DEFAULT_SETTINGS = { warnHours: 50, warnCycles: 100, warnDays: 30, docWarnDays: 45 };

const STATE_RANK = { overdue: 0, soon: 1, ok: 2 };

/** Average daily hours and cycles per aircraft over the last N days (drives due-date projections). */
export function fleetRates(flights, windowDays = 30) {
  const cutoff = toISO(addDays(startOfToday(), -windowDays));
  const rates = {};
  for (const f of flights) {
    if (f.date < cutoff) continue;
    const r = (rates[f.aircraftId] = rates[f.aircraftId] || { hours: 0, cycles: 0 });
    r.hours += f.hours;
    r.cycles += f.cycles;
  }
  Object.values(rates).forEach((r) => {
    r.hoursPerDay = r.hours / windowDays;
    r.cyclesPerDay = r.cycles / windowDays;
  });
  return rates;
}

/**
 * A task can be limited by flight hours, cycles, calendar days, or several at once.
 * The limit that is closest to expiring (whichever comes first) drives the status.
 */
export function evaluateTask(task, aircraft, rate, settings) {
  const today = startOfToday();
  const perDayH = rate?.hoursPerDay || 0;
  const perDayC = rate?.cyclesPerDay || 0;
  const limits = [];

  if (task.intervalHours) {
    const remaining = task.lastHours + task.intervalHours - aircraft.hours;
    limits.push({
      kind: 'hours',
      unit: 'FH',
      interval: task.intervalHours,
      remaining,
      warn: settings.warnHours,
      projectedDays: perDayH > 0 ? remaining / perDayH : null,
    });
  }
  if (task.intervalCycles) {
    const remaining = task.lastCycles + task.intervalCycles - aircraft.cycles;
    limits.push({
      kind: 'cycles',
      unit: 'FC',
      interval: task.intervalCycles,
      remaining,
      warn: settings.warnCycles,
      projectedDays: perDayC > 0 ? remaining / perDayC : null,
    });
  }
  if (task.intervalDays) {
    const due = addDays(parseISO(task.lastDate), task.intervalDays);
    const remaining = daysBetween(today, due);
    limits.push({
      kind: 'days',
      unit: 'days',
      interval: task.intervalDays,
      remaining,
      warn: settings.warnDays,
      projectedDays: remaining,
    });
  }

  for (const l of limits) {
    l.used = Math.max(0, 1 - l.remaining / l.interval);
    l.state =
      l.remaining < 0
        ? 'overdue'
        : l.remaining <= l.warn || (l.projectedDays !== null && l.projectedDays <= settings.warnDays)
        ? 'soon'
        : 'ok';
  }

  const sorted = [...limits].sort(
    (a, b) =>
      STATE_RANK[a.state] - STATE_RANK[b.state] ||
      (a.projectedDays ?? 1e9) - (b.projectedDays ?? 1e9) ||
      a.remaining / a.interval - b.remaining / b.interval
  );
  const driver = sorted[0] || { kind: 'none', unit: '', remaining: 0, interval: 1, used: 0, state: 'ok' };
  const projected = limits.map((l) => l.projectedDays).filter((v) => v !== null);
  const dueDays = projected.length ? Math.min(...projected) : null;
  const dueDate = dueDays !== null ? toISO(addDays(today, Math.round(dueDays))) : null;

  return { status: driver.state, driver, limits, dueDays, dueDate };
}

export function limitText(l) {
  if (!l || l.kind === 'none') return 'No interval set';
  if (l.kind === 'days') {
    const n = Math.abs(l.remaining);
    const w = `${fmtNum(n)} day${n === 1 ? '' : 's'}`;
    return l.remaining < 0 ? `Overdue by ${w}` : `${w} left`;
  }
  const digits = l.kind === 'hours' ? 1 : 0;
  const n = fmtNum(Math.abs(l.remaining), digits);
  return l.remaining < 0 ? `Overdue by ${n} ${l.unit}` : `${n} ${l.unit} left`;
}

export function intervalText(task) {
  const parts = [];
  if (task.intervalHours) parts.push(`${fmtNum(task.intervalHours)} FH`);
  if (task.intervalCycles) parts.push(`${fmtNum(task.intervalCycles)} FC`);
  if (task.intervalDays) {
    const d = task.intervalDays;
    if (d % 365 === 0) parts.push(`${d / 365} yr`);
    else if (d % 30 === 0) parts.push(`${d / 30} mo`);
    else parts.push(`${d} days`);
  }
  return parts.join(' or ') || '-';
}

export const compareEv = (a, b) =>
  STATE_RANK[a.ev.status] - STATE_RANK[b.ev.status] ||
  (a.ev.dueDays ?? 1e9) - (b.ev.dueDays ?? 1e9) ||
  b.ev.driver.used - a.ev.driver.used;

export function aircraftSummary(aircraft, tasks, rates, settings) {
  const evs = tasks
    .filter((t) => t.aircraftId === aircraft.id)
    .map((task) => ({ task, ev: evaluateTask(task, aircraft, rates[aircraft.id], settings) }));
  const counts = { overdue: 0, soon: 0, ok: 0 };
  evs.forEach((e) => counts[e.ev.status]++);
  const health = counts.overdue ? 'overdue' : counts.soon ? 'soon' : 'ok';
  const next = [...evs].sort(compareEv)[0] || null;
  return { evs, counts, health, next };
}

export function docState(doc, settings) {
  if (doc.status === 'Superseded') return 'superseded';
  if (!doc.expires) return 'current';
  const left = daysBetween(startOfToday(), parseISO(doc.expires));
  if (left < 0) return 'expired';
  if (left <= settings.docWarnDays) return 'expiring';
  return 'current';
}

export function computeAlerts({ aircraft, tasks, docs, settings }, rates) {
  const byId = Object.fromEntries(aircraft.map((a) => [a.id, a]));
  const alerts = [];

  for (const a of aircraft) {
    if (a.status === 'AOG') {
      alerts.push({
        id: `aog:${a.id}`,
        severity: 'critical',
        category: 'Aircraft',
        aircraftId: a.id,
        title: `${a.reg} is grounded (AOG)`,
        detail: 'Review open maintenance items before releasing the aircraft to service.',
        to: `#/aircraft/${a.id}`,
      });
    }
  }

  for (const t of tasks) {
    const a = byId[t.aircraftId];
    if (!a) continue;
    const ev = evaluateTask(t, a, rates[a.id], settings);
    if (ev.status === 'ok') continue;
    const overdue = ev.status === 'overdue';
    alerts.push({
      id: `task:${t.id}:${ev.status}`,
      severity: overdue ? 'critical' : 'warning',
      category: 'Maintenance',
      aircraftId: a.id,
      title: `${t.title} ${overdue ? 'is overdue' : 'is coming due'}`,
      detail: `${limitText(ev.driver)}${ev.dueDate && !overdue ? `, projected ${fmtDate(ev.dueDate)}` : ''}`,
      to: '#/schedule',
    });
  }

  for (const d of docs) {
    const a = byId[d.aircraftId];
    if (!a) continue;
    const st = docState(d, settings);
    if (st !== 'expired' && st !== 'expiring') continue;
    alerts.push({
      id: `doc:${d.id}:${st}`,
      severity: st === 'expired' ? 'critical' : 'warning',
      category: 'Documents',
      aircraftId: a.id,
      title: `${d.title} ${st === 'expired' ? 'has expired' : 'expires soon'}`,
      detail: `${st === 'expired' ? 'Expired' : 'Expires'} ${fmtDate(d.expires)}`,
      to: '#/documents',
    });
  }

  const rank = { critical: 0, warning: 1 };
  return alerts.sort((x, y) => rank[x.severity] - rank[y.severity] || x.title.localeCompare(y.title));
}
