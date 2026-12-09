// Demo data. Registrations, serial numbers, people and document references are fictional.
// Dates are generated relative to today so alerts and due dates always look realistic.
import { DEFAULT_SETTINGS } from '../utils/maintenance.js';
import { addDays, startOfToday, toISO } from '../utils/dates.js';

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const round1 = (n) => Math.round(n * 10) / 10;

// Generator settings (avgDaily, cyclesPerDay, hubs...) stay in this file; the app only stores the clean aircraft record.
const FLEET = [
  { id: 'ac1', reg: 'VT-DMA', type: 'Airbus A320-214', msn: '5821', year: 2014, base: 'BLR', status: 'Active', hours: 28450.6, cycles: 15210, engines: '2 x CFM56-5B4/P', avgDaily: 7.4, cyclesPerDay: 4, hubs: ['DEL', 'BOM', 'HYD', 'MAA', 'CCU'] },
  { id: 'ac2', reg: 'VT-DNB', type: 'Airbus A320neo', msn: '8344', year: 2019, base: 'DEL', status: 'Active', hours: 11980.3, cycles: 6840, engines: '2 x LEAP-1A26', avgDaily: 8.3, cyclesPerDay: 4, hubs: ['BOM', 'BLR', 'HYD', 'CCU', 'AMD'] },
  { id: 'ac3', reg: 'VT-EKC', type: 'ATR 72-600', msn: '1456', year: 2016, base: 'MAA', status: 'Active', hours: 17220.8, cycles: 21480, engines: '2 x PW127M', avgDaily: 5.1, cyclesPerDay: 6, hubs: ['COK', 'IXM', 'TRZ', 'CJB', 'TRV'] },
  { id: 'ac4', reg: 'VT-FBX', type: 'Boeing 737-800', msn: '33871', year: 2011, base: 'BOM', status: 'In maintenance', hours: 41350.2, cycles: 19875, engines: '2 x CFM56-7B26', avgDaily: 7.9, cyclesPerDay: 3, hubs: ['DEL', 'BLR', 'GOI', 'PNQ', 'AMD'], idleDays: 9 },
  { id: 'ac5', reg: 'VT-GLM', type: 'Beechcraft King Air 350', msn: 'FL-882', year: 2018, base: 'HYD', status: 'Active', hours: 4310.4, cycles: 3902, engines: '2 x PT6A-60A', avgDaily: 1.9, cyclesPerDay: 2, hubs: ['BLR', 'MAA', 'VTZ', 'NAG'], flyProb: 0.55 },
  { id: 'ac6', reg: 'VT-HQP', type: 'De Havilland Dash 8 Q400', msn: '4521', year: 2013, base: 'CCU', status: 'AOG', hours: 24780.9, cycles: 27655, engines: '2 x PW150A', avgDaily: 5.4, cyclesPerDay: 6, hubs: ['GAU', 'IMF', 'BBI', 'IXB'], idleDays: 3 },
];

const TPL = {
  acheck: { title: 'A-check', category: 'Scheduled check', ref: 'AMM 05-20-00', intervalHours: 600 },
  acheckTP: { title: 'A-check', category: 'Scheduled check', ref: 'AMM 05-20-00', intervalHours: 500 },
  ccheck: { title: 'C-check', category: 'Scheduled check', ref: 'AMM 05-20-10', intervalHours: 7500, intervalDays: 730 },
  borescope: { title: 'Engine borescope inspection', category: 'Inspection', ref: 'AMM 72-00-00', intervalHours: 1500 },
  gear: { title: 'Landing gear retraction test', category: 'Test', ref: 'AMM 32-30-00', intervalCycles: 3000 },
  pitot: { title: 'Pitot-static and altimeter test', category: 'Test', ref: 'AMM 34-11-00', intervalDays: 730 },
  elt: { title: 'ELT battery and function test', category: 'Regulatory', ref: 'CAR M', intervalDays: 365 },
  fire: { title: 'Portable fire extinguisher inspection', category: 'Regulatory', ref: 'AMM 26-22-00', intervalDays: 365 },
  cargo: { title: 'Cargo fire detection test', category: 'Test', ref: 'AMM 26-15-00', intervalHours: 1000 },
  oxygen: { title: 'Crew oxygen system inspection', category: 'Inspection', ref: 'AMM 35-10-00', intervalDays: 365 },
  prop: { title: 'Propeller blade inspection', category: 'Inspection', ref: 'PMM 61-10-00', intervalHours: 1200 },
  hsi: { title: 'Engine hot section inspection', category: 'Inspection', ref: 'EMM 72-50-00', intervalHours: 3000 },
  deice: { title: 'De-icing boot inspection', category: 'Inspection', ref: 'AMM 30-10-00', intervalDays: 90 },
  wb: { title: 'Weight and balance check', category: 'Regulatory', ref: 'AMM 08-10-00', intervalDays: 1095 },
};

