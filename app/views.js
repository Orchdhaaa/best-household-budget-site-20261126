// Hearth & Ledger: HTML for every page. All figures come from data.js
// calculations over the same state, so every page agrees with every other.

import {
  CATEGORIES, GROUP_LABELS, GROUP_TARGET, BENCHMARKS, CURRENT_MONTH,
  monthLabel, shiftMonth, monthKeys12, fmtDate, money, money0, pct, esc,
  monthTxns, monthSummary, plannedTotal, plannedByGroup, buildHistory, simulatePayoff,
  projectedFinish, estimateTax,
} from './data.js';

const SAMPLE_BADGE = '<span class="sample-badge">Sample household</span>';

function donut(segments, size = 180) {
  const r = 70;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  let offset = 0;
  const arcs = segments.map((s) => {
    const frac = s.value / total;
    const dash = frac * c;
    const el = `<circle cx="90" cy="90" r="${r}" fill="none" stroke="${s.color}" stroke-width="26" stroke-dasharray="${dash.toFixed(1)} ${(c - dash).toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" />`;
    offset += dash;
    return el;
  }).join('');
  return `<svg viewBox="0 0 180 180" width="${size}" height="${size}" role="img" aria-label="Spending by category chart">${arcs}<text x="90" y="86" text-anchor="middle" class="donut-center">${money0(total)}</text><text x="90" y="106" text-anchor="middle" class="donut-sub">spent</text></svg>`;
}

function barRow(label, value, max, color, right) {
  const w = max > 0 ? Math.max(2, (value / max) * 100) : 0;
  return `<div class="bar-row"><span class="bar-label">${esc(label)}</span><div class="bar-track"><div class="bar-fill" style="width:${w.toFixed(1)}%;background:${color}"></div></div><span class="bar-value num">${right}</span></div>`;
}

function progressBar(value, color = '#1d4a38') {
  const w = Math.max(0, Math.min(100, value * 100));
  return `<div class="progress"><div class="progress-fill" style="width:${w.toFixed(1)}%;background:${color}"></div></div>`;
}

function monthPicker(month) {
  const isCurrent = month === CURRENT_MONTH;
  return `<div class="month-picker">
    <button type="button" class="btn btn-ghost" data-action="month-prev" aria-label="Previous month">&larr; Prev</button>
    <strong class="month-name">${monthLabel(month)}</strong>
    <button type="button" class="btn btn-ghost" data-action="month-next" aria-label="Next month">Next &rarr;</button>
    ${isCurrent ? '' : '<button type="button" class="btn btn-ghost" data-action="month-this">This month</button>'}
  </div>`;
}

function insightLine(state, s) {
  const over = CATEGORIES.filter((c) => (state.budgets[c.id] || 0) > 0 && s.byCat[c.id] > (state.budgets[c.id] || 0));
  const top = [...CATEGORIES].sort((a, b) => s.byCat[b.id] - s.byCat[a.id])[0];
  const rate = s.income > 0 ? (s.income - s.totalOut) / s.income : 0;
  let line;
  if (over.length > 0) {
    line = `Insight: ${top.id} is your biggest spend at ${money(s.byCat[top.id])}, and ${over.length} categor${over.length === 1 ? 'y is' : 'ies are'} over budget (${over.map((c) => c.id).join(', ')}).`;
  } else {
    line = `Insight: every category is within budget. ${top.id} is your biggest spend at ${money(s.byCat[top.id])}.`;
  }
  return `<p class="insight">${esc(line)} Savings rate this month is ${pct(rate)}.</p>`;
}

