# MoneyMate – Personal Finance & Expense Tracker

MoneyMate is a full-stack MERN (MongoDB, Express, React + Vite, Node.js) personal finance and expense tracking application featuring JWT authentication, monthly and yearly financial history, category budgets with overspending warnings, savings goals, recurring payment schedules, and interactive Recharts analytics.

---

## Features

### 1. Authentication & Account Security
- User registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with `bcryptjs` password hashing and JWT bearer tokens.
- Authenticated profile lookup (`GET /api/auth/me`) and automatic logout on invalid/expired sessions.

### 2. Professional Dashboard & Navigation
- Clean, responsive blue-and-white interface with a collapsible mobile drawer and desktop sidebar.
- Navigation across **Overview**, **Transactions**, **Budgets**, **Savings Goals**, **Recurring Payments**, **Analytics**, and **Settings**.
- KPI summary cards for **Total Balance**, **Income**, **Expenses**, and **Savings**, plus recent transactions and active budget notices.

### 3. Monthly Financial History & Yearly Summary
- Preserves all historical transactions in MongoDB without overwriting or deleting prior months.
- Month and year selectors calculate monthly income, expenses, net savings, savings rate, and transaction lists directly from stored transaction dates.
- Month-over-month comparison against the previous month.
- Interactive 12-month **Yearly Financial Summary** table and monthly income vs. expense bar chart.

### 4. Transaction Management
- Add, edit, and delete income and expense transactions with explicit transaction dates.
- Search by category and description.
- Filter by type (income/expense), month, year, and category with real-time filtered totals.
- Export transactions to CSV from Settings.

### 5. Budget Management
- Set, edit, and delete monthly category-wise spending limits.
- Tracks actual spending from matching expense transactions for the selected month and year.
- Visual progress bars with approaching-limit (80%+) and overspending warnings.

### 6. Savings Goals
- Create, edit, and delete savings goals with target amounts and optional deadlines.
- Quick inline **Add Funds** contribution updates persisted directly to MongoDB.
- Progress bars, completion percentages, and remaining target amounts.

### 7. Recurring Payments
- Schedule recurring income and expense rules with **daily**, **weekly**, **monthly**, and **yearly** frequencies.
- Filter by frequency, edit or delete rules, and click **Log Now** to record a real transaction and advance the next due date.

### 8. Analytics (Recharts)
- **Income vs Expense** monthly bar chart for the selected year.
- **Category-Wise Expense** donut/pie chart (filterable by full year or individual month).
- **Monthly Spending & Savings Trend** area chart.

### 9. Settings & Custom Categories
- View authenticated account details.
- Create, edit, and delete custom income and expense categories (`/api/categories`).

---

## Project Structure

```text
MoneyMate/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── budgetController.js
│   │   ├── categoryController.js
│   │   ├── dashboardController.js
│   │   ├── recurringTransactionController.js
│   │   ├── savingsGoalController.js
│   │   └── transactionController.js
│   ├── middleware/authMiddleware.js
│   ├── models/
│   │   ├── Budget.js
│   │   ├── Category.js
│   │   ├── RecurringTransaction.js
│   │   ├── SavingsGoal.js
│   │   ├── Transaction.js
│   │   └── User.js
│   ├── routes/
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── services/api.js
    │   ├── utils/finance.js
    │   ├── App.css
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    └── package.json
```

---

## Backend API Endpoints

| Resource | Endpoints | Auth |
| --- | --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | `GET /me` protected |
| Dashboard | `GET /api/dashboard/summary` | Protected |
| Transactions | `GET /api/transactions`, `POST /api/transactions`, `PUT /api/transactions/:id`, `DELETE /api/transactions/:id` | Protected |
| Categories | `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` | Protected |
| Budgets | `GET /api/budgets`, `POST /api/budgets`, `PUT /api/budgets/:id`, `DELETE /api/budgets/:id` | Protected |
| Savings Goals | `GET /api/savings-goals`, `POST /api/savings-goals`, `PUT /api/savings-goals/:id`, `DELETE /api/savings-goals/:id` | Protected |
| Recurring | `GET /api/recurring-transactions`, `POST /api/recurring-transactions`, `PUT /api/recurring-transactions/:id`, `DELETE /api/recurring-transactions/:id` | Protected |

---

## Setup & Running Locally

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB (local instance or MongoDB Atlas connection string)

### 1. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file in `backend/` with:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```
Start the backend server:
```bash
npm run dev
# or
npm start
```

### 2. Frontend Setup
```bash
cd frontend
npm install
```
Create a `.env` file in `frontend/` with:
```env
VITE_API_URL=http://localhost:5000/api
```
Start the Vite development server:
```bash
npm run dev
```

### 3. Production Build & Lint
```bash
cd frontend
npm run lint
npm run build
```
## Live Deployment

MoneyMate is successfully deployed and accessible online.

### Live Application
**Frontend:** https://moneymate-ruddy.vercel.app

### Backend API
**Backend:** https://moneymate-backend-7yfq.onrender.com

### GitHub Repository
https://github.com/pv15052008-code/MoneyMate

### Deployment Details
- Frontend Hosting: Vercel
- Backend Hosting: Render
- Database: MongoDB Atlas
- Frontend Framework: React + Vite
- Backend: Node.js + Express.js

### Main Features
- User Signup and Login
- Personal Dashboard
- Income and Expense Management
- Transaction Search and Filtering
- Monthly Budgets and Overspending Alerts
- Savings Goals and Add Funds
- Recurring Payments
- Financial Analytics and Charts
- Profile Settings and Custom Categories
- CSV Export