const test = require("node:test");
const assert = require("node:assert/strict");
const { app, db } = require("../server");
const http = require("node:http");

let server, base;
test.before(async () => {
  server = http.createServer(app);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => new Promise(resolve => server.close(resolve)));

async function request(path, options={}) {
  const response = await fetch(base + path, { ...options, headers: { "Content-Type":"application/json", ...(options.headers||{}) } });
  return { status: response.status, body: await response.json() };
}
test("health endpoint identifies demo mode", async () => {
  const r = await request("/api/health");
  assert.equal(r.status, 200);
  assert.equal(r.body.mode, "SIMULATED_DEMO");
});
test("accounts are clearly marked simulated", async () => {
  const r = await request("/api/accounts");
  assert.equal(r.status, 200);
  assert.equal(r.body.data[0].simulated, true);
});
test("rejects invalid transfer amount", async () => {
  const r = await request("/api/transfers", {method:"POST",body:JSON.stringify({fromAccountId:"acc_demo_001",beneficiaryId:"ben_demo_001",amount:-10})});
  assert.equal(r.status, 400);
  assert.equal(r.body.error.code, "INVALID_AMOUNT");
});
test("rejects transfer when balance is insufficient", async () => {
  const r = await request("/api/transfers", {method:"POST",body:JSON.stringify({fromAccountId:"acc_demo_001",beneficiaryId:"ben_demo_001",amount:999999})});
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, "INSUFFICIENT_FUNDS");
});
test("creates a valid transfer and reduces backend balance", async () => {
  const before = db.accounts[0].balance;
  const r = await request("/api/transfers", {method:"POST",body:JSON.stringify({fromAccountId:"acc_demo_001",beneficiaryId:"ben_demo_001",amount:100,description:"Test transfer"})});
  assert.equal(r.status, 201);
  assert.equal(r.body.data.availableBalance, before - 100);
});
test("rejects malformed beneficiary account number", async () => {
  const r = await request("/api/beneficiaries", {method:"POST",body:JSON.stringify({name:"Test",accountNumber:"abc",bank:"Demo"})});
  assert.equal(r.status, 400);
  assert.equal(r.body.error.code, "INVALID_ACCOUNT_NUMBER");
});
test("rejects dispute reason that is too short", async () => {
  const r = await request("/api/disputes", {method:"POST",body:JSON.stringify({transactionId:"txn_demo_001",reason:"bad"})});
  assert.equal(r.status, 400);
  assert.equal(r.body.error.code, "INVALID_DISPUTE_REASON");
});
test("unknown routes return safe 404 error", async () => {
  const r = await request("/api/does-not-exist");
  assert.equal(r.status, 404);
  assert.equal(r.body.error.code, "NOT_FOUND");
});