// [template, how much has been used since the task was last done]
const PLANS = {
  ac1: [['acheck', { h: 545 }], ['ccheck', { h: 3100, d: 420 }], ['borescope', { h: 1180 }], ['gear', { c: 1450 }], ['pitot', { d: 700 }], ['elt', { d: 200 }], ['fire', { d: 380 }], ['cargo', { h: 640 }]],
  ac2: [['acheck', { h: 210 }], ['ccheck', { h: 1900, d: 250 }], ['borescope', { h: 620 }], ['gear', { c: 900 }], ['pitot', { d: 300 }], ['elt', { d: 340 }], ['fire', { d: 120 }], ['oxygen', { d: 60 }]],
  ac3: [['acheckTP', { h: 300 }], ['prop', { h: 1105 }], ['hsi', { h: 1400 }], ['deice', { d: 40 }], ['elt', { d: 150 }], ['pitot', { d: 500 }], ['fire', { d: 330 }], ['wb', { d: 900 }]],
  ac4: [['acheck', { h: 380 }], ['ccheck', { h: 6800, d: 735 }], ['borescope', { h: 900 }], ['gear', { c: 2700 }], ['pitot', { d: 400 }], ['elt', { d: 90 }], ['fire', { d: 100 }], ['cargo', { h: 300 }]],
  ac5: [['acheckTP', { h: 140 }], ['prop', { h: 500 }], ['hsi', { h: 1200 }], ['deice', { d: 40 }], ['elt', { d: 300 }], ['pitot', { d: 200 }], ['wb', { d: 1075 }], ['fire', { d: 200 }]],
  ac6: [['acheckTP', { h: 515 }], ['prop', { h: 900 }], ['hsi', { h: 2700 }], ['deice', { d: 95 }], ['elt', { d: 220 }], ['pitot', { d: 610 }], ['wb', { d: 600 }], ['fire', { d: 350 }]],
};

const INSPECTORS = ['R. Menon (B1)', 'S. Iyer (B2)', 'A. Kulkarni (B1)', 'N. Fernandes (B2)', 'P. Desai (CRS)', 'K. Reddy (B1)'];

const FINDINGS = {
  Pass: [
    'No defects found. Task completed in accordance with the AMM.',
    'Completed with no findings. Records updated.',
    'All readings within limits. Aircraft released to service.',
  ],
  'Pass with findings': [
    'Surface corrosion on lower cargo bay frame, blended and treated per SRM.',
    'Chafing on hydraulic line clamp. Clamp replaced, no leaks after pressure test.',
    'Seal wear on door actuator. Seal replaced and leak check satisfactory.',
    'Brake wear pin at 82%, within limits. Noted for follow-up at next check.',
    'Minor scoring on nacelle panel within limits, to be monitored.',
  ],
  Fail: [
    'Cracked bracket found on exhaust mount. Part replaced and re-inspected before release.',
    'Blade tip erosion beyond limits. Component removed and sent for repair.',
  ],
};

function makeAircraft() {
  return FLEET.map(({ id, reg, type, msn, year, base, status, hours, cycles, engines }) => ({
    id, reg, type, msn, year, base, status, hours, cycles, engines,
  }));
}

function makeFlights() {
  const today = startOfToday();
  const out = [];
  FLEET.forEach((a, idx) => {
    const rand = mulberry32(1000 + idx * 77);
    for (let i = 150; i >= 1; i--) {
      if (a.idleDays && i <= a.idleDays) continue;
      if (rand() > (a.flyProb ?? 0.9)) continue;
      const hours = Math.max(0.8, round1(a.avgDaily * (0.6 + rand() * 0.8)));
      const cycles = Math.max(1, Math.round(a.cyclesPerDay * (0.7 + rand() * 0.6)));
      const dest = a.hubs[Math.floor(rand() * a.hubs.length)];
      out.push({
        id: `fl-${a.id}-${i}`,
        aircraftId: a.id,
        date: toISO(addDays(today, -i)),
        route: `${a.base}-${dest}-${a.base}`,
        hours,
        cycles,
      });
    }
  });
  return out;
}

function makeTasks() {
  const today = startOfToday();
  const tasks = [];
  FLEET.forEach((a) => {
    PLANS[a.id].forEach(([key, since], i) => {
      const t = TPL[key];
      const daysAgo =
        since.d ?? Math.round((since.h ? since.h / a.avgDaily : (since.c || 0) / a.cyclesPerDay) || 0);
      tasks.push({
        id: `t-${a.id}-${i + 1}`,
        aircraftId: a.id,
        title: t.title,
        category: t.category,
        ref: t.ref,
        intervalHours: t.intervalHours || 0,
        intervalCycles: t.intervalCycles || 0,
        intervalDays: t.intervalDays || 0,
        lastDate: toISO(addDays(today, -daysAgo)),
        lastHours: round1(a.hours - (since.h ?? daysAgo * a.avgDaily)),
        lastCycles: Math.round(a.cycles - (since.c ?? daysAgo * a.cyclesPerDay)),
      });
    });
  });
  return tasks;
}

