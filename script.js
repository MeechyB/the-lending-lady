const appraisal = document.querySelector("#appraisal");
const loanAmountInput = document.querySelector("#loan-amount");
const ltv = document.querySelector("#ltv");
const fico = document.querySelector("#fico");
const nationalRate = document.querySelector("#national-rate");
const loanType = document.querySelector("#loan-type");
const term = document.querySelector("#term");
const propertyType = document.querySelector("#property-type");
const income = document.querySelector("#income");
const ltvOutput = document.querySelector("#ltv-output");
const ficoOutput = document.querySelector("#fico-output");
const nationalRateOutput = document.querySelector("#national-rate-output");
const scenarioRate = document.querySelector("#scenario-rate");
const scenarioLoan = document.querySelector("#scenario-loan");
const scenarioPayment = document.querySelector("#scenario-payment");
const adjustmentOutput = document.querySelector("#adjustment-output");
const equityOutput = document.querySelector("#equity-output");
const dscrOutput = document.querySelector("#dscr-output");
const fitOutput = document.querySelector("#fit-output");
const scenarioNote = document.querySelector("#scenario-note");
const contactForm = document.querySelector(".contact-form");

const loanTypePricing = {
  conventional: { adjustment: 0.45, maxLtv: 80, note: "Conventional scenarios reward stronger FICO, lower leverage, and clean property condition." },
  dscr: { adjustment: 1.25, maxLtv: 75, note: "DSCR scenarios are driven by rental income, coverage ratio, reserves, and investor experience." },
  "interest-only": { adjustment: 1.65, maxLtv: 70, note: "Interest-only structures reduce monthly debt service but usually carry tighter leverage and exit expectations." },
  "fix-flip": { adjustment: 3.25, maxLtv: 70, note: "Fix and flip scenarios are short-term, higher-cost structures tied to rehab budget, ARV, and exit timing." },
  "ground-up": { adjustment: 3.75, maxLtv: 65, note: "Ground-up construction pricing reflects draw risk, permits, budget controls, and builder experience." },
  heloc: { adjustment: 1.95, maxLtv: 80, note: "HELOC scenarios depend on available equity, lien position, utilization, and borrower liquidity." }
};

const termSettings = {
  "30-fixed": { years: 30, interestOnly: false, adjustment: 0 },
  "25-amortized": { years: 25, interestOnly: false, adjustment: -0.05 },
  "20-amortized": { years: 20, interestOnly: false, adjustment: -0.1 },
  "10-fixed": { years: 10, interestOnly: false, adjustment: 0.35 },
  "12-month": { years: 1, interestOnly: true, adjustment: 0.8 },
  "18-month": { years: 1.5, interestOnly: true, adjustment: 0.95 },
  "24-month": { years: 2, interestOnly: true, adjustment: 1.05 }
};

const propertyPricing = {
  sfr: { adjustment: 0, maxLtv: 80 },
  "multi-family": { adjustment: 0.25, maxLtv: 78 },
  condo: { adjustment: 0.35, maxLtv: 75 },
  commercial: { adjustment: 0.85, maxLtv: 70 },
  "mixed-use": { adjustment: 0.65, maxLtv: 72 }
};

function formatPercent(value) {
  return `${Number(value).toFixed(3).replace(/0$/, "").replace(/0$/, "")}%`;
}

function ficoAdjustment(score) {
  if (score >= 760) return -0.35;
  if (score >= 720) return 0;
  if (score >= 680) return 0.45;
  if (score >= 640) return 0.95;
  if (score >= 600) return 1.65;
  return 2.4;
}

function leverageAdjustment(requestedLtv, productMaxLtv, propertyMaxLtv) {
  const maxLtv = Math.min(productMaxLtv, propertyMaxLtv);
  if (requestedLtv > maxLtv) return 0.75 + (requestedLtv - maxLtv) * 0.08;
  if (requestedLtv >= maxLtv - 5) return 0.35;
  if (requestedLtv <= 60) return -0.2;
  return 0;
}

function monthlyPayment(principal, annualRate, years, interestOnly) {
  const monthlyRate = annualRate / 100 / 12;
  if (interestOnly) return principal * monthlyRate;
  const months = years * 12;
  return principal * (monthlyRate * (1 + monthlyRate) ** months) / ((1 + monthlyRate) ** months - 1);
}

