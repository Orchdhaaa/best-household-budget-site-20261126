// Hearth & Ledger: data, state and calculations.
// Single source of truth: every total on every page is computed from the
// transactions, bills, goals and debts in state. Nothing hard-codes a total.

export const STORAGE_KEY = 'hearth-ledger-v1';
export const CURRENT_MONTH = '2026-11';

export const CATEGORIES = [
  { id: 'Housing', group: 'needs', color: '#1d4a38' },
  { id: 'Utilities', group: 'needs', color: '#2e7d5b' },
  { id: 'Groceries', group: 'needs', color: '#4c9a6c' },
  { id: 'Dining out', group: 'wants', color: '#d97706' },
  { id: 'Transport', group: 'needs', color: '#3b6ea5' },
  { id: 'Healthcare', group: 'needs', color: '#7c5cbf' },
  { id: 'Insurance', group: 'needs', color: '#5b7a99' },
  { id: 'Entertainment', group: 'wants', color: '#c2410c' },
  { id: 'Subscriptions', group: 'wants', color: '#b45309' },
  { id: 'Clothing', group: 'wants', color: '#8a6d3b' },
  { id: 'Education', group: 'needs', color: '#4a6fa5' },
  { id: 'Personal', group: 'wants', color: '#a16207' },
  { id: 'Savings', group: 'savings', color: '#1d4a38' },
  { id: 'Debt payments', group: 'needs', color: '#9a3412' },
  { id: 'Other', group: 'wants', color: '#6b7280' },
];

export const GROUP_LABELS = {
  needs: 'Needs',
  wants: 'Wants',
  savings: 'Savings and debt payoff',
};

export const GROUP_TARGET = { needs: 0.5, wants: 0.3, savings: 0.2 };

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round2 = (n) => Math.round(n * 100) / 100;

let nextId = 1000;
const tx = (date, description, category, amount, type = 'expense') => ({
  id: 't' + (nextId++), date, description, category, amount, type,
});

