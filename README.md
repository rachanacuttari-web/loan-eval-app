# Loan Evaluation App

A rule-based loan evaluation web application. No ML — every decision is
traceable to explicit, editable rules.

## How it works

The engine checks seven criteria for every application:

| Rule | Weight | Critical? |
|---|---|---|
| Credit score (min 600, full points at 700+) | 30 | Yes |
| Debt-to-income ratio (warn at 36%, hard cap at 43%) | 30 | Yes |
| Loan-to-income ratio (warn at 3.5x, cap at 5x annual income) | 20 | No |
| Employment status (employed / self-employed / unemployed) | 10 | Yes |
| Prior default or bankruptcy | 10 | Yes |
| Loan purpose (home/education low-risk, business/investment higher-risk) | 10 | No |
| Collateral (secured vs unsecured) | 10 | No |

- If any **critical** rule fails → `REJECTED`
- If no critical rule fails but there's a warning or the composite score is below 80 → `MANUAL_REVIEW`
- Otherwise → `APPROVED`

All thresholds live in one place: `backend/src/rules/ruleEngine.js` →
`RULES_CONFIG`. Change the numbers there to tune the policy — no other
code needs to change.

## Project structure

```
loan-eval-app/
├── render.yaml                    # Render blueprint (one-click deploy)
├── DEPLOY.md                      # deployment walkthrough
├── backend/
│   ├── src/
│   │   ├── rules/ruleEngine.js   # the actual decision logic
│   │   ├── server.js             # Express API + serves built frontend
│   │   ├── db.js                 # SQLite persistence for applications
│   │   ├── mlScoring.js          # placeholder for a future ML scorer
│   │   ├── tests/                # rule engine test cases
│   │   └── batchEvaluate.js      # run the engine over a CSV of applicants
│   └── data/
│       ├── sample_applicants.csv
│       └── applications.db        # created automatically on first run
└── frontend/
    └── src/App.jsx                # form + results + history UI (React + Vite)
```

## Application history

Every submission through `/api/evaluate` is saved to SQLite
(`backend/data/applications.db`). Click **"Show application history"** on
the page to see past submissions, or query it directly:

```bash
curl http://localhost:4000/api/applications
curl http://localhost:4000/api/applications/1
```

## ML scoring (placeholder)

`POST /api/evaluate/ml` exists as a stand-in for a future trained model —
see `backend/src/mlScoring.js` for what it currently returns and the steps
to replace it with a real model once you have labeled historical outcomes
(did the loan actually get repaid or default?).

## Deploying

See [`DEPLOY.md`](./DEPLOY.md) for a step-by-step Render deployment guide.
The short version: this app ships as one Node web service — the backend
serves the built frontend directly — so there's a single service to deploy
and a single URL for both the UI and the API.

## Running it locally

**1. Backend**
```bash
cd backend
npm install
npm start        # runs on http://localhost:4000
```

Run the tests:
```bash
npm test
```

Try the batch demo against the sample dataset:
```bash
node src/batchEvaluate.js
```

**2. Frontend** (in a second terminal)
```bash
cd frontend
npm install
npm run dev       # runs on http://localhost:5173
```

Open http://localhost:5173 — the dev server proxies `/api` calls to the
backend automatically (see `vite.config.js`).

## API

`POST /api/evaluate`

```json
{
  "monthlyIncome": 80000,
  "monthlyDebt": 15000,
  "creditScore": 710,
  "loanAmount": 400000,
  "employmentStatus": "employed",
  "hasDefaultOrBankruptcy": false
}
```

Returns a decision, composite score (0–100), and a per-rule breakdown
with pass/warn/fail status and a human-readable message.

## Extending this

- **Add a rule**: write a new `evaluateX()` function in `ruleEngine.js`
  following the existing pattern (returns `{id, label, status, critical,
  weight, points, message}`), then add it to the `rules` array in
  `evaluateLoan()`.
- **Persist applications**: add a database (SQLite/Postgres) call in
  `server.js` after evaluation, before responding.
- **Move to ML later**: keep this rules engine as your explainable
  baseline / fallback, and add a `/api/evaluate/ml` endpoint alongside it
  once you have labeled historical data to train on.
