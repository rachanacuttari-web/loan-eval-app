import React, { useState } from "react";
import "./App.css";

const initialForm = {
  applicantName: "",
  monthlyIncome: "",
  monthlyDebt: "",
  creditScore: "",
  loanAmount: "",
  employmentStatus: "employed",
  hasDefaultOrBankruptcy: false,
  loanPurpose: "home",
  hasCollateral: false,
};

function StatusMark({ status }) {
  const map = {
    pass: { label: "PASS", color: "var(--sage)" },
    warn: { label: "WARN", color: "var(--gold)" },
    fail: { label: "FAIL", color: "var(--brick)" },
  };
  const m = map[status];
  return (
    <span className="status-mark" style={{ color: m.color, borderColor: m.color }}>
      {m.label}
    </span>
  );
}

function DecisionStamp({ decision }) {
  const map = {
    APPROVED: { label: "APPROVED", color: "var(--sage)" },
    REJECTED: { label: "REJECTED", color: "var(--brick)" },
    MANUAL_REVIEW: { label: "MANUAL REVIEW", color: "var(--gold)" },
  };
  const m = map[decision];
  return (
    <div className="stamp" style={{ borderColor: m.color, color: m.color }}>
      {m.label}
    </div>
  );
}

export default function App() {
  const [form, setForm] = useState(initialForm);
  const [result, setResult] = useState(null);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function loadHistory() {
    try {
      const res = await fetch("/api/applications?limit=20");
      if (res.ok) {
        setHistory(await res.json());
      }
    } catch {
      // history is a nice-to-have; fail silently if the API is unreachable
    }
  }

  function toggleHistory() {
    const next = !showHistory;
    setShowHistory(next);
    if (next) loadHistory();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setErrors([]);
    setResult(null);

    const payload = {
      applicantName: form.applicantName || undefined,
      monthlyIncome: Number(form.monthlyIncome),
      monthlyDebt: Number(form.monthlyDebt),
      creditScore: Number(form.creditScore),
      loanAmount: Number(form.loanAmount),
      employmentStatus: form.employmentStatus,
      hasDefaultOrBankruptcy: form.hasDefaultOrBankruptcy,
      loanPurpose: form.loanPurpose,
      hasCollateral: form.hasCollateral,
    };

    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.errors || ["Something went wrong."]);
      } else {
        setResult(data);
        loadHistory();
      }
    } catch (err) {
      setErrors(["Could not reach the evaluation service. Is the backend running?"]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <header className="masthead">
        <div className="eyebrow">Ledger &amp; Terms — Underwriting Desk</div>
        <h1>Loan Application Ledger</h1>
        <p className="subhead">
          Enter applicant figures below. Every determination is made against
          five fixed criteria — no black box, no model, just the rules.
        </p>
      </header>

      <main className="desk">
        <form className="ledger-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="applicantName">Applicant name (optional)</label>
            <input
              id="applicantName"
              type="text"
              value={form.applicantName}
              onChange={(e) => update("applicantName", e.target.value)}
              placeholder="e.g. Asha Rao"
            />
          </div>

          <div className="field">
            <label htmlFor="monthlyIncome">Monthly income</label>
            <input
              id="monthlyIncome"
              type="number"
              min="0"
              required
              value={form.monthlyIncome}
              onChange={(e) => update("monthlyIncome", e.target.value)}
              placeholder="e.g. 80000"
            />
          </div>

          <div className="field">
            <label htmlFor="monthlyDebt">Existing monthly debt payments</label>
            <input
              id="monthlyDebt"
              type="number"
              min="0"
              required
              value={form.monthlyDebt}
              onChange={(e) => update("monthlyDebt", e.target.value)}
              placeholder="e.g. 15000"
            />
          </div>

          <div className="field">
            <label htmlFor="creditScore">Credit score (300–900)</label>
            <input
              id="creditScore"
              type="number"
              min="300"
              max="900"
              required
              value={form.creditScore}
              onChange={(e) => update("creditScore", e.target.value)}
              placeholder="e.g. 710"
            />
          </div>

          <div className="field">
            <label htmlFor="loanAmount">Requested loan amount</label>
            <input
              id="loanAmount"
              type="number"
              min="0"
              required
              value={form.loanAmount}
              onChange={(e) => update("loanAmount", e.target.value)}
              placeholder="e.g. 400000"
            />
          </div>

          <div className="field">
            <label htmlFor="employmentStatus">Employment status</label>
            <select
              id="employmentStatus"
              value={form.employmentStatus}
              onChange={(e) => update("employmentStatus", e.target.value)}
            >
              <option value="employed">Employed</option>
              <option value="self_employed">Self-employed</option>
              <option value="unemployed">Unemployed</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="loanPurpose">Loan purpose</label>
            <select
              id="loanPurpose"
              value={form.loanPurpose}
              onChange={(e) => update("loanPurpose", e.target.value)}
            >
              <option value="home">Home</option>
              <option value="education">Education</option>
              <option value="vehicle">Vehicle</option>
              <option value="personal">Personal</option>
              <option value="debt_consolidation">Debt consolidation</option>
              <option value="business">Business</option>
              <option value="investment">Investment</option>
            </select>
          </div>

          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={form.hasCollateral}
              onChange={(e) => update("hasCollateral", e.target.checked)}
            />
            Loan is secured by collateral
          </label>

          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={form.hasDefaultOrBankruptcy}
              onChange={(e) => update("hasDefaultOrBankruptcy", e.target.checked)}
            />
            Has a prior default or bankruptcy
          </label>

          {errors.length > 0 && (
            <div className="error-box">
              {errors.map((err, i) => (
                <div key={i}>{err}</div>
              ))}
            </div>
          )}

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? "Evaluating…" : "Evaluate application"}
          </button>
        </form>

        <section className="result-panel">
          {!result && (
            <div className="empty-state">
              <div className="empty-glyph">§</div>
              <p>Submit an application to see the ledger entry.</p>
            </div>
          )}

          {result && (
            <div className="result-content">
              <DecisionStamp decision={result.decision} />
              <div className="score-row">
                <span className="score-label">Composite score</span>
                <span className="score-value">{result.score}/100</span>
              </div>
              <p className="summary">{result.summary}</p>

              <div className="ledger-lines">
                {result.rules.map((rule) => (
                  <div className="ledger-line" key={rule.id}>
                    <div className="ledger-line-top">
                      <span className="rule-label">{rule.label}</span>
                      <StatusMark status={rule.status} />
                    </div>
                    <div className="rule-message">{rule.message}</div>
                    <div className="rule-points">
                      {rule.points} / {rule.weight} pts
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <section className="history-section">
        <button className="history-toggle" onClick={toggleHistory}>
          {showHistory ? "Hide application history" : "Show application history"}
        </button>

        {showHistory && (
          <div className="history-table-wrap">
            {history.length === 0 ? (
              <p className="empty-history">No applications recorded yet.</p>
            ) : (
              <table className="history-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Submitted</th>
                    <th>Score</th>
                    <th>Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td>{h.id}</td>
                      <td>{h.applicantName || "—"}</td>
                      <td>{h.createdAt}</td>
                      <td>{h.score}</td>
                      <td>
                        <span className={`history-decision decision-${h.decision.toLowerCase()}`}>
                          {h.decision.replace("_", " ")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
