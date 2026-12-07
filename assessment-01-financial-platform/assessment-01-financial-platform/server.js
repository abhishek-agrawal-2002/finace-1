const express = require("express");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

const db = {
  accounts: [{ id: "acc_demo_001", owner: "Demo Customer", currency: "INR", balance: 25000, status: "active" }],
  beneficiaries: [{ id: "ben_demo_001", name: "Aarav Sharma", accountNumber: "XXXXXX1234", bank: "Demo Bank", active: true }],
  transactions: [
    { id: "txn_demo_001", accountId: "acc_demo_001", type: "credit", amount: 30000, description: "Demo salary credit", status: "completed", createdAt: new Date().toISOString() },
    { id: "txn_demo_002", accountId: "acc_demo_001", type: "debit", amount: 5000, description: "Demo rent payment", status: "completed", createdAt: new Date().toISOString() }
  ],
  disputes: []
};

function fail(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}
function validAmount(value) {
  return Number.isFinite(value) && value > 0 && Number.isSafeInteger(Math.round(value * 100));
}
function accountById(id) { return db.accounts.find(a => a.id === id); }

app.get("/api/health", (_req, res) => res.json({ status: "ok", mode: "SIMULATED_DEMO" }));
app.get("/api/accounts", (_req, res) => res.json({ data: db.accounts.map(a => ({ ...a, simulated: true })) }));
app.get("/api/beneficiaries", (_req, res) => res.json({ data: db.beneficiaries }));
app.get("/api/transactions", (_req, res) => res.json({ data: [...db.transactions].sort((a,b) => b.createdAt.localeCompare(a.createdAt)) }));
app.get("/api/reports/summary", (_req, res) => {
  const completed = db.transactions.filter(t => t.status === "completed");
  const credits = completed.filter(t => t.type === "credit").reduce((s,t) => s + t.amount, 0);
  const debits = completed.filter(t => t.type === "debit").reduce((s,t) => s + t.amount, 0);
  res.json({ data: { credits, debits, transactionCount: db.transactions.length, simulated: true } });
});

app.post("/api/beneficiaries", (req, res) => {
  const { name, accountNumber, bank } = req.body || {};
  if (![name, accountNumber, bank].every(v => typeof v === "string" && v.trim())) {
    return fail(res, 400, "VALIDATION_ERROR", "Name, account number and bank are required.");
  }
  if (!/^[0-9]{8,18}$/.test(accountNumber.trim())) {
    return fail(res, 400, "INVALID_ACCOUNT_NUMBER", "Account number must contain 8 to 18 digits.");
  }
  const item = { id: `ben_${randomUUID()}`, name: name.trim(), accountNumber: `XXXXXX${accountNumber.trim().slice(-4)}`, bank: bank.trim(), active: true };
  db.beneficiaries.push(item);
  res.status(201).json({ data: item });
});

app.post("/api/transfers", (req, res) => {
  const { fromAccountId, beneficiaryId, amount, description = "Transfer" } = req.body || {};
  const account = accountById(fromAccountId);
  const beneficiary = db.beneficiaries.find(b => b.id === beneficiaryId && b.active);
  if (!account || account.status !== "active") return fail(res, 404, "ACCOUNT_NOT_FOUND", "Active account was not found.");
  if (!beneficiary) return fail(res, 404, "BENEFICIARY_NOT_FOUND", "Active beneficiary was not found.");
  if (!validAmount(amount)) return fail(res, 400, "INVALID_AMOUNT", "Amount must be a positive number with up to two decimal places.");
  if (amount > account.balance) return fail(res, 409, "INSUFFICIENT_FUNDS", "Transfer cannot be completed because the available balance is insufficient.");
  account.balance = Math.round((account.balance - amount) * 100) / 100;
  const transaction = { id: `txn_${randomUUID()}`, accountId: account.id, type: "debit", amount, description: String(description).slice(0, 120), status: "completed", beneficiaryId, createdAt: new Date().toISOString() };
  db.transactions.push(transaction);
  res.status(201).json({ data: { transaction, availableBalance: account.balance, simulated: true } });
});

app.post("/api/disputes", (req, res) => {
  const { transactionId, reason } = req.body || {};
  const transaction = db.transactions.find(t => t.id === transactionId);
  if (!transaction) return fail(res, 404, "TRANSACTION_NOT_FOUND", "Transaction was not found.");
  if (typeof reason !== "string" || reason.trim().length < 8 || reason.trim().length > 500) {
    return fail(res, 400, "INVALID_DISPUTE_REASON", "Reason must be between 8 and 500 characters.");
  }
  const dispute = { id: `dsp_${randomUUID()}`, transactionId, reason: reason.trim(), status: "submitted", createdAt: new Date().toISOString() };
  db.disputes.push(dispute);
  res.status(201).json({ data: dispute });
});
app.get("/api/disputes", (_req, res) => res.json({ data: db.disputes }));

app.use((req, res) => fail(res, 404, "NOT_FOUND", `No route found for ${req.method} ${req.path}.`));
app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && "body" in err) return fail(res, 400, "INVALID_JSON", "Request body must contain valid JSON.");
  console.error(err);
  return fail(res, 500, "INTERNAL_ERROR", "An unexpected error occurred. Please try again.");
});

if (require.main === module) app.listen(PORT, () => console.log(`Financial demo running at http://localhost:${PORT}`));
module.exports = { app, db };