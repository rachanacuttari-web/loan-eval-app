/**
 * Reads backend/data/sample_applicants.csv and runs each row through
 * the rule engine, printing a summary table. Useful for demoing the
 * engine against a batch of applicants without the UI.
 *
 * Usage: node src/batchEvaluate.js
 */
const fs = require("fs");
const path = require("path");
const { evaluateLoan } = require("./rules/ruleEngine");

const csvPath = path.join(__dirname, "..", "data", "sample_applicants.csv");
const raw = fs.readFileSync(csvPath, "utf-8").trim().split("\n");
const headers = raw[0].split(",");

const rows = raw.slice(1).map((line) => {
  const values = line.split(",");
  const row = {};
  headers.forEach((h, i) => (row[h] = values[i]));
  return row;
});

console.log(
  "Name".padEnd(16),
  "Score".padEnd(7),
  "Decision".padEnd(16),
  "Notes"
);
console.log("-".repeat(70));

for (const row of rows) {
  const application = {
    monthlyIncome: Number(row.monthlyIncome),
    monthlyDebt: Number(row.monthlyDebt),
    creditScore: Number(row.creditScore),
    loanAmount: Number(row.loanAmount),
    employmentStatus: row.employmentStatus,
    hasDefaultOrBankruptcy: row.hasDefaultOrBankruptcy === "true",
  };
  const result = evaluateLoan(application);
  const failedRules = result.rules
    .filter((r) => r.status !== "pass")
    .map((r) => r.label)
    .join(", ");

  console.log(
    row.name.padEnd(16),
    String(result.score).padEnd(7),
    result.decision.padEnd(16),
    failedRules || "—"
  );
}