// ---------- Dashboard ----------
export function dashboard(state, month) {
  const s = monthSummary(state, month);
  const hist = month === CURRENT_MONTH ? null : buildHistory(state).find((h) => h.month === month);
  const byCat = hist ? hist.byCat : s.byCat;
  const income = hist ? hist.income : s.income;
  const spending = hist ? hist.spending : s.spending;
  const saved = hist ? hist.saved : s.saved;
  const totalOut = hist ? hist.totalOut : s.totalOut;
  const leftover = income - totalOut;
  const health = income > 0 ? Math.max(0, Math.min(1, spending / income)) : 0;
  const healthLabel = health <= 0.6 ? 'Healthy' : health <= 0.8 ? 'Watch it' : 'Overextended';
  const healthColor = health <= 0.6 ? '#1d4a38' : health <= 0.8 ? '#d97706' : '#b91c1c';
  const cats = [...CATEGORIES].filter((c) => byCat[c.id] > 0 && c.id !== 'Savings').sort((a, b) => byCat[b.id] - byCat[a.id]);
  const maxCat = cats.length ? cats[0] ? byCat[cats[0].id] : 0 : 0;
  const topGoal = [...state.goals].sort((a, b) => (b.saved / b.target) - (a.saved / a.target))[0];

  // Upcoming bills: unpaid bills (overdue) plus bills whose next due date
  // falls in the next 7 days (Dec 1 rent, Dec 3 streaming, Dec 5 electric).
  const nextBills = month === CURRENT_MONTH
    ? [
        ...state.bills.filter((b) => !b.paid).map((b) => ({ ...b, label: 'Overdue, due day ' + b.dueDay })),
        ...state.bills.filter((b) => b.dueDay <= 5).map((b) => ({ ...b, label: 'Due Dec ' + b.dueDay })),
      ]
    : [];
  const recent = [...s.txns].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 8);
  const unpaidTotal = state.bills.filter((b) => !b.paid).reduce((a, b) => a + b.amount, 0);

  return `<div class="page-head"><div><h1>Dashboard</h1><p class="lede">${esc(state.householdName)} ${SAMPLE_BADGE} &middot; ${esc(state.householdNote)}</p></div>${monthPicker(month)}</div>
  ${month !== CURRENT_MONTH ? `<p class="notice">Viewing ${monthLabel(month)} from the 12-month history. Itemized transactions are kept for November 2026.</p>` : ''}
  <section class="stat-grid">
    <div class="stat-card"><span class="stat-label">Income</span><strong class="stat-value num">${money(income)}</strong><span class="stat-sub">Take-home pay ${money0(state.takeHome)} / month</span></div>
    <div class="stat-card"><span class="stat-label">Spending</span><strong class="stat-value num">${money(spending)}</strong><span class="stat-sub">Excludes savings transfers</span></div>
    <div class="stat-card"><span class="stat-label">Saved</span><strong class="stat-value num">${money(saved)}</strong><span class="stat-sub">${pct(income > 0 ? saved / income : 0)} of income</span></div>
    <div class="stat-card"><span class="stat-label">Left over</span><strong class="stat-value num">${money(leftover)}</strong><span class="stat-sub">Income minus everything out</span></div>
  </section>
  ${insightLine(state, s)}
  <div class="two-col">
    <section class="card">
      <h2>Budget health</h2>
      <div class="health-line"><strong style="color:${healthColor}">${healthLabel}</strong><span class="num">${pct(health)} of income spent</span></div>
      ${progressBar(health, healthColor)}
      <p class="muted">Spending ${money(spending)} of ${money(income)} income. Planned budget for the month is ${money(plannedTotal(state))}.</p>
      <h2 class="sub">Spending by category</h2>
      ${cats.slice(0, 8).map((c) => barRow(c.id, byCat[c.id], maxCat, c.color, money(byCat[c.id]))).join('')}
    </section>
    <section class="card">
      <h2>Where the money goes</h2>
      <div class="donut-wrap">${donut(cats.map((c) => ({ value: byCat[c.id], color: c.color })))}</div>
      <ul class="legend">${cats.slice(0, 8).map((c) => `<li><span class="swatch" style="background:${c.color}"></span>${esc(c.id)} <span class="num">${money(byCat[c.id])}</span></li>`).join('')}</ul>
    </section>
  </div>
  <div class="two-col">
    <section class="card">
      <h2>Upcoming bills</h2>
      ${month === CURRENT_MONTH ? (nextBills.length ? `<ul class="bill-list">${nextBills.map((b) => `<li><span>${esc(b.name)}</span><span class="num">${money(b.amount)}</span><span class="due">${esc(b.label)}</span></li>`).join('')}</ul><p class="muted">Unpaid this month: <strong class="num">${money(unpaidTotal)}</strong> across ${state.bills.filter((b) => !b.paid).length} bill(s). <a href="#/bills">Manage bills</a></p>` : '<p>All bills for this month are paid. <a href="#/bills">See bills</a></p>') : '<p class="muted">Bills are tracked for the current month. <a href="#/bills">See bills</a></p>'}
      <h2 class="sub">Savings goal progress</h2>
      ${topGoal ? `<p><strong>${esc(topGoal.name)}</strong> &middot; <span class="num">${money(topGoal.saved)}</span> of <span class="num">${money(topGoal.target)}</span> (${pct(topGoal.saved / topGoal.target)})</p>${progressBar(topGoal.saved / topGoal.target)}<p class="muted">Projected finish: ${esc(projectedFinish(topGoal, CURRENT_MONTH) || 'n/a')} at ${money(topGoal.monthly)}/month. <a href="#/goals">All goals</a></p>` : '<p>No goals yet. <a href="#/goals">Add one</a></p>'}
    </section>
    <section class="card">
      <h2>Recent transactions</h2>
      ${month === CURRENT_MONTH ? `<table class="table"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="r">Amount</th></tr></thead><tbody>${recent.map((t) => `<tr><td>${fmtDate(t.date)}</td><td>${esc(t.description)}</td><td>${esc(t.category)}</td><td class="r num ${t.type === 'income' ? 'income' : ''}">${t.type === 'income' ? '+' : '-'}${money(t.amount)}</td></tr>`).join('')}</tbody></table><p><a href="#/transactions">See all ${s.txns.length} transactions</a></p>` : '<p class="muted">Itemized transactions are kept for November 2026. <a href="#/reports">See the 12-month reports</a></p>'}
    </section>
  </div>`;
}

