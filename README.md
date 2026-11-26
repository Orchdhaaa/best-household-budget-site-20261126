# Hearth & Ledger

[![make.fun bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![make.fun rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Orchdhaaa/best-household-budget-site-20261126/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![make.fun reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Orchdhaaa/best-household-budget-site-20261126/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

A household budget site that runs offline in a browser, on desktop and on a phone, from static files. No network requests, no build step, no account. Your data stays in the browser, under one local storage key.

Entry for the make.fun bounty [Make the best household budget site](https://make.fun/bounty/best-household-budget-site-20261126-1457) ($50 pot, top 10 share).

## What it does

- **Dashboard** - Month picker, income vs spending vs saved, budget health bar, spending by category (bars plus donut), upcoming bills for the next 7 days, recent transactions, savings goal progress, and one insight line.
- **Budget planner** - Monthly take-home pay, 50/30/20 targets vs actual by group, per-category budgets with planned, spent, remaining and over/under badges, and an "Apply 50/30/20" button.
- **Transactions** - Full table with add, edit and delete, filter by category, month and search text, running total.
- **Bills and subscriptions** - Name, amount, due day, category, autopay flag, paid toggle for the current month, monthly unpaid total, add/edit/delete.
- **Savings goals** - Cards with target, saved, progress bar, monthly contribution, computed projected finish date, add funds, add/edit/delete.
- **Debt payoff** - Debts table (balance, APR, minimum payment) plus a snowball vs avalanche comparison (total interest and payoff date each) for any extra monthly payment.
- **Reports** - 12-month income vs spending bar chart, category share table, monthly savings-rate trend, best and toughest month callouts.
- **Benchmarks** - Verified US figures with sources as text: BLS Consumer Expenditure Survey 2024, U.S. Census Bureau 2024 American Community Survey median household income, and the IRS 2026 standard deduction and brackets, plus a "How your household compares" widget.
- **Tools** - Emergency fund calculator, paycheck split calculator (50/30/20), and a 2026 federal tax estimator (estimate only, not tax advice).
- **Data and settings** - Household name, export JSON, export transactions as CSV, import a JSON backup, reset to sample data, clear all data.

Every total on every page is computed from the same transactions, bills, goals and debts, so the Dashboard, Budget, Transactions and Reports pages always agree. The sample household is the Rivera household (2 adults + 1 child), clearly labelled "Sample household" on every page. The 12 months of history are generated from the November 2026 transactions with a deterministic seeded function, so runs are reproducible.

## Run it

Serve `app/` with any static server, or use the included one:

```sh
node serve.ts
```

Then open http://localhost:8080 in a browser. The site also opens directly from its files: open `app/index.html` in a browser.

## Build the entry

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `app/` and `screenshots/` into `out/` and writes `out/dossier.json` with the vendored make.fun library (`vendor/makefun-frontend.ts`, unchanged from the kit).

## Verify it

```sh
node ../self-check.mjs   # sums: every total computed from the same data
```

The self-check asserts the November 2026 totals (income $7,200.00, money out $5,152.13, spending $4,402.13, saved $750.00), the per-category sums, the bills total ($2,700.48, $45.00 unpaid), the goal finish dates, the debt payoff simulations, the 2026 tax estimate, and that the 12-month history is deterministic and internally consistent.

## Screenshots

- `1-dashboard.jpg` - Dashboard, desktop 1280x800
- `2-budget.jpg` - Budget planner, desktop 1280x800
- `3-reports.jpg` - Reports, desktop 1280x800
- `4-dashboard-phone.jpg` - Dashboard, phone 390x844

## Sources

- Bureau of Labor Statistics, Consumer Expenditure Survey 2024, released 19 Dec 2025: average annual expenditures $78,535 ($6,545/month); average income before taxes $104,207; Housing $26,266 (33.4%), Transportation $13,318 (17.0%), Food $10,169 (12.9%).
- U.S. Census Bureau, 2024 American Community Survey 1-year estimates: real median household income $81,604 (up 2.0% from $80,002 in 2023).
- IRS Revenue Procedure 2025-32, tax year 2026: standard deduction single $16,100, married filing jointly $32,200, head of household $24,150.
- The 50/30/20 rule is a rule of thumb from Elizabeth Warren's "All Your Worth".

## License

MIT. See [LICENSE](LICENSE).