export function sampleState() {
  nextId = 1000;
  return {
    householdName: 'The Rivera household',
    householdNote: '2 adults + 1 child',
    takeHome: 7200,
    budgets: {
      Housing: 2100, Utilities: 420, Groceries: 650, 'Dining out': 220,
      Transport: 260, Healthcare: 180, Insurance: 132, Entertainment: 120,
      Subscriptions: 85, Clothing: 90, Education: 60, Personal: 140,
      Savings: 750, 'Debt payments': 422, Other: 100,
    },
    transactions: [
      tx('2026-11-01', 'Paycheck - Rivera household income', 'Other', 7200, 'income'),
      tx('2026-11-01', 'Rent - Maple Court Apartments', 'Housing', 2100),
      tx('2026-11-02', 'Whole Foods Market', 'Groceries', 142.38),
      tx('2026-11-02', 'Electric bill - City Power', 'Utilities', 145),
      tx('2026-11-03', 'Shell - gasoline', 'Transport', 48.2),
      tx('2026-11-03', 'Netflix', 'Subscriptions', 15.49),
      tx('2026-11-04', "Trader Joe's", 'Groceries', 96.75),
      tx('2026-11-05', 'Chipotle', 'Dining out', 28.4),
      tx('2026-11-06', 'CVS Pharmacy', 'Healthcare', 34.6),
      tx('2026-11-07', 'Internet - FiberNet', 'Utilities', 79),
      tx('2026-11-08', 'Amazon - household items', 'Other', 63.12),
      tx('2026-11-09', 'Costco', 'Groceries', 187.55),
      tx('2026-11-10', 'Spotify', 'Subscriptions', 11.99),
      tx('2026-11-11', 'Shell - gasoline', 'Transport', 52.1),
      tx('2026-11-12', 'Olive Garden - family dinner', 'Dining out', 64.8),
      tx('2026-11-13', 'Water bill - City Water', 'Utilities', 62),
      tx('2026-11-14', 'Target - kids clothes', 'Clothing', 58.9),
      tx('2026-11-15', 'Phone - T-Mobile', 'Utilities', 110),
      tx('2026-11-16', 'Movie night - AMC', 'Entertainment', 38.5),
      tx('2026-11-17', 'Whole Foods Market', 'Groceries', 128.9),
      tx('2026-11-18', 'Car insurance - State Farm', 'Insurance', 132),
      tx('2026-11-19', 'Gym membership', 'Personal', 45),
      tx('2026-11-20', 'Credit card payment', 'Debt payments', 55),
      tx('2026-11-20', 'Auto loan payment', 'Debt payments', 289),
      tx('2026-11-20', 'Student loan payment', 'Debt payments', 78),
      tx('2026-11-21', 'Transfer to emergency fund', 'Savings', 400),
      tx('2026-11-21', 'Transfer to vacation fund', 'Savings', 150),
      tx('2026-11-21', 'Transfer to car fund', 'Savings', 200),
      tx('2026-11-22', 'Piano lessons - Mia', 'Education', 60),
      tx('2026-11-23', 'Shell - gasoline', 'Transport', 44.75),
      tx('2026-11-24', 'Costco', 'Groceries', 112.4),
      tx('2026-11-25', 'Thanksgiving dinner groceries', 'Groceries', 86.3),
      tx('2026-11-26', 'Haircut', 'Personal', 32),
    ],
    bills: [
      { id: 'b1', name: 'Rent - Maple Court Apartments', amount: 2100, dueDay: 1, category: 'Housing', autopay: true, paid: true },
      { id: 'b2', name: 'Electric - City Power', amount: 145, dueDay: 5, category: 'Utilities', autopay: true, paid: true },
      { id: 'b3', name: 'Internet - FiberNet', amount: 79, dueDay: 7, category: 'Utilities', autopay: true, paid: true },
      { id: 'b4', name: 'Water - City Water', amount: 62, dueDay: 12, category: 'Utilities', autopay: false, paid: true },
      { id: 'b5', name: 'Phone - T-Mobile', amount: 110, dueDay: 15, category: 'Utilities', autopay: true, paid: true },
      { id: 'b6', name: 'Car insurance - State Farm', amount: 132, dueDay: 18, category: 'Insurance', autopay: true, paid: true },
      { id: 'b7', name: 'Netflix', amount: 15.49, dueDay: 3, category: 'Subscriptions', autopay: true, paid: true },
      { id: 'b8', name: 'Spotify', amount: 11.99, dueDay: 10, category: 'Subscriptions', autopay: true, paid: true },
      { id: 'b9', name: 'Gym membership', amount: 45, dueDay: 19, category: 'Personal', autopay: false, paid: false },
    ],
    goals: [
      { id: 'g1', name: 'Emergency fund', target: 10000, saved: 6400, monthly: 400, note: '6 months of essential spending' },
      { id: 'g2', name: 'Family vacation', target: 2400, saved: 900, monthly: 150, note: 'Summer trip to the coast' },
      { id: 'g3', name: 'New car down payment', target: 8000, saved: 2150, monthly: 200, note: 'Replace the 2016 sedan' },
    ],
    debts: [
      { id: 'd1', name: 'Credit card', balance: 1850, apr: 24.99, min: 55 },
      { id: 'd2', name: 'Auto loan', balance: 9400, apr: 6.9, min: 289 },
      { id: 'd3', name: 'Student loan', balance: 4200, apr: 5.5, min: 78 },
    ],
    extraPayment: 200,
  };
}