function syncLoanAmountFromLtv() {
  const appraisedValue = Number(appraisal.value) || 0;
  const requestedLtv = Number(ltv.value);
  loanAmountInput.value = Math.round(appraisedValue * requestedLtv / 100);
}

function syncLtvFromLoanAmount() {
  const appraisedValue = Number(appraisal.value) || 0;
  const loanAmount = Number(loanAmountInput.value) || 0;
  if (!appraisedValue) return;

  const calculatedLtv = Math.round(loanAmount / appraisedValue * 100);
  const minLtv = Number(ltv.min);
  const maxLtv = Number(ltv.max);
  ltv.value = Math.min(Math.max(calculatedLtv, minLtv), maxLtv);
}

function updateScenario() {
  const appraisedValue = Number(appraisal.value) || 0;
  const loanAmount = Number(loanAmountInput.value) || 0;
  const requestedLtv = appraisedValue > 0 ? loanAmount / appraisedValue * 100 : Number(ltv.value);
  const ficoScore = Number(fico.value);
  const baselineRate = Number(nationalRate.value);
  const product = loanTypePricing[loanType.value];
  const selectedTerm = termSettings[term.value];
  const property = propertyPricing[propertyType.value];
  const equity = Math.max(appraisedValue - loanAmount, 0);
  const adjustment =
    product.adjustment +
    selectedTerm.adjustment +
    property.adjustment +
    ficoAdjustment(ficoScore) +
    leverageAdjustment(requestedLtv, product.maxLtv, property.maxLtv);
  const noteRate = Math.max(baselineRate + adjustment, 0.01);
  const payment = monthlyPayment(loanAmount, noteRate, selectedTerm.years, selectedTerm.interestOnly || loanType.value === "interest-only");
  const dscr = payment > 0 ? Number(income.value || 0) / payment : 0;
  const maxLtv = Math.min(product.maxLtv, property.maxLtv);
  let fit = "Strong";

  if (requestedLtv > maxLtv || ficoScore < 640 || dscr < 1) {
    fit = "Needs review";
  } else if (ficoScore < 700 || dscr < 1.2 || requestedLtv > maxLtv - 5) {
    fit = "Borderline";
  } else if (dscr < 1.35 && loanType.value === "dscr") {
    fit = "Bankable";
  }

  ltvOutput.value = `${requestedLtv.toFixed(1).replace(".0", "")}%`;
  ficoOutput.value = ficoScore;
  nationalRateOutput.value = formatPercent(baselineRate);
  scenarioRate.textContent = formatPercent(noteRate);
  scenarioLoan.textContent = formatCurrency(loanAmount);
  scenarioPayment.textContent = formatCurrency(payment);
  adjustmentOutput.textContent = `${adjustment >= 0 ? "+" : ""}${formatPercent(adjustment)}`;
  equityOutput.textContent = formatCurrency(equity);
  dscrOutput.textContent = `${dscr.toFixed(2)}x`;
  fitOutput.textContent = fit;
  scenarioNote.textContent = `${product.note} Estimated maximum guideline LTV for this mix is ${maxLtv}%.`;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}

[
  fico,
  nationalRate,
  loanType,
  term,
  propertyType,
  income
].forEach((input) => {
  input.addEventListener("input", updateScenario);
  input.addEventListener("change", updateScenario);
});

appraisal.addEventListener("input", () => {
  syncLtvFromLoanAmount();
  updateScenario();
});

appraisal.addEventListener("change", () => {
  syncLtvFromLoanAmount();
  updateScenario();
});

loanAmountInput.addEventListener("input", () => {
  syncLtvFromLoanAmount();
  updateScenario();
});

loanAmountInput.addEventListener("change", () => {
  syncLtvFromLoanAmount();
  updateScenario();
});

ltv.addEventListener("input", () => {
  syncLoanAmountFromLtv();
  updateScenario();
});

ltv.addEventListener("change", () => {
  syncLoanAmountFromLtv();
  updateScenario();
});

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const button = contactForm.querySelector("button");
  button.textContent = "Request noted";
  button.disabled = true;
});

updateScenario();