function makeInspections() {
  const today = startOfToday();
  const out = [];
  FLEET.forEach((a, idx) => {
    const rand = mulberry32(5000 + idx * 31);
    const plan = PLANS[a.id];
    for (let k = 0; k < 5; k++) {
      const daysAgo = Math.round(18 + k * 70 + rand() * 35);
      const tpl = TPL[plan[(k * 3 + idx) % plan.length][0]];
      const r = rand();
      const result = r < 0.6 ? 'Pass' : r < 0.92 ? 'Pass with findings' : 'Fail';
      const pool = FINDINGS[result];
      out.push({
        id: `i-${a.id}-${k + 1}`,
        aircraftId: a.id,
        taskId: '',
        title: tpl.title,
        type: tpl.category,
        date: toISO(addDays(today, -daysAgo)),
        inspector: INSPECTORS[Math.floor(rand() * INSPECTORS.length)],
        result,
        findings: pool[Math.floor(rand() * pool.length)],
        workOrder: `WO-${2400 + idx * 90 + (5 - k) * 13}`,
        hours: round1(a.hours - daysAgo * a.avgDaily * (a.flyProb ?? 0.9)),
      });
    }
  });
  return out;
}

function makeDocs() {
  const today = startOfToday();
  const iso = (n) => toISO(addDays(today, n));
  const arcIn = { ac1: 200, ac2: 310, ac3: 28, ac4: 95, ac5: -10, ac6: 160 };
  const radioIn = { ac1: 400, ac2: 520, ac3: 380, ac4: 42, ac5: 610, ac6: 300 };
  const sb = { ac1: 'A320-32-1294', ac2: 'A320-32-1294', ac3: 'ATR72-61-1033', ac4: '737-32-1385', ac5: 'BK350-30-0012', ac6: 'Q400-32-0044' };
  const docs = [];
  FLEET.forEach((a, i) => {
    const id = (n) => `d-${a.id}-${n}`;
    docs.push(
      { id: id(1), aircraftId: a.id, title: 'Airworthiness review certificate', category: 'Certificate', ref: `ARC-${a.reg}-26`, issued: iso(arcIn[a.id] - 365), expires: iso(arcIn[a.id]), status: 'Current', fileName: `ARC-${a.reg}.pdf`, notes: 'Annual airworthiness review completed by the continuing airworthiness manager.' },
      { id: id(2), aircraftId: a.id, title: 'Aircraft radio station licence', category: 'Certificate', ref: `ARSL-${a.msn}`, issued: iso(radioIn[a.id] - 730), expires: iso(radioIn[a.id]), status: 'Current', fileName: `ARSL-${a.reg}.pdf`, notes: 'Wireless licence covering VHF, HF and ELT frequencies.' },
      { id: id(3), aircraftId: a.id, title: 'Certificate of registration', category: 'Certificate', ref: `COR-${a.reg}`, issued: iso(-(900 + i * 140)), expires: '', status: 'Current', fileName: `COR-${a.reg}.pdf`, notes: 'No expiry. Reissue required on change of owner or operator.' },
      { id: id(4), aircraftId: a.id, title: `Airworthiness directive AD 2025-0${142 - i * 11} compliance record`, category: 'Airworthiness directive', ref: `AD 2025-0${142 - i * 11}`, issued: iso(-(60 + i * 17)), expires: '', status: 'Current', fileName: `AD-2025-0${142 - i * 11}.pdf`, notes: 'Terminating action accomplished. No repeat inspection required.' },
      { id: id(5), aircraftId: a.id, title: `Service bulletin SB ${sb[a.id]}`, category: 'Service bulletin', ref: `SB ${sb[a.id]}`, issued: iso(-(200 + i * 23)), expires: '', status: 'Current', fileName: `SB-${sb[a.id]}.pdf`, notes: 'Landing gear actuator inspection. Embodied at the last scheduled check.' },
      { id: id(6), aircraftId: a.id, title: 'Weight and balance report', category: 'Report', ref: `WB-${a.reg}-${i + 1}`, issued: iso(-(280 + i * 40)), expires: '', status: 'Current', fileName: `WB-${a.reg}.pdf`, notes: 'Empty weight and CG from the last weighing, used for load sheets.' }
    );
  });
  docs.push(
    { id: 'd-ac1-7', aircraftId: 'ac1', title: 'Aircraft maintenance manual revision 62', category: 'Manual revision', ref: 'AMM REV 62', issued: iso(-400), expires: '', status: 'Superseded', fileName: 'AMM-REV-62.pdf', notes: 'Replaced by revision 64. Kept for audit history.' },
    { id: 'd-ac3-7', aircraftId: 'ac3', title: 'A-check task card pack', category: 'Task card', ref: 'WO-2564', issued: iso(-96), expires: '', status: 'Current', fileName: 'WO-2564-taskcards.pdf', notes: 'Signed task cards from the last A-check.' }
  );
  return docs;
}

export function buildSeed() {
  return {
    aircraft: makeAircraft(),
    tasks: makeTasks(),
    flights: makeFlights(),
    inspections: makeInspections(),
    docs: makeDocs(),
    dismissed: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export const INSPECTOR_NAMES = INSPECTORS;
