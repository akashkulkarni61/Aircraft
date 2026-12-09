export const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

export const parseISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const toISO = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const todayISO = () => toISO(startOfToday());

export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const daysBetween = (a, b) => Math.round((b - a) / 86400000);

export const fmtDate = (s) =>
  s
    ? parseISO(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : '-';

export const fmtShort = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export const fmtNum = (n, digits = 0) =>
  Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

export const plural = (n, word) => `${fmtNum(n)} ${word}${n === 1 ? '' : 's'}`;

export const weekStart = (iso) => {
  const d = parseISO(iso);
  const day = (d.getDay() + 6) % 7;
  return toISO(addDays(d, -day));
};

export const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'short' });
};
