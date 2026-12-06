require("dotenv").config();
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const connectDB = require("./config/db");
const budgetRoutes = require("./routes/budgetRoutes");
const app = express();
const dashboardRoutes = require("./routes/dashboardRoutes");
const savingsGoalRoutes = require("./routes/savingsGoalRoutes");
const recurringTransactionRoutes = require("./routes/recurringTransactionRoutes");
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/savings-goals", savingsGoalRoutes);
app.use("/api/recurring-transactions", recurringTransactionRoutes);
app.get("/", (req, res) => {
    res.send("MoneyMate API is running successfully!");
});
app.use("/api/budgets", budgetRoutes);
app.use("/api/dashboard", dashboardRoutes);
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`MoneyMate server running on port ${PORT}`);
    });
};

startServer();