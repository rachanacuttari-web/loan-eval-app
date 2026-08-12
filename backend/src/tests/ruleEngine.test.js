const assert = require("assert");
const { evaluateLoan } = require("../rules/ruleEngine");

function run(name, fn) {
  try {
    fn();
    console.log(`PASS  ${name}`);
  } catch (e) {
    console.error(`FAIL  ${name}`);
    console.error(e.message);
    process.exitCode = 1;
  }
}

run("strong applicant is approved", () => {
  const result = evaluateLoan({
    monthlyIncome: 150000,
    monthlyDebt: 20000,
    creditScore: 780,
    loanAmount: 500000,
    employmentStatus: "employed",
    hasDefaultOrBankruptcy: false,
    loanPurpose: "home",
    hasCollateral: true,
  });
  assert.strictEqual(result.decision, "APPROVED");
});

run("low credit score is rejected", () => {
  const result = evaluateLoan({
    monthlyIncome: 100000,
    monthlyDebt: 20000,
    creditScore: 520,
    loanAmount: 300000,
    employmentStatus: "employed",
    hasDefaultOrBankruptcy: false,
  });
  assert.strictEqual(result.decision, "REJECTED");
});

run("high DTI is rejected", () => {
  const result = evaluateLoan({
    monthlyIncome: 50000,
    monthlyDebt: 30000,
    creditScore: 720,
    loanAmount: 200000,
    employmentStatus: "employed",
    hasDefaultOrBankruptcy: false,
  });
  assert.strictEqual(result.decision, "REJECTED");
});

run("prior bankruptcy is rejected regardless of other factors", () => {
  const result = evaluateLoan({
    monthlyIncome: 200000,
    monthlyDebt: 10000,
    creditScore: 800,
    loanAmount: 100000,
    employmentStatus: "employed",
    hasDefaultOrBankruptcy: true,
  });
  assert.strictEqual(result.decision, "REJECTED");
});

run("borderline applicant goes to manual review", () => {
  const result = evaluateLoan({
    monthlyIncome: 60000,
    monthlyDebt: 22000,
    creditScore: 640,
    loanAmount: 250000,
    employmentStatus: "self_employed",
    hasDefaultOrBankruptcy: false,
  });
  assert.strictEqual(result.decision, "MANUAL_REVIEW");
});

run("unsecured high-risk-purpose loan is downgraded to manual review", () => {
  const result = evaluateLoan({
    monthlyIncome: 150000,
    monthlyDebt: 20000,
    creditScore: 780,
    loanAmount: 500000,
    employmentStatus: "employed",
    hasDefaultOrBankruptcy: false,
    loanPurpose: "business",
    hasCollateral: false,
  });
  assert.strictEqual(result.decision, "MANUAL_REVIEW");
});

run("secured home loan with strong financials is approved", () => {
  const result = evaluateLoan({
    monthlyIncome: 120000,
    monthlyDebt: 15000,
    creditScore: 750,
    loanAmount: 400000,
    employmentStatus: "employed",
    hasDefaultOrBankruptcy: false,
    loanPurpose: "home",
    hasCollateral: true,
  });
  assert.strictEqual(result.decision, "APPROVED");
});

console.log("All tests completed.");
