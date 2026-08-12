const path = require("path");
const express = require("express");
const cors = require("cors");
const { evaluateLoan } = require("./rules/ruleEngine");
const { saveApplication, listApplications, getApplication } = require("./db");
const { scoreWithML } = require("./mlScoring");

const app = express();

const allowedOrigin = process.env.FRONTEND_ORIGIN || "*";
app.use(cors({ origin: allowedOrigin }));
app.use(express.json());

function validateApplication(body) {
  const errors = [];
  const requiredNumeric = [
    "monthlyIncome",
    "monthlyDebt",
    "creditScore",
    "loanAmount",
  ];

  for (const field of requiredNumeric) {
    if (body[field] === undefined || body[field] === null || body[field] === "") {
      errors.push(`${field} is required.`);
    } else if (typeof body[field] !== "number" || Number.isNaN(body[field])) {
      errors.push(`${field} must be a number.`);
    } else if (body[field] < 0) {
      errors.push(`${field} cannot be negative.`);
    }
  }

  if (body.creditScore !== undefined && (body.creditScore < 300 || body.creditScore > 900)) {
    errors.push("creditScore must be between 300 and 900.");
  }

  const validStatuses = ["employed", "self_employed", "unemployed"];
  if (!validStatuses.includes(body.employmentStatus)) {
    errors.push(`employmentStatus must be one of: ${validStatuses.join(", ")}.`);
  }

  if (typeof body.hasDefaultOrBankruptcy !== "boolean") {
    errors.push("hasDefaultOrBankruptcy must be true or false.");
  }

  const validPurposes = [
    "home",
    "education",
    "vehicle",
    "personal",
    "debt_consolidation",
    "business",
    "investment",
  ];
  if (body.loanPurpose !== undefined && !validPurposes.includes(body.loanPurpose)) {
    errors.push(`loanPurpose must be one of: ${validPurposes.join(", ")}.`);
  }

  if (body.hasCollateral !== undefined && typeof body.hasCollateral !== "boolean") {
    errors.push("hasCollateral must be true or false.");
  }

  return errors;
}

app.post("/api/evaluate", (req, res) => {
  const errors = validateApplication(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }
  const result = evaluateLoan(req.body);
  const id = saveApplication(req.body, result);
  res.json({ ...result, id });
});

// Placeholder for a future ML-based scorer. See mlScoring.js for how to
// wire in a real trained model once you have labeled historical outcomes.
app.post("/api/evaluate/ml", (req, res) => {
  const errors = validateApplication(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }
  res.json(scoreWithML(req.body));
});

app.get("/api/applications", (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const offset = Number(req.query.offset) || 0;
  res.json(listApplications({ limit, offset }));
});

app.get("/api/applications/:id", (req, res) => {
  const application = getApplication(Number(req.params.id));
  if (!application) {
    return res.status(404).json({ errors: ["Application not found."] });
  }
  res.json(application);
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// In production, the frontend is built to frontend/dist and served
// directly by this same Express server — one deployable service, no
// separate static host or CORS config needed. In local dev, the Vite
// dev server (with its own proxy) serves the frontend instead, so this
// block is a no-op unless frontend/dist actually exists.
const frontendDistPath = path.join(__dirname, "..", "..", "frontend", "dist");
app.use(express.static(frontendDistPath));
app.get(/^(?!\/api).*/, (req, res, next) => {
  res.sendFile(path.join(frontendDistPath, "index.html"), (err) => {
    if (err) next();
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Loan evaluation API listening on port ${PORT}`);
});

module.exports = app;