// ---------- Budget planner ----------
export function budget(state, month) {
  const s = monthSummary(state, month);
  const planned = plannedByGroup(state);
  const actual = s.byGroup;
  const rows = CATEGORIES.map((c) => {
    const plan = state.budgets[c.id] || 0;
    const spent = s.byCat[c.id] || 0;
    const rem = plan - spent;
    const ratio = plan > 0 ? spent / plan : 0;
    const badge = spent > plan ? '<span class="badge badge-over">Over by ' + money(spent - plan) + '</span>' : '<span class="badge badge-ok">Under by ' + money(plan - spent) + '</span>';
    return `<tr><td>${esc(c.id)}</td><td class="num">${money(plan)}</td><td class="num">${money(spent)}</td><td class="num ${rem < 0 ? 'over' : ''}">${money(rem)}</td><td>${progressBar(Math.min(1, ratio), ratio > 1 ? '#b91c1c' : c.color)}</td><td>${badge}</td></tr>`;
  }).join('');
  const groupRow = (key) => {
    const target = Math.round(state.takeHome * GROUP_TARGET[key]);
    const a = actual[key];
    return `<tr><td><strong>${GROUP_LABELS[key]}</strong></td><td class="num">${money(target)}</td><td class="num">${money(a)}</td><td class="num">${pct(state.takeHome > 0 ? a / state.takeHome : 0)} of pay</td><td>${progressBar(target > 0 ? a / target : 0, a > target ? '#b91c1c' : '#1d4a38')}</td></tr>`;
  };
  return `<div class="page-head"><div><h1>Budget planner</h1><p class="lede">${esc(state.householdName)} ${SAMPLE_BADGE}</p></div>${monthPicker(month)}</div>
  <section class="card">
    <h2>Monthly take-home pay</h2>
    <form id="pay-form" class="inline-form">
      <label>Take-home pay per month <input type="number" name="takeHome" min="0" step="1" value="${state.takeHome}" required></label>
      <button class="btn" type="submit">Save pay</button>
      <span class="muted">Used for the 50/30/20 targets below.</span>
    </form>
  </section>
  <section class="card">
    <h2>50/30/20 targets vs actual</h2>
    <p class="muted">The 50/30/20 rule is a rule of thumb from Elizabeth Warren's book "All Your Worth": about 50% of take-home pay for needs, 30% for wants, 20% for savings and extra debt payoff.</p>
    <table class="table"><thead><tr><th>Group</th><th class="r">Target (50/30/20)</th><th class="r">Actual</th><th class="r">Share of pay</th><th>Progress to target</th></tr></thead><tbody>
    ${groupRow('needs')}${groupRow('wants')}${groupRow('savings')}
    </tbody></table>
    <p><button type="button" class="btn" data-action="apply-503020">Apply 50/30/20 to the category budgets</button> <span class="muted">Splits each group's target across its categories in proportion to the current plan.</span></p>
  </section>
  <section class="card">
    <h2>Category budgets for ${monthLabel(month)}</h2>
    <form id="budget-form">
    <table class="table"><thead><tr><th>Category</th><th class="r">Planned</th><th class="r">Spent</th><th class="r">Remaining</th><th>Progress</th><th>Status</th></tr></thead><tbody>${rows}</tbody>
    <tfoot><tr><td><strong>Total</strong></td><td class="r num"><strong>${money(plannedTotal(state))}</strong></td><td class="r num"><strong>${money(s.totalOut)}</strong></td><td class="r num"><strong>${money(plannedTotal(state) - s.totalOut)}</strong></td><td></td><td></td></tr></tfoot></table>
    <p class="muted">Edit a planned amount, then save. Spent comes from the transactions, so it always matches the Transactions page.</p>
    <div class="edit-grid">${CATEGORIES.map((c) => `<label>${esc(c.id)} <input type="number" name="budget-${esc(c.id)}" min="0" step="1" value="${state.budgets[c.id] || 0}"></label>`).join('')}</div>
    <p><button class="btn" type="submit">Save budgets</button> <span id="budget-saved" class="muted"></span></p>
    </form>
  </section>`;
}

