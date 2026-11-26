// Hearth & Ledger: hash router and event handling.
// Routes: #/ #/budget #/transactions #/bills #/goals #/debt #/reports
// #/benchmarks #/tools #/settings. State lives in localStorage (data.js).

import {
  loadState, saveState, sampleState, uid, CURRENT_MONTH, shiftMonth, CATEGORIES,
} from './data.js';
import {
  dashboard, budget, transactions, bills, goals, debt, reports,
  benchmarks, tools, settings, missing,
} from './views.js';

const app = document.getElementById('app');
let state = loadState();
let month = CURRENT_MONTH;
let txnFilter = { cat: '', q: '' };
let compareSpend = null;
let toolState = {};

const TITLES = {
  '': 'Dashboard', budget: 'Budget planner', transactions: 'Transactions',
  bills: 'Bills and subscriptions', goals: 'Savings goals', debt: 'Debt payoff',
  reports: 'Reports', benchmarks: 'Benchmarks', tools: 'Tools', settings: 'Data and settings',
};

function download(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function toCSV(rows) {
  return rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
}

function render() {
  window.__shotReady = false;
  const route = (location.hash.replace(/^#\/?/, '') || '').split('/')[0];
  const title = TITLES[route] || 'Not found';
  document.title = title + ' | Hearth & Ledger';
  let html;
  if (route === '') html = dashboard(state, month);
  else if (route === 'budget') html = budget(state, month);
  else if (route === 'transactions') html = transactions(state, month, txnFilter);
  else if (route === 'bills') html = bills(state);
  else if (route === 'goals') html = goals(state);
  else if (route === 'debt') html = debt(state);
  else if (route === 'reports') html = reports(state);
  else if (route === 'benchmarks') html = benchmarks(state, compareSpend);
  else if (route === 'tools') html = tools(state, toolState);
  else if (route === 'settings') html = settings(state);
  else html = missing();
  app.innerHTML = html;
  document.querySelectorAll('.nav-link').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('href') === '#/' + route);
  });
  bind();
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function rerender() {
  saveState(state);
  render();
}

function formData(form) {
  const out = {};
  new FormData(form).forEach((v, k) => { out[k] = v; });
  return out;
}

function bind() {
  // Month picker
  document.querySelectorAll('[data-action="month-prev"]').forEach((b) => b.addEventListener('click', () => { month = shiftMonth(month, -1); render(); }));
  document.querySelectorAll('[data-action="month-next"]').forEach((b) => b.addEventListener('click', () => { month = shiftMonth(month, 1); render(); }));
  document.querySelectorAll('[data-action="month-this"]').forEach((b) => b.addEventListener('click', () => { month = CURRENT_MONTH; render(); }));

  // Budget page
  const payForm = document.getElementById('pay-form');
  if (payForm) payForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.takeHome = Math.max(0, Number(formData(payForm).takeHome) || 0);
    rerender();
  });
  const budgetForm = document.getElementById('budget-form');
  if (budgetForm) budgetForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(budgetForm);
    for (const key of Object.keys(d)) {
      if (key.startsWith('budget-')) state.budgets[key.slice(7)] = Math.max(0, Number(d[key]) || 0);
    }
    saveState(state);
    render();
    const msg = document.getElementById('budget-saved');
    if (msg) msg.textContent = 'Budgets saved.';
  });
  document.querySelectorAll('[data-action="apply-503020"]').forEach((b) => b.addEventListener('click', () => {
    // Split each group's target across its categories in proportion to the
    // current plan, keeping every category present.
    const targets = { needs: state.takeHome * 0.5, wants: state.takeHome * 0.3, savings: state.takeHome * 0.2 };
    const cats = { needs: [], wants: [], savings: [] };
    for (const c of CATEGORIES) cats[c.group].push(c.id);
    for (const g of ['needs', 'wants', 'savings']) {
      const ids = cats[g];
      const sum = ids.reduce((a, id) => a + (state.budgets[id] || 0), 0) || 1;
      for (const id of ids) state.budgets[id] = Math.round((targets[g] * (state.budgets[id] || 0)) / sum);
    }
    rerender();
  }));

  // Transactions
  const txnFilterForm = document.getElementById('txn-filter');
  if (txnFilterForm) txnFilterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(txnFilterForm);
    month = d.month;
    txnFilter = { cat: d.cat, q: d.q };
    render();
  });
  const txnForm = document.getElementById('txn-form');
  if (txnForm) txnForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(txnForm);
    const amount = Number(d.amount);
    if (!d.description || !(amount > 0) || !d.date) return;
    if (d.id) {
      const t = state.transactions.find((x) => x.id === d.id);
      if (t) { t.date = d.date; t.description = d.description; t.category = d.category; t.amount = amount; t.type = d.type; }
    } else {
      state.transactions.push({ id: uid('t'), date: d.date, description: d.description, category: d.category, amount, type: d.type });
    }
    rerender();
  });
  document.querySelectorAll('[data-action="txn-edit"]').forEach((b) => b.addEventListener('click', () => {
    const t = state.transactions.find((x) => x.id === b.dataset.id);
    if (!t) return;
    const f = document.getElementById('txn-form');
    if (!f) return;
    f.elements.id.value = t.id;
    f.elements.date.value = t.date;
    f.elements.description.value = t.description;
    f.elements.category.value = t.category;
    f.elements.amount.value = t.amount;
    f.elements.type.value = t.type;
    document.getElementById('txn-form-title').textContent = 'Edit transaction';
    document.getElementById('txn-form-card').scrollIntoView();
  }));
  document.querySelectorAll('[data-action="txn-delete"]').forEach((b) => b.addEventListener('click', () => {
    state.transactions = state.transactions.filter((x) => x.id !== b.dataset.id);
    rerender();
  }));
  document.querySelectorAll('[data-action="txn-cancel-edit"]').forEach((b) => b.addEventListener('click', () => render()));

  // Bills
  document.querySelectorAll('[data-action="bill-paid"]').forEach((c) => c.addEventListener('change', () => {
    const bill = state.bills.find((x) => x.id === c.dataset.id);
    if (bill) bill.paid = c.checked;
    rerender();
  }));
  const billForm = document.getElementById('bill-form');
  if (billForm) billForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(billForm);
    const amount = Number(d.amount);
    const dueDay = Math.max(1, Math.min(31, Number(d.dueDay) || 1));
    if (!d.name || !(amount > 0)) return;
    if (d.id) {
      const b = state.bills.find((x) => x.id === d.id);
      if (b) { b.name = d.name; b.amount = amount; b.dueDay = dueDay; b.category = d.category; b.autopay = d.autopay === 'true'; }
    } else {
      state.bills.push({ id: uid('b'), name: d.name, amount, dueDay, category: d.category, autopay: d.autopay === 'true', paid: false });
    }
    rerender();
  });
  document.querySelectorAll('[data-action="bill-edit"]').forEach((b) => b.addEventListener('click', () => {
    const bill = state.bills.find((x) => x.id === b.dataset.id);
    if (!bill) return;
    const f = document.getElementById('bill-form');
    f.elements.id.value = bill.id;
    f.elements.name.value = bill.name;
    f.elements.amount.value = bill.amount;
    f.elements.dueDay.value = bill.dueDay;
    f.elements.category.value = bill.category;
    f.elements.autopay.value = String(bill.autopay);
    document.getElementById('bill-form-title').textContent = 'Edit bill';
  }));
  document.querySelectorAll('[data-action="bill-delete"]').forEach((b) => b.addEventListener('click', () => {
    state.bills = state.bills.filter((x) => x.id !== b.dataset.id);
    rerender();
  }));
  document.querySelectorAll('[data-action="bill-cancel-edit"]').forEach((b) => b.addEventListener('click', () => render()));

  // Goals
  document.querySelectorAll('[data-goal-add]').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    const g = state.goals.find((x) => x.id === f.dataset.goalAdd);
    const amount = Number(formData(f).amount);
    if (g && amount > 0) g.saved = Math.round((g.saved + amount) * 100) / 100;
    rerender();
  }));
  const goalForm = document.getElementById('goal-form');
  if (goalForm) goalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(goalForm);
    if (!d.name || !(Number(d.target) > 0)) return;
    if (d.id) {
      const g = state.goals.find((x) => x.id === d.id);
      if (g) { g.name = d.name; g.target = Number(d.target); g.saved = Number(d.saved); g.monthly = Number(d.monthly); g.note = d.note; }
    } else {
      state.goals.push({ id: uid('g'), name: d.name, target: Number(d.target), saved: Number(d.saved) || 0, monthly: Number(d.monthly) || 0, note: d.note || '' });
    }
    rerender();
  });
  document.querySelectorAll('[data-action="goal-edit"]').forEach((b) => b.addEventListener('click', () => {
    const g = state.goals.find((x) => x.id === b.dataset.id);
    if (!g) return;
    const f = document.getElementById('goal-form');
    f.elements.id.value = g.id;
    f.elements.name.value = g.name;
    f.elements.target.value = g.target;
    f.elements.saved.value = g.saved;
    f.elements.monthly.value = g.monthly;
    f.elements.note.value = g.note || '';
    document.getElementById('goal-form-title').textContent = 'Edit goal';
  }));
  document.querySelectorAll('[data-action="goal-delete"]').forEach((b) => b.addEventListener('click', () => {
    state.goals = state.goals.filter((x) => x.id !== b.dataset.id);
    rerender();
  }));
  document.querySelectorAll('[data-action="goal-cancel-edit"]').forEach((b) => b.addEventListener('click', () => render()));

  // Debt
  const debtForm = document.getElementById('debt-form');
  if (debtForm) debtForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(debtForm);
    if (!d.name || !(Number(d.balance) > 0)) return;
    if (d.id) {
      const x = state.debts.find((y) => y.id === d.id);
      if (x) { x.name = d.name; x.balance = Number(d.balance); x.apr = Number(d.apr); x.min = Number(d.min); }
    } else {
      state.debts.push({ id: uid('d'), name: d.name, balance: Number(d.balance), apr: Number(d.apr) || 0, min: Number(d.min) || 0 });
    }
    rerender();
  });
  document.querySelectorAll('[data-action="debt-edit"]').forEach((b) => b.addEventListener('click', () => {
    const x = state.debts.find((y) => y.id === b.dataset.id);
    if (!x) return;
    const f = document.getElementById('debt-form');
    f.elements.id.value = x.id;
    f.elements.name.value = x.name;
    f.elements.balance.value = x.balance;
    f.elements.apr.value = x.apr;
    f.elements.min.value = x.min;
  }));
  document.querySelectorAll('[data-action="debt-delete"]').forEach((b) => b.addEventListener('click', () => {
    state.debts = state.debts.filter((x) => x.id !== b.dataset.id);
    rerender();
  }));
  document.querySelectorAll('[data-action="debt-cancel-edit"]').forEach((b) => b.addEventListener('click', () => render()));
  const extraForm = document.getElementById('extra-form');
  if (extraForm) extraForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.extraPayment = Math.max(0, Number(formData(extraForm).extra) || 0);
    rerender();
  });

  // Benchmarks compare
  const compareForm = document.getElementById('compare-form');
  if (compareForm) compareForm.addEventListener('submit', (e) => {
    e.preventDefault();
    compareSpend = Math.max(0, Number(formData(compareForm).spend) || 0);
    render();
  });

  // Tools
  const fundForm = document.getElementById('fund-form');
  if (fundForm) fundForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(fundForm);
    toolState = { ...toolState, essentials: Number(d.essentials) || 0, coverMonths: Number(d.coverMonths) || 6 };
    render();
  });
  const splitForm = document.getElementById('split-form');
  if (splitForm) splitForm.addEventListener('submit', (e) => {
    e.preventDefault();
    toolState = { ...toolState, pay: Number(formData(splitForm).pay) || 0 };
    render();
  });
  const taxForm = document.getElementById('tax-form');
  if (taxForm) taxForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(taxForm);
    toolState = { ...toolState, gross: Number(d.gross) || 0, status: d.status };
    render();
  });

  // Settings
  const householdForm = document.getElementById('household-form');
  if (householdForm) householdForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = formData(householdForm).householdName.trim();
    if (name) state.householdName = name;
    rerender();
  });
  document.querySelectorAll('[data-action="export-json"]').forEach((b) => b.addEventListener('click', () => {
    download('hearth-ledger-backup.json', JSON.stringify(state, null, 2), 'application/json');
  }));
  document.querySelectorAll('[data-action="export-csv"]').forEach((b) => b.addEventListener('click', () => {
    const rows = [['Date', 'Description', 'Category', 'Type', 'Amount']];
    for (const t of state.transactions) rows.push([t.date, t.description, t.category, t.type, t.amount.toFixed(2)]);
    download('hearth-ledger-transactions.csv', toCSV(rows), 'text/csv');
  }));
  const importForm = document.getElementById('import-form');
  if (importForm) importForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = importForm.elements.file.files[0];
    const msg = document.getElementById('settings-msg');
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || !Array.isArray(parsed.transactions)) throw new Error('bad file');
      state = parsed;
      saveState(state);
      render();
      const m2 = document.getElementById('settings-msg');
      if (m2) m2.textContent = 'Backup imported.';
    } catch {
      if (msg) msg.textContent = 'That file is not a Hearth & Ledger backup.';
    }
  });
  document.querySelectorAll('[data-action="reset-sample"]').forEach((b) => b.addEventListener('click', () => {
    state = sampleState();
    month = CURRENT_MONTH;
    txnFilter = { cat: '', q: '' };
    compareSpend = null;
    toolState = {};
    rerender();
  }));
  document.querySelectorAll('[data-action="clear-all"]').forEach((b) => b.addEventListener('click', () => {
    state = { householdName: 'My household', householdNote: 'No sample data', takeHome: 0, budgets: {}, transactions: [], bills: [], goals: [], debts: [], extraPayment: 0 };
    month = CURRENT_MONTH;
    rerender();
  }));
}

window.addEventListener('hashchange', render);

render();
