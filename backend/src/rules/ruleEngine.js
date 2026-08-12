/**
 * Loan Evaluation Rule Engine
 * -----------------------------------
 * Pure, deterministic, rule-based scoring — no ML involved.
 * Each rule returns { id, label, status: 'pass'|'warn'|'fail', weight, message }.
 * Rules marked `critical: true` cause an automatic REJECTED decision if they fail.
 */

const RULES_CONFIG = {
  minCreditScore: 600,          // below this -> critical fail
  goodCreditScore: 700,         // above this -> full points
  maxDTI: 0.43,                 // debt-to-income hard ceiling (critical)
  warnDTI: 0.36,                // above this but below max -> warning
  maxLoanToIncome: 5,           // loan amount vs annual income ceiling
  warnLoanToIncome: 3.5,
  minMonthlyIncome: 15000,      // critical floor (currency-agnostic units)
  loanPurposeRisk: {             // non-critical risk tiers by stated purpose
    home: "low",
    education: "low",
    vehicle: "medium",
    personal: "medium",
    debt_consolidation: "medium",
    business: "high",
    investment: "high",
  },
};

function evaluateCreditScore(creditScore) {
  if (creditScore < RULES_CONFIG.minCreditScore) {
    return {
      id: "credit_score",
      label: "Credit Score",
      status: "fail",
      critical: true,
      weight: 30,
      points: 0,
      message: `Credit score ${creditScore} is below the minimum required (${RULES_CONFIG.minCreditScore}).`,
    };
  }
  if (creditScore >= RULES_CONFIG.goodCreditScore) {
    return {
      id: "credit_score",
      label: "Credit Score",
      status: "pass",
      critical: true,
      weight: 30,
      points: 30,
      message: `Credit score ${creditScore} is strong.`,
    };
  }
  // linear partial credit between min and good
  const span = RULES_CONFIG.goodCreditScore - RULES_CONFIG.minCreditScore;
  const frac = (creditScore - RULES_CONFIG.minCreditScore) / span;
  return {
    id: "credit_score",
    label: "Credit Score",
    status: "warn",
    critical: true,
    weight: 30,
    points: Math.round(frac * 30),
    message: `Credit score ${creditScore} is acceptable but not strong.`,
  };
}

function evaluateDTI(monthlyIncome, monthlyDebt) {
  const dti = monthlyIncome > 0 ? monthlyDebt / monthlyIncome : 1;
  const pct = Math.round(dti * 100);
  if (dti > RULES_CONFIG.maxDTI) {
    return {
      id: "dti",
      label: "Debt-to-Income Ratio",
      status: "fail",
      critical: true,
      weight: 30,
      points: 0,
      message: `DTI of ${pct}% exceeds the maximum allowed (${Math.round(RULES_CONFIG.maxDTI * 100)}%).`,
      value: dti,
    };
  }
  if (dti > RULES_CONFIG.warnDTI) {
    return {
      id: "dti",
      label: "Debt-to-Income Ratio",
      status: "warn",
      critical: false,
      weight: 30,
      points: 18,
      message: `DTI of ${pct}% is above the comfortable threshold (${Math.round(RULES_CONFIG.warnDTI * 100)}%).`,
      value: dti,
    };
  }
  return {
    id: "dti",
    label: "Debt-to-Income Ratio",
    status: "pass",
    critical: false,
    weight: 30,
    points: 30,
    message: `DTI of ${pct}% is healthy.`,
    value: dti,
  };
}

function evaluateLoanToIncome(loanAmount, monthlyIncome) {
  const annualIncome = monthlyIncome * 12;
  const ratio = annualIncome > 0 ? loanAmount / annualIncome : Infinity;
  if (ratio > RULES_CONFIG.maxLoanToIncome) {
    return {
      id: "loan_to_income",
      label: "Loan-to-Income Ratio",
      status: "fail",
      critical: true,
      weight: 20,
      points: 0,
      message: `Requested loan is ${ratio.toFixed(1)}x annual income, above the ${RULES_CONFIG.maxLoanToIncome}x limit.`,
      value: ratio,
    };
  }
  if (ratio > RULES_CONFIG.warnLoanToIncome) {
    return {
      id: "loan_to_income",
      label: "Loan-to-Income Ratio",
      status: "warn",
      critical: false,
      weight: 20,
      points: 12,
      message: `Requested loan is ${ratio.toFixed(1)}x annual income — on the high side.`,
      value: ratio,
    };
  }
  return {
    id: "loan_to_income",
    label: "Loan-to-Income Ratio",
    status: "pass",
    critical: false,
    weight: 20,
    points: 20,
    message: `Requested loan is ${ratio.toFixed(1)}x annual income — reasonable.`,
    value: ratio,
  };
}

function evaluateEmployment(employmentStatus, monthlyIncome) {
  if (employmentStatus === "unemployed") {
    return {
      id: "employment",
      label: "Employment Status",
      status: "fail",
      critical: true,
      weight: 10,
      points: 0,
      message: "Applicant reports no current employment income.",
    };
  }
  if (monthlyIncome < RULES_CONFIG.minMonthlyIncome) {
    return {
      id: "employment",
      label: "Employment Status",
      status: "fail",
      critical: true,
      weight: 10,
      points: 0,
      message: `Monthly income is below the minimum required (${RULES_CONFIG.minMonthlyIncome}).`,
    };
  }
  if (employmentStatus === "self_employed") {
    return {
      id: "employment",
      label: "Employment Status",
      status: "warn",
      critical: false,
      weight: 10,
      points: 7,
      message: "Self-employed income verified but carries more variability.",
    };
  }
  return {
    id: "employment",
    label: "Employment Status",
    status: "pass",
    critical: false,
    weight: 10,
    points: 10,
    message: "Stable employment income.",
  };
}