// ---------- Transactions ----------
export function transactions(state, month, filter) {
  const isCurrent = month === CURRENT_MONTH;
  const txns = [...monthTxns(state, month)].sort((a, b) => b.date.localeCompare(a.date));
  const f = filter || { cat: '', q: '' };
  const filtered = txns.filter((t) => (!f.cat || t.category === f.cat) && (!f.q || (t.description + ' ' + t.category).toLowerCase().includes(f.q.toLowerCase())));
  const total = filtered.reduce((a, t) => a + (t.type === 'income' ? t.amount : -t.amount), 0);
  const hist = isCurrent ? null : buildHistory(state).find((h) => h.month === month);
  const options = monthKeys12().map((k) => `<option value="${k}" ${k === month ? 'selected' : ''}>${monthLabel(k)}</option>`).join('');
  const catOptions = ['<option value="">All categories</option>', ...CATEGORIES.map((c) => `<option value="${esc(c.id)}" ${f.cat === c.id ? 'selected' : ''}>${esc(c.id)}</option>`)].join('');
  return `<div class="page-head"><div><h1>Transactions</h1><p class="lede">${esc(state.householdName)} ${SAMPLE_BADGE}</p></div></div>
  <section class="card">
    <form id="txn-filter" class="filter-row">
      <label>Month <select name="month">${options}</select></label>
      <label>Category <select name="cat">${catOptions}</select></label>
      <label>Search <input type="search" name="q" value="${esc(f.q)}" placeholder="Description or category"></label>
      <button class="btn" type="submit">Filter</button>
    </form>
    ${isCurrent ? '' : `<p class="notice">Itemized transactions are kept for November 2026. For ${monthLabel(month)} the totals below come from the 12-month history.</p>`}
    ${isCurrent ? `<table class="table"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Type</th><th class="r">Amount</th><th></th></tr></thead><tbody>
    ${filtered.map((t) => `<tr><td>${fmtDate(t.date)}</td><td>${esc(t.description)}</td><td>${esc(t.category)}</td><td>${t.type}</td><td class="r num ${t.type === 'income' ? 'income' : ''}">${t.type === 'income' ? '+' : '-'}${money(t.amount)}</td><td class="row-actions"><button type="button" class="btn btn-small" data-action="txn-edit" data-id="${t.id}">Edit</button> <button type="button" class="btn btn-small btn-danger" data-action="txn-delete" data-id="${t.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="6">No transactions match this filter.</td></tr>'}
    </tbody><tfoot><tr><td colspan="4"><strong>Running total (income minus spending)</strong></td><td class="r num"><strong>${money(total)}</strong></td><td></td></tr></tfoot></table>`
    : `<table class="table"><thead><tr><th>Category</th><th class="r">Amount</th></tr></thead><tbody>${CATEGORIES.filter((c) => hist.byCat[c.id] > 0).map((c) => `<tr><td>${esc(c.id)}</td><td class="r num">${money(hist.byCat[c.id])}</td></tr>`).join('')}</tbody><tfoot><tr><td><strong>Total out</strong></td><td class="r num"><strong>${money(hist.totalOut)}</strong></td></tr><tr><td><strong>Income</strong></td><td class="r num"><strong>${money(hist.income)}</strong></td></tr></tfoot></table>`}
  </section>
  <section class="card" id="txn-form-card">
    <h2 id="txn-form-title">Add a transaction</h2>
    <form id="txn-form" class="form-grid">
      <input type="hidden" name="id" value="">
      <label>Date <input type="date" name="date" value="2026-11-26" required></label>
      <label>Description <input type="text" name="description" maxlength="120" required placeholder="e.g. Costco"></label>
      <label>Category <select name="category">${CATEGORIES.map((c) => `<option>${esc(c.id)}</option>`).join('')}</select></label>
      <label>Amount ($) <input type="number" name="amount" min="0.01" step="0.01" required placeholder="0.00"></label>
      <label>Type <select name="type"><option value="expense">Expense</option><option value="income">Income</option></select></label>
      <span></span><span><button class="btn" type="submit">Save transaction</button> <button type="button" class="btn btn-ghost" data-action="txn-cancel-edit">Cancel edit</button></span>
    </form>
    <p class="muted">Adding, editing or deleting here updates the Dashboard, Budget and Reports totals at once, because they all read the same transactions.</p>
  </section>`;
}

// ---------- Bills ----------
export function bills(state) {
  const unpaid = state.bills.filter((b) => !b.paid);
  const unpaidTotal = unpaid.reduce((a, b) => a + b.amount, 0);
  const monthlyTotal = state.bills.reduce((a, b) => a + b.amount, 0);
  const sorted = [...state.bills].sort((a, b) => a.dueDay - b.dueDay);
  return `<div class="page-head"><div><h1>Bills and subscriptions</h1><p class="lede">${esc(state.householdName)} ${SAMPLE_BADGE} &middot; Paid status is for November 2026</p></div></div>
  <section class="stat-grid">
    <div class="stat-card"><span class="stat-label">Monthly bills total</span><strong class="stat-value num">${money(monthlyTotal)}</strong><span class="stat-sub">${state.bills.length} recurring bills</span></div>
    <div class="stat-card"><span class="stat-label">Unpaid this month</span><strong class="stat-value num">${money(unpaidTotal)}</strong><span class="stat-sub">${unpaid.length} bill(s) still open</span></div>
    <div class="stat-card"><span class="stat-label">On autopay</span><strong class="stat-value num">${state.bills.filter((b) => b.autopay).length} of ${state.bills.length}</strong><span class="stat-sub">Autopay bills are marked paid on their due day</span></div>
  </section>
  <section class="card">
    <table class="table"><thead><tr><th>Bill</th><th>Category</th><th class="r">Amount</th><th>Due day</th><th>Autopay</th><th>Paid</th><th></th></tr></thead><tbody>
    ${sorted.map((b) => `<tr><td>${esc(b.name)}</td><td>${esc(b.category)}</td><td class="r num">${money(b.amount)}</td><td>${b.dueDay}</td><td>${b.autopay ? 'Yes' : 'No'}</td><td><label class="paid-toggle"><input type="checkbox" data-action="bill-paid" data-id="${b.id}" ${b.paid ? 'checked' : ''}> ${b.paid ? 'Paid' : 'Unpaid'}</label></td><td class="row-actions"><button type="button" class="btn btn-small" data-action="bill-edit" data-id="${b.id}">Edit</button> <button type="button" class="btn btn-small btn-danger" data-action="bill-delete" data-id="${b.id}">Delete</button></td></tr>`).join('')}
    </tbody></table>
  </section>
  <section class="card">
    <h2 id="bill-form-title">Add a bill</h2>
    <form id="bill-form" class="form-grid">
      <input type="hidden" name="id" value="">
      <label>Name <input type="text" name="name" maxlength="120" required placeholder="e.g. Water - City Water"></label>
      <label>Amount ($) <input type="number" name="amount" min="0.01" step="0.01" required></label>
      <label>Due day of month <input type="number" name="dueDay" min="1" max="31" required></label>
      <label>Category <select name="category">${CATEGORIES.map((c) => `<option>${esc(c.id)}</option>`).join('')}</select></label>
      <label>Autopay <select name="autopay"><option value="true">Yes</option><option value="false">No</option></select></label>
      <span></span><span><button class="btn" type="submit">Save bill</button> <button type="button" class="btn btn-ghost" data-action="bill-cancel-edit">Cancel edit</button></span>
    </form>
  </section>`;
}

// ---------- Goals ----------
export function goals(state) {
  const totalSaved = state.goals.reduce((a, g) => a + g.saved, 0);
  const totalTarget = state.goals.reduce((a, g) => a + g.target, 0);
  return `<div class="page-head"><div><h1>Savings goals</h1><p class="lede">${esc(state.householdName)} ${SAMPLE_BADGE}</p></div></div>
  <section class="stat-grid">
    <div class="stat-card"><span class="stat-label">Saved across goals</span><strong class="stat-value num">${money(totalSaved)}</strong><span class="stat-sub">of ${money(totalTarget)} total target</span></div>
    <div class="stat-card"><span class="stat-label">Monthly contributions</span><strong class="stat-value num">${money(state.goals.reduce((a, g) => a + g.monthly, 0))}</strong><span class="stat-sub">per month, all goals</span></div>
  </section>
  <div class="goal-grid">
  ${state.goals.map((g) => {
    const ratio = g.target > 0 ? g.saved / g.target : 0;
    const finish = projectedFinish(g, CURRENT_MONTH);
    return `<section class="card goal-card">
      <h2>${esc(g.name)}</h2>
      <p class="muted">${esc(g.note || '')}</p>
      <p class="goal-amounts"><strong class="num">${money(g.saved)}</strong> saved of <span class="num">${money(g.target)}</span> &middot; ${pct(ratio)}</p>
      ${progressBar(ratio)}
      <p class="muted">Monthly contribution: <span class="num">${money(g.monthly)}</span> &middot; Projected finish: <strong>${esc(finish || 'Set a monthly contribution')}</strong></p>
      <form class="inline-form" data-goal-add="${g.id}">
        <label>Add funds ($) <input type="number" name="amount" min="0.01" step="0.01" required></label>
        <button class="btn btn-small" type="submit">Add funds</button>
      </form>
      <p class="row-actions"><button type="button" class="btn btn-small" data-action="goal-edit" data-id="${g.id}">Edit</button> <button type="button" class="btn btn-small btn-danger" data-action="goal-delete" data-id="${g.id}">Delete</button></p>
    </section>`;
  }).join('')}
  </div>
  <section class="card">
    <h2 id="goal-form-title">Add a savings goal</h2>
    <form id="goal-form" class="form-grid">
      <input type="hidden" name="id" value="">
      <label>Name <input type="text" name="name" maxlength="120" required placeholder="e.g. New roof"></label>
      <label>Target ($) <input type="number" name="target" min="1" step="1" required></label>
      <label>Already saved ($) <input type="number" name="saved" min="0" step="1" value="0" required></label>
      <label>Monthly contribution ($) <input type="number" name="monthly" min="0" step="1" value="0" required></label>
      <label>Note <input type="text" name="note" maxlength="120" placeholder="What is it for?"></label>
      <span></span><span><button class="btn" type="submit">Save goal</button> <button type="button" class="btn btn-ghost" data-action="goal-cancel-edit">Cancel edit</button></span>
    </form>
  </section>`;
}

// ---------- Debt ----------
export function debt(state) {
  const totalBalance = state.debts.reduce((a, d) => a + d.balance, 0);
  const totalMin = state.debts.reduce((a, d) => a + d.min, 0);
  const extra = state.extraPayment || 0;
  const snow = simulatePayoff(state.debts, extra, 'snowball');
  const aval = simulatePayoff(state.debts, extra, 'avalanche');
  const better = snow.totalInterest <= aval.totalInterest ? 'snowball' : 'avalanche';
  const planCard = (label, sim, isBetter) => `<div class="stat-card ${isBetter ? 'winner' : ''}">
    <span class="stat-label">${label} ${isBetter ? '(cheaper here)' : ''}</span>
    <strong class="stat-value num">${money(sim.totalInterest)}</strong><span class="stat-sub">total interest</span>
    <strong class="stat-value num">${sim.months} months</strong><span class="stat-sub">debt-free in ${monthLabel(sim.payoffMonth)}</span>
    <span class="stat-sub">Payoff order: ${sim.order.map(esc).join(' &rarr; ')}</span>
  </div>`;
  return `<div class="page-head"><div><h1>Debt payoff</h1><p class="lede">${esc(state.householdName)} ${SAMPLE_BADGE}</p></div></div>
  <section class="stat-grid">
    <div class="stat-card"><span class="stat-label">Total debt</span><strong class="stat-value num">${money(totalBalance)}</strong><span class="stat-sub">across ${state.debts.length} debts</span></div>
    <div class="stat-card"><span class="stat-label">Minimum payments</span><strong class="stat-value num">${money(totalMin)}</strong><span class="stat-sub">per month</span></div>
    <div class="stat-card"><span class="stat-label">Extra payment</span><strong class="stat-value num">${money(extra)}</strong><span class="stat-sub">per month, on top of minimums</span></div>
  </section>
  <section class="card">
    <h2>Your debts</h2>
    <table class="table"><thead><tr><th>Debt</th><th class="r">Balance</th><th class="r">APR</th><th class="r">Minimum / month</th><th></th></tr></thead><tbody>
    ${state.debts.map((d) => `<tr><td>${esc(d.name)}</td><td class="r num">${money(d.balance)}</td><td class="r num">${d.apr.toFixed(2)}%</td><td class="r num">${money(d.min)}</td><td class="row-actions"><button type="button" class="btn btn-small" data-action="debt-edit" data-id="${d.id}">Edit</button> <button type="button" class="btn btn-small btn-danger" data-action="debt-delete" data-id="${d.id}">Delete</button></td></tr>`).join('')}
    </tbody></table>
    <form id="debt-form" class="form-grid">
      <input type="hidden" name="id" value="">
      <label>Name <input type="text" name="name" maxlength="120" required placeholder="e.g. Credit card"></label>
      <label>Balance ($) <input type="number" name="balance" min="0.01" step="0.01" required></label>
      <label>APR (%) <input type="number" name="apr" min="0" step="0.01" required></label>
      <label>Minimum payment ($) <input type="number" name="min" min="0" step="0.01" required></label>
      <span></span><span><button class="btn" type="submit">Save debt</button> <button type="button" class="btn btn-ghost" data-action="debt-cancel-edit">Cancel edit</button></span>
    </form>
  </section>
  <section class="card">
    <h2>Snowball vs avalanche</h2>
    <p class="muted">Snowball pays the smallest balance first, for quick wins. Avalanche pays the highest APR first, which usually costs less interest. Both pay every minimum each month, then put the extra payment on the target debt.</p>
    <form id="extra-form" class="inline-form">
      <label>Extra payment per month ($) <input type="number" name="extra" min="0" step="1" value="${extra}" required></label>
      <button class="btn" type="submit">Update plan</button>
    </form>
    <div class="stat-grid two">
      ${planCard('Snowball', snow, better === 'snowball')}
      ${planCard('Avalanche', aval, better === 'avalanche')}
    </div>
    <p class="muted">With ${money(snow.monthly)} a month (${money(totalMin)} minimums plus ${money(extra)} extra), the ${better} method costs ${money(Math.min(snow.totalInterest, aval.totalInterest))} in interest and clears every debt in ${Math.min(snow.months, aval.months)} months.</p>
  </section>`;
}

// ---------- Reports ----------
export function reports(state) {
  const hist = buildHistory(state);
  const maxV = Math.max(...hist.map((h) => Math.max(h.income, h.totalOut)));
  const w = 900;
  const h = 260;
  const bw = w / hist.length;
  const bars = hist.map((m, i) => {
    const x = i * bw + 6;
    const iw = (m.income / maxV) * (h - 40);
    const sw = (m.totalOut / maxV) * (h - 40);
    return `<rect x="${x.toFixed(1)}" y="${(h - 30 - iw).toFixed(1)}" width="${((bw - 14) / 2).toFixed(1)}" height="${iw.toFixed(1)}" fill="#1d4a38"><title>${monthLabel(m.month)} income ${money(m.income)}</title></rect>
    <rect x="${(x + (bw - 14) / 2 + 2).toFixed(1)}" y="${(h - 30 - sw).toFixed(1)}" width="${((bw - 14) / 2).toFixed(1)}" height="${sw.toFixed(1)}" fill="#d97706"><title>${monthLabel(m.month)} spending ${money(m.totalOut)}</title></rect>
    <text x="${(x + bw / 2 - 6).toFixed(1)}" y="${h - 10}" class="chart-label">${monthLabel(m.month).slice(0, 3)}</text>`;
  }).join('');
  const rates = hist.map((m) => ({ month: m.month, rate: m.income > 0 ? (m.income - m.totalOut) / m.income : 0 }));
  const best = [...rates].sort((a, b) => b.rate - a.rate)[0];
  const worst = [...rates].sort((a, b) => a.rate - b.rate)[0];
  const avgRate = rates.reduce((a, r) => a + r.rate, 0) / rates.length;
  const catTotals = {};
  for (const c of CATEGORIES) catTotals[c.id] = 0;
  let grand = 0;
  for (const m of hist) for (const c of CATEGORIES) { catTotals[c.id] += m.byCat[c.id]; grand += m.byCat[c.id]; }
  const catRows = [...CATEGORIES].filter((c) => catTotals[c.id] > 0).sort((a, b) => catTotals[b.id] - catTotals[a.id]).map((c) => `<tr><td>${esc(c.id)}</td><td class="r num">${money(catTotals[c.id])}</td><td class="r num">${pct(grand > 0 ? catTotals[c.id] / grand : 0)}</td><td class="r num">${money(catTotals[c.id] / 12)}</td></tr>`).join('');
  const trend = rates.map((r) => `<tr><td>${monthLabel(r.month)}</td><td class="r num">${pct(r.rate)}</td><td>${progressBar(Math.max(0, Math.min(1, r.rate * 2)), r.rate < 0 ? '#b91c1c' : '#1d4a38')}</td></tr>`).join('');
  return `<div class="page-head"><div><h1>Reports</h1><p class="lede">${esc(state.householdName)} ${SAMPLE_BADGE} &middot; December 2025 to November 2026</p></div></div>
  <section class="stat-grid">
    <div class="stat-card"><span class="stat-label">Best month</span><strong class="stat-value">${monthLabel(best.month)}</strong><span class="stat-sub">Savings rate ${pct(best.rate)}</span></div>
    <div class="stat-card"><span class="stat-label">Toughest month</span><strong class="stat-value">${monthLabel(worst.month)}</strong><span class="stat-sub">Savings rate ${pct(worst.rate)}</span></div>
    <div class="stat-card"><span class="stat-label">Average savings rate</span><strong class="stat-value num">${pct(avgRate)}</strong><span class="stat-sub">Across 12 months</span></div>
  </section>
  <section class="card">
    <h2>Income vs spending, 12 months</h2>
    <p class="muted"><span class="swatch" style="background:#1d4a38"></span> Income &nbsp; <span class="swatch" style="background:#d97706"></span> Money out (spending plus savings transfers)</p>
    <svg viewBox="0 0 ${w} ${h}" class="chart" role="img" aria-label="Bar chart of monthly income versus spending">${bars}</svg>
    <table class="table"><thead><tr><th>Month</th><th class="r">Income</th><th class="r">Money out</th><th class="r">Left over</th><th class="r">Savings rate</th></tr></thead><tbody>
    ${hist.map((m) => `<tr><td>${monthLabel(m.month)}</td><td class="r num">${money(m.income)}</td><td class="r num">${money(m.totalOut)}</td><td class="r num">${money(m.income - m.totalOut)}</td><td class="r num">${pct(m.income > 0 ? (m.income - m.totalOut) / m.income : 0)}</td></tr>`).join('')}
    </tbody></table>
  </section>
  <div class="two-col">
    <section class="card">
      <h2>Category share, 12 months</h2>
      <table class="table"><thead><tr><th>Category</th><th class="r">12-month total</th><th class="r">Share</th><th class="r">Per month</th></tr></thead><tbody>${catRows}</tbody></table>
    </section>
    <section class="card">
      <h2>Savings-rate trend</h2>
      <table class="table"><thead><tr><th>Month</th><th class="r">Savings rate</th><th>Trend</th></tr></thead><tbody>${trend}</tbody></table>
      <p class="muted">Savings rate is income minus money out, divided by income. A steady rate above 20% keeps the emergency fund growing and the goals on schedule.</p>
    </section>
  </div>`;
}

// ---------- Benchmarks ----------
export function benchmarks(state, compareInput) {
  const s = monthSummary(state, CURRENT_MONTH);
  const bls = BENCHMARKS.bls;
  const monthly = (annual) => annual == null ? null : annual / 12;
  const rows = bls.categories.map((c) => `<tr><td>${esc(c.name)}</td><td class="r num">${c.annual == null ? 'n/a' : money(c.annual)}</td><td class="r num">${c.share.toFixed(1)}%</td><td class="r num">${c.annual == null ? 'n/a' : money(monthly(c.annual))}</td><td>${c.note ? esc(c.note) : ''}</td></tr>`).join('');
  const spend = compareInput != null ? compareInput : s.spending;
  const diff = spend - bls.monthlySpending;
  const verdict = diff > 0 ? `about ${money(Math.abs(diff))} a month above the national average` : `about ${money(Math.abs(diff))} a month below the national average`;
  const yourHousing = s.byCat.Housing || 0;
  const yourFood = (s.byCat.Groceries || 0) + (s.byCat['Dining out'] || 0);
  const yourTransport = s.byCat.Transport || 0;
  return `<div class="page-head"><div><h1>Benchmarks</h1><p class="lede">How a typical American household spends, from official sources</p></div></div>
  <section class="card">
    <h2>Average American household spending</h2>
    <p class="muted">Source: ${esc(bls.source)}. Average annual expenditures ${money0(bls.annualSpending)} (${money0(bls.monthlySpending)} a month). Average income before taxes ${money0(bls.incomeBeforeTax)}.</p>
    <table class="table"><thead><tr><th>Category</th><th class="r">Per year</th><th class="r">Share</th><th class="r">Per month</th><th>Note</th></tr></thead><tbody>${rows}</tbody></table>
  </section>
  <div class="two-col">
    <section class="card">
      <h2>Median household income</h2>
      <p>Source: ${esc(BENCHMARKS.census.source)}.</p>
      <p class="big-num num">${money0(BENCHMARKS.census.medianHouseholdIncome)}</p>
      <p>Real median household income in 2024, up ${BENCHMARKS.census.change.toFixed(1)}% from ${money0(BENCHMARKS.census.priorYear)} in 2023.</p>
      <p class="muted">The Rivera household's take-home pay of ${money0(state.takeHome)} a month is ${money0(state.takeHome * 12)} a year after tax, which sits below the national median before-tax income, as expected for take-home pay.</p>
    </section>
    <section class="card">
      <h2>2026 federal standard deduction</h2>
      <p>Source: ${esc(BENCHMARKS.tax2026.source)}.</p>
      <table class="table"><tbody>
        <tr><td>Single</td><td class="r num">${money0(BENCHMARKS.tax2026.standardDeduction.single)}</td></tr>
        <tr><td>Married filing jointly</td><td class="r num">${money0(BENCHMARKS.tax2026.standardDeduction.joint)}</td></tr>
        <tr><td>Head of household</td><td class="r num">${money0(BENCHMARKS.tax2026.standardDeduction.head)}</td></tr>
      </tbody></table>
      <p class="muted">Full 2026 brackets are in the tax estimator on the Tools page.</p>
    </section>
  </div>
  <section class="card">
    <h2>How your household compares</h2>
    <form id="compare-form" class="inline-form">
      <label>Your monthly spending ($) <input type="number" name="spend" min="0" step="1" value="${Math.round(spend)}" required></label>
      <button class="btn" type="submit">Compare</button>
    </form>
    <p>At <strong class="num">${money(spend)}</strong> a month, you spend ${verdict} of ${money(bls.monthlySpending)}.</p>
    <table class="table"><thead><tr><th>Category</th><th class="r">Your household / month</th><th class="r">National average / month</th><th class="r">Difference</th></tr></thead><tbody>
      <tr><td>Housing</td><td class="r num">${money(yourHousing)}</td><td class="r num">${money(monthly(26266))}</td><td class="r num">${money(yourHousing - monthly(26266))}</td></tr>
      <tr><td>Food (groceries plus dining out)</td><td class="r num">${money(yourFood)}</td><td class="r num">${money(monthly(10169))}</td><td class="r num">${money(yourFood - monthly(10169))}</td></tr>
      <tr><td>Transport</td><td class="r num">${money(yourTransport)}</td><td class="r num">${money(monthly(13318))}</td><td class="r num">${money(yourTransport - monthly(13318))}</td></tr>
    </tbody></table>
    <p class="muted">Your household figures come from the November 2026 transactions. The national figures are the BLS Consumer Expenditure Survey 2024 averages, divided by 12.</p>
  </section>`;
}

// ---------- Tools ----------
export function tools(state, toolState) {
  const t = toolState || {};
  const essentials = t.essentials != null ? t.essentials : 4044;
  const monthsCover = t.coverMonths != null ? t.coverMonths : 6;
  const fundTarget = essentials * monthsCover;
  const pay = t.pay != null ? t.pay : 7200;
  const gross = t.gross != null ? t.gross : 86400;
  const status = t.status || 'single';
  const tax = estimateTax(gross, status);
  return `<div class="page-head"><div><h1>Tools</h1><p class="lede">Three calculators that use your numbers and the verified 2026 figures</p></div></div>
  <div class="tool-grid">
    <section class="card">
      <h2>Emergency fund calculator</h2>
      <p class="muted">How much cash covers your essential spending if income stops.</p>
      <form id="fund-form" class="stack-form">
        <label>Essential spending per month ($) <input type="number" name="essentials" min="0" step="1" value="${essentials}" required></label>
        <label>Months of cover <select name="coverMonths">${[3, 6, 9, 12].map((m) => `<option value="${m}" ${m === monthsCover ? 'selected' : ''}>${m} months</option>`).join('')}</select></label>
        <button class="btn" type="submit">Calculate</button>
      </form>
      <p class="big-num num">${money(fundTarget)}</p>
      <p>Target fund for ${monthsCover} months at ${money(essentials)} a month. The Rivera emergency goal is ${money(10000)}, which covers about ${(10000 / essentials).toFixed(1)} months at this level.</p>
    </section>
    <section class="card">
      <h2>Paycheck split calculator</h2>
      <p class="muted">The 50/30/20 rule of thumb, from Elizabeth Warren's "All Your Worth", applied to any pay amount.</p>
      <form id="split-form" class="stack-form">
        <label>Take-home pay ($) <input type="number" name="pay" min="0" step="1" value="${pay}" required></label>
        <button class="btn" type="submit">Split it</button>
      </form>
      <table class="table"><tbody>
        <tr><td>Needs (50%)</td><td class="r num">${money(pay * 0.5)}</td></tr>
        <tr><td>Wants (30%)</td><td class="r num">${money(pay * 0.3)}</td></tr>
        <tr><td>Savings and extra debt payoff (20%)</td><td class="r num">${money(pay * 0.2)}</td></tr>
      </tbody></table>
    </section>
    <section class="card">
      <h2>Federal tax estimator, 2026</h2>
      <p class="muted">Uses the 2026 brackets and standard deduction from IRS Revenue Procedure 2025-32. Estimate only, not tax advice.</p>
      <form id="tax-form" class="stack-form">
        <label>Annual gross income ($) <input type="number" name="gross" min="0" step="1" value="${gross}" required></label>
        <label>Filing status <select name="status"><option value="single" ${status === 'single' ? 'selected' : ''}>Single</option><option value="joint" ${status === 'joint' ? 'selected' : ''}>Married filing jointly</option><option value="head" ${status === 'head' ? 'selected' : ''}>Head of household</option></select></label>
        <button class="btn" type="submit">Estimate tax</button>
      </form>
      <table class="table"><tbody>
        <tr><td>Standard deduction</td><td class="r num">${money(BENCHMARKS.tax2026.standardDeduction[status])}</td></tr>
        <tr><td>Taxable income</td><td class="r num">${money(tax.taxable)}</td></tr>
        <tr><td>Estimated federal tax</td><td class="r num"><strong>${money(tax.tax)}</strong></td></tr>
        <tr><td>Effective rate</td><td class="r num">${pct(tax.effective)}</td></tr>
      </tbody></table>
      <p class="muted">2026 single brackets: 10% to ${money0(12400)}, 12% to ${money0(50400)}, 22% to ${money0(105700)}, 24% to ${money0(201775)}, 32% to ${money0(256225)}, 35% to ${money0(640600)}, 37% above. Joint brackets: 10% to ${money0(24800)}, 12% to ${money0(100800)}, 22% to ${money0(211400)}, 24% to ${money0(403550)}, 32% to ${money0(512450)}, 35% to ${money0(768700)}, 37% above.</p>
    </section>
  </div>`;
}

// ---------- Settings ----------
export function settings(state) {
  const count = state.transactions.length;
  return `<div class="page-head"><div><h1>Data and settings</h1><p class="lede">Your data lives in this browser only, under one local storage key. Nothing leaves the device.</p></div></div>
  <section class="card">
    <h2>Household</h2>
    <form id="household-form" class="inline-form">
      <label>Household name <input type="text" name="householdName" maxlength="80" value="${esc(state.householdName)}" required></label>
      <button class="btn" type="submit">Save name</button>
    </form>
    <p class="muted">${count} transactions stored, ${state.bills.length} bills, ${state.goals.length} goals, ${state.debts.length} debts. Take-home pay ${money0(state.takeHome)} a month.</p>
  </section>
  <section class="card">
    <h2>Export your data</h2>
    <p><button type="button" class="btn" data-action="export-json">Export JSON</button> <button type="button" class="btn" data-action="export-csv">Export transactions as CSV</button></p>
    <p class="muted">JSON holds everything: budgets, transactions, bills, goals and debts. CSV holds the transactions table.</p>
  </section>
  <section class="card">
    <h2>Import or reset</h2>
    <form id="import-form" class="inline-form">
      <label>Import a JSON backup <input type="file" name="file" accept="application/json,.json" required></label>
      <button class="btn" type="submit">Import</button>
    </form>
    <p><button type="button" class="btn" data-action="reset-sample">Reset to sample data</button> <button type="button" class="btn btn-danger" data-action="clear-all">Clear all data</button></p>
    <p class="muted">Reset restores the Rivera sample household. Clear removes every transaction, bill, goal and debt and leaves an empty household.</p>
    <p id="settings-msg" class="muted"></p>
  </section>`;
}

export function missing() {
  return `<h1>Page not found</h1><p>There is no page at this address. <a href="#/">Back to the Dashboard</a>.</p>`;
}
