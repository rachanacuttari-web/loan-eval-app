/**
 * SQLite persistence for submitted loan applications.
 * Uses better-sqlite3 (synchronous, no callback/promise overhead — fine
 * for a single-writer app like this one).
 */
const path = require("path");
const Database = require("better-sqlite3");

const DB_PATH = process.env.DB_PATH || path.join(__dirname, "..", "data", "applications.db");
const db = new Database(DB_PATH);

db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    applicant_name TEXT,
    monthly_income REAL NOT NULL,
    monthly_debt REAL NOT NULL,
    credit_score INTEGER NOT NULL,
    loan_amount REAL NOT NULL,
    employment_status TEXT NOT NULL,
    has_default_or_bankruptcy INTEGER NOT NULL,
    loan_purpose TEXT,
    has_collateral INTEGER,
    decision TEXT NOT NULL,
    score INTEGER NOT NULL,
    rules_json TEXT NOT NULL
  )
`);

const insertStmt = db.prepare(`
  INSERT INTO applications (
    applicant_name, monthly_income, monthly_debt, credit_score, loan_amount,
    employment_status, has_default_or_bankruptcy, loan_purpose, has_collateral,
    decision, score, rules_json
  ) VALUES (
    @applicantName, @monthlyIncome, @monthlyDebt, @creditScore, @loanAmount,
    @employmentStatus, @hasDefaultOrBankruptcy, @loanPurpose, @hasCollateral,
    @decision, @score, @rulesJson
  )
`);

function saveApplication(application, result) {
  const info = insertStmt.run({
    applicantName: application.applicantName || null,
    monthlyIncome: application.monthlyIncome,
    monthlyDebt: application.monthlyDebt,
    creditScore: application.creditScore,
    loanAmount: application.loanAmount,
    employmentStatus: application.employmentStatus,
    hasDefaultOrBankruptcy: application.hasDefaultOrBankruptcy ? 1 : 0,
    loanPurpose: application.loanPurpose || null,
    hasCollateral: application.hasCollateral ? 1 : 0,
    decision: result.decision,
    score: result.score,
    rulesJson: JSON.stringify(result.rules),
  });
  return info.lastInsertRowid;
}

function listApplications({ limit = 50, offset = 0 } = {}) {
  const rows = db
    .prepare(
      `SELECT * FROM applications ORDER BY id DESC LIMIT @limit OFFSET @offset`
    )
    .all({ limit, offset });

  return rows.map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    applicantName: row.applicant_name,
    monthlyIncome: row.monthly_income,
    monthlyDebt: row.monthly_debt,
    creditScore: row.credit_score,
    loanAmount: row.loan_amount,
    employmentStatus: row.employment_status,
    hasDefaultOrBankruptcy: !!row.has_default_or_bankruptcy,
    loanPurpose: row.loan_purpose,
    hasCollateral: !!row.has_collateral,
    decision: row.decision,
    score: row.score,
    rules: JSON.parse(row.rules_json),
  }));
}

function getApplication(id) {
  const row = db.prepare(`SELECT * FROM applications WHERE id = ?`).get(id);
  if (!row) return null;
  return {
    id: row.id,
    createdAt: row.created_at,
    applicantName: row.applicant_name,
    monthlyIncome: row.monthly_income,
    monthlyDebt: row.monthly_debt,
    creditScore: row.credit_score,
    loanAmount: row.loan_amount,
    employmentStatus: row.employment_status,
    hasDefaultOrBankruptcy: !!row.has_default_or_bankruptcy,
    loanPurpose: row.loan_purpose,
    hasCollateral: !!row.has_collateral,
    decision: row.decision,
    score: row.score,
    rules: JSON.parse(row.rules_json),
  };
}

module.exports = { saveApplication, listApplications, getApplication };