// ---- persistence ----
export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return sampleState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) return sampleState();
    return parsed;
  } catch {
    return sampleState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ---- formatting ----
export const money = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money0 = (n) => '$' + Math.round(Number(n || 0)).toLocaleString('en-US');
export const pct = (n) => (n * 100).toFixed(1) + '%';

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return MONTH_NAMES[m - 1] + ' ' + y;
}
export function shiftMonth(key, delta) {
  let [y, m] = key.split('-').map(Number);
  m += delta;
  while (m < 1) { m += 12; y -= 1; }
  while (m > 12) { m -= 12; y += 1; }
  return y + '-' + String(m).padStart(2, '0');
}
export function monthKeys12() {
  const keys = [];
  let k = CURRENT_MONTH;
  for (let i = 0; i < 12; i++) { keys.unshift(k); k = shiftMonth(k, -1); }
  return keys;
}
export function fmtDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return MONTH_NAMES[m - 1].slice(0, 3) + ' ' + d + ', ' + y;
}
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---- monthly math (single source of truth) ----
export function monthTxns(state, monthKey) {
  return state.transactions.filter((t) => t.date.slice(0, 7) === monthKey);
}

export function monthSummary(state, monthKey) {
  const txns = monthTxns(state, monthKey);
  const byCat = {};
  for (const c of CATEGORIES) byCat[c.id] = 0;
  let income = 0;
  let totalOut = 0;
  for (const t of txns) {
    if (t.type === 'income') { income += t.amount; continue; }
    totalOut += t.amount;
    if (byCat[t.category] !== undefined) byCat[t.category] += t.amount;
  }
  const saved = byCat.Savings || 0;
  const spending = totalOut - saved;
  const byGroup = { needs: 0, wants: 0, savings: 0 };
  for (const c of CATEGORIES) {
    byGroup[c.group] += byCat[c.id];
  }
  return { income, totalOut, spending, saved, byCat, byGroup, leftover: income - totalOut, txns };
}

export function plannedTotal(state) {
  return Object.values(state.budgets).reduce((a, b) => a + b, 0);
}

export function plannedByGroup(state) {
  const g = { needs: 0, wants: 0, savings: 0 };
  for (const c of CATEGORIES) g[c.group] += state.budgets[c.id] || 0;
  return g;
}

// ---- 12-month history: deterministic, seeded, reproducible ----
// November 2026 comes straight from the transactions. Earlier months are
// generated from the November pattern with small seeded variation.
export function buildHistory(state) {
  const keys = monthKeys12();
  const nov = monthSummary(state, CURRENT_MONTH);
  const rng = mulberry32(20261126);
  const out = [];
  for (const key of keys) {
    if (key === CURRENT_MONTH) {
      out.push({ month: key, income: round2(nov.income), byCat: { ...nov.byCat }, spending: round2(nov.spending), saved: round2(nov.saved), totalOut: round2(nov.totalOut) });
      continue;
    }
    const byCat = {};
    let spending = 0;
    let totalOut = 0;
    for (const c of CATEGORIES) {
      let base = nov.byCat[c.id] || 0;
      let v;
      if (c.id === 'Housing' || c.id === 'Debt payments') v = base;
      else if (c.id === 'Savings') v = round2(650 + rng() * 200);
      else if (c.id === 'Utilities') v = round2(base * (0.9 + rng() * 0.25));
      else v = base === 0 ? 0 : round2(base * (0.85 + rng() * 0.3));
      byCat[c.id] = v;
      totalOut += v;
      if (c.id !== 'Savings') spending += v;
    }
    const income = key === '2025-12' ? 7500 : 7200;
    out.push({ month: key, income, byCat, spending: round2(spending), saved: round2(byCat.Savings), totalOut: round2(totalOut) });
  }
  return out;
}