function evaluateHistory(hasDefaultOrBankruptcy) {
  if (hasDefaultOrBankruptcy) {
    return {
      id: "credit_history",
      label: "Credit History",
      status: "fail",
      critical: true,
      weight: 10,
      points: 0,
      message: "Applicant has a prior default or bankruptcy on record.",
    };
  }
  return {
    id: "credit_history",
    label: "Credit History",
    status: "pass",
    critical: false,
    weight: 10,
    points: 10,
    message: "No prior defaults or bankruptcies on record.",
  };
}

function evaluateLoanPurpose(loanPurpose = "personal") {
  const risk = RULES_CONFIG.loanPurposeRisk[loanPurpose] || "medium";
  if (risk === "low") {
    return {
      id: "loan_purpose",
      label: "Loan Purpose",
      status: "pass",
      critical: false,
      weight: 10,
      points: 10,
      message: `Stated purpose (${loanPurpose.replace("_", " ")}) is a lower-risk, asset-backed or productive use of funds.`,
    };
  }
  if (risk === "high") {
    return {
      id: "loan_purpose",
      label: "Loan Purpose",
      status: "warn",
      critical: false,
      weight: 10,
      points: 4,
      message: `Stated purpose (${loanPurpose.replace("_", " ")}) carries higher variability in outcome.`,
    };
  }
  return {
    id: "loan_purpose",
    label: "Loan Purpose",
    status: "pass",
    critical: false,
    weight: 10,
    points: 8,
    message: `Stated purpose (${loanPurpose.replace("_", " ")}) is a moderate-risk use of funds.`,
  };
}

function evaluateCollateral(hasCollateral, loanAmount, monthlyIncome) {
  const annualIncome = monthlyIncome * 12;
  const ratio = annualIncome > 0 ? loanAmount / annualIncome : Infinity;

  if (hasCollateral) {
    return {
      id: "collateral",
      label: "Collateral",
      status: "pass",
      critical: false,
      weight: 10,
      points: 10,
      message: "Loan is secured against collateral, reducing lender exposure.",
    };
  }
  if (ratio > RULES_CONFIG.warnLoanToIncome) {
    return {
      id: "collateral",
      label: "Collateral",
      status: "warn",
      critical: false,
      weight: 10,
      points: 3,
      message: "Loan is unsecured and large relative to income — higher exposure.",
    };
  }
  return {
    id: "collateral",
    label: "Collateral",
    status: "warn",
    critical: false,
    weight: 10,
    points: 7,
    message: "Loan is unsecured, though the amount is modest relative to income.",
  };
}

/**
 * @param {Object} application
 * @param {number} application.monthlyIncome
 * @param {number} application.monthlyDebt
 * @param {number} application.creditScore
 * @param {number} application.loanAmount
 * @param {string} application.employmentStatus  'employed' | 'self_employed' | 'unemployed'
 * @param {boolean} application.hasDefaultOrBankruptcy
 * @param {string} application.loanPurpose  'home' | 'education' | 'vehicle' | 'personal' | 'debt_consolidation' | 'business' | 'investment'
 * @param {boolean} application.hasCollateral
 */
function evaluateLoan(application) {
  const {
    monthlyIncome,
    monthlyDebt,
    creditScore,
    loanAmount,
    employmentStatus,
    hasDefaultOrBankruptcy,
    loanPurpose,
    hasCollateral,
  } = application;

  const rules = [
    evaluateCreditScore(creditScore),
    evaluateDTI(monthlyIncome, monthlyDebt),
    evaluateLoanToIncome(loanAmount, monthlyIncome),
    evaluateEmployment(employmentStatus, monthlyIncome),
    evaluateHistory(hasDefaultOrBankruptcy),
    evaluateLoanPurpose(loanPurpose),
    evaluateCollateral(hasCollateral, loanAmount, monthlyIncome),
  ];

  const totalPoints = rules.reduce((sum, r) => sum + r.points, 0);
  const maxPoints = rules.reduce((sum, r) => sum + r.weight, 0);
  const score = Math.round((totalPoints / maxPoints) * 100);

  const criticalFail = rules.some((r) => r.critical && r.status === "fail");
  const anyWarn = rules.some((r) => r.status === "warn");

  let decision;
  if (criticalFail) {
    decision = "REJECTED";
  } else if (anyWarn || score < 80) {
    decision = "MANUAL_REVIEW";
  } else {
    decision = "APPROVED";
  }

  return {
    decision,
    score,
    rules,
    summary:
      decision === "REJECTED"
        ? "One or more critical criteria were not met."
        : decision === "MANUAL_REVIEW"
        ? "Application passes minimum criteria but has flags worth a human look."
        : "Application meets all lending criteria.",
  };
}

module.exports = { evaluateLoan, RULES_CONFIG };
