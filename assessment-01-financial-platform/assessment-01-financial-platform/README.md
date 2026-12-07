# Assessment 01 — Financial Customer Dashboard

A responsive financial dashboard backed by an Express REST API. This is a **learning/demo application**: balances and transactions are simulated in server memory. It is not connected to a real bank or payment network.

## Features
- Account balance and simulated-data label
- Beneficiary list and validated beneficiary creation
- Transfers enforced by the backend (active account, valid beneficiary, positive amount, sufficient funds)
- Transaction history and status
- Dispute submission with server-side validation
- Summary report (credits, debits, transaction count)
- Safe JSON errors and automated API tests

## Requirements
- Node.js 20 or newer
- npm

## Run locally
```bash
npm install
npm start
```
Open http://localhost:3000.

## Run automated tests
```bash
npm test
```
Tests use Node's built-in test runner and start a local HTTP server. The test suite checks health, simulated labels, invalid amounts, insufficient funds, successful backend balance changes, beneficiary validation, dispute validation, and 404 handling.

## API endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health and demo mode |
| GET | `/api/accounts` | Account and balance |
| GET | `/api/beneficiaries` | Beneficiaries |
| POST | `/api/beneficiaries` | Create beneficiary |
| GET | `/api/transactions` | Transaction history |
| POST | `/api/transfers` | Create transfer |
| GET | `/api/disputes` | List disputes |
| POST | `/api/disputes` | Submit dispute |
| GET | `/api/reports/summary` | Credits/debits summary |

## Example transfer request
```json
{
  "fromAccountId": "acc_demo_001",
  "beneficiaryId": "ben_demo_001",
  "amount": 500,
  "description": "College fee"
}
```

## Error response format
```json
{
  "error": {
    "code": "INSUFFICIENT_FUNDS",
    "message": "Transfer cannot be completed because the available balance is insufficient."
  }
}
```

## Suggested meaningful Git history
Run these commands from the project folder:
```bash
git init
git add package.json server.js public/index.html public/styles.css public/app.js
git commit -m "Build financial dashboard and core API"
git add test/api.test.js
git commit -m "Add API validation and automated tests"
git add README.md
git commit -m "Document setup, endpoints and demo limitations"
```
Then create an empty GitHub repository and push:
```bash
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/financial-customer-dashboard.git
git push -u origin main
```

## Important limitations / next production steps
- Data is in memory and resets when the server restarts.
- No real authentication, authorization, bank integration, payment processing, or persistent database is implemented.
- For production, add a database, authenticated users, role-based access, audit logs, idempotency keys, rate limiting, secure secrets, and a payment provider integration.
- Do not enter real account credentials or real customer information.