// ---- debt payoff simulation ----
export function simulatePayoff(debts, extraMonthly, order) {
  const list = debts.map((d) => ({ ...d }));
  if (order === 'snowball') list.sort((a, b) => a.balance - b.balance);
  else list.sort((a, b) => b.apr - a.apr);
  const balances = list.map((d) => d.balance);
  const totalMin = list.reduce((a, d) => a + d.min, 0);
  const monthly = totalMin + extraMonthly;
  let interest = 0;
  let months = 0;
  const orderNames = list.map((d) => d.name);
  while (balances.some((b) => b > 0.005) && months < 600) {
    months += 1;
    for (let i = 0; i < balances.length; i++) {
      if (balances[i] <= 0) continue;
      const mInterest = balances[i] * (list[i].apr / 100 / 12);
      interest += mInterest;
      balances[i] += mInterest;
    }
    let pool = monthly;
    for (let i = 0; i < balances.length; i++) {
      if (balances[i] <= 0) continue;
      const pay = Math.min(balances[i], list[i].min);
      balances[i] -= pay;
      pool -= pay;
    }
    for (let i = 0; i < balances.length && pool > 0.005; i++) {
      if (balances[i] <= 0) continue;
      const pay = Math.min(balances[i], pool);
      balances[i] -= pay;
      pool -= pay;
    }
  }
  const payoff = shiftMonth(CURRENT_MONTH, months);
  return { months, totalInterest: round2(interest), payoffMonth: payoff, order: orderNames, monthly };
}

export function projectedFinish(goal, fromMonth) {
  if (goal.monthly <= 0) return null;
  const remaining = goal.target - goal.saved;
  if (remaining <= 0) return 'Reached';
  const months = Math.ceil(remaining / goal.monthly);
  return monthLabel(shiftMonth(fromMonth, months));
}

// ---- verified benchmarks (26 Nov 2026, primary sources, do not change) ----
export const BENCHMARKS = {
  bls: {
    source: 'Bureau of Labor Statistics, Consumer Expenditure Survey 2024, released 19 Dec 2025',
    annualSpending: 78535,
    monthlySpending: 6545,
    incomeBeforeTax: 104207,
    categories: [
      { name: 'Housing', annual: 26266, share: 33.4 },
      { name: 'Transportation', annual: 13318, share: 17.0 },
      { name: 'Food', annual: 10169, share: 12.9, note: 'At home $6,224, away from home $3,945' },
      { name: 'Healthcare', annual: null, share: 7.9 },
      { name: 'Personal insurance and pensions', annual: null, share: 12.5 },
      { name: 'Entertainment', annual: null, share: 4.6 },
      { name: 'Apparel and services', annual: null, share: 2.5 },
      { name: 'Cash contributions', annual: null, share: 2.9 },
      { name: 'Education', annual: null, share: 2.0 },
    ],
  },
  census: {
    source: 'U.S. Census Bureau, 2024 American Community Survey 1-year estimates',
    medianHouseholdIncome: 81604,
    priorYear: 80002,
    change: 2.0,
  },
  tax2026: {
    source: 'IRS Revenue Procedure 2025-32, tax year 2026',
    standardDeduction: { single: 16100, joint: 32200, head: 24150 },
    brackets: {
      single: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [640600, 0.35], [Infinity, 0.37]],
      joint: [[24800, 0.10], [100800, 0.12], [211400, 0.22], [403550, 0.24], [512450, 0.32], [768700, 0.35], [Infinity, 0.37]],
      head: [[18650, 0.10], [75600, 0.12], [158550, 0.22], [302400, 0.24], [384350, 0.32], [576650, 0.35], [Infinity, 0.37]],
    },
  },
};

export function estimateTax(grossIncome, status) {
  const std = BENCHMARKS.tax2026.standardDeduction[status];
  const taxable = Math.max(0, grossIncome - std);
  const brackets = BENCHMARKS.tax2026.brackets[status];
  let tax = 0;
  let prev = 0;
  for (const [top, rate] of brackets) {
    if (taxable <= prev) break;
    const slice = Math.min(taxable, top) - prev;
    tax += slice * rate;
    prev = top;
  }
  return { taxable: round2(taxable), tax: round2(tax), effective: taxable > 0 ? tax / taxable : 0 };
}

export function uid(prefix) {
  return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
}
