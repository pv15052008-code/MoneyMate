
const Transaction = require("../models/Transaction");

// Get Dashboard Summary
const getDashboardSummary = async (req, res) => {
    try {
        const transactions = await Transaction.find({
            user: req.user._id
        });

        const totalIncome = transactions
            .filter(t => t.type === "income")
            .reduce((sum, t) => sum + t.amount, 0);

        const totalExpense = transactions
            .filter(t => t.type === "expense")
            .reduce((sum, t) => sum + t.amount, 0);

        const balance = totalIncome - totalExpense;

        res.status(200).json({
            totalIncome,
            totalExpense,
            balance,
            totalTransactions: transactions.length
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = { getDashboardSummary };
