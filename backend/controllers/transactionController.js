
const Transaction = require("../models/Transaction");

// Add New Transaction
const addTransaction = async (req, res) => {
    try {
        const { type, amount, category, description, date } = req.body;

        if (!type || !amount || !category) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        if (!["income", "expense"].includes(type)) {
            return res.status(400).json({
                message: "Type must be income or expense"
            });
        }

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            return res.status(400).json({
                message: "Amount must be greater than zero"
            });
        }

        const transaction = await Transaction.create({
            user: req.user._id,
            type,
            amount: Number(amount),
            category,
            description,
            date: date || Date.now()
        });

        res.status(201).json({
            message: "Transaction added successfully",
            transaction
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Get All Transactions
const getTransactions = async (req, res) => {
    try {
        const transactions = await Transaction.find({
            user: req.user._id
        }).sort({ date: -1 });

        res.status(200).json({
            message: "Transactions fetched successfully",
            transactions
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Update Transaction
const updateTransaction = async (req, res) => {
    try {
        const { type, amount, category, description, date } = req.body;

        if (type !== undefined && !["income", "expense"].includes(type)) {
            return res.status(400).json({
                message: "Invalid transaction type"
            });
        }

        if (amount !== undefined &&
            (!Number.isFinite(Number(amount)) || Number(amount) <= 0)) {
            return res.status(400).json({
                message: "Amount must be greater than zero"
            });
        }

        const updates = {};

        if (type !== undefined) updates.type = type;
        if (amount !== undefined) updates.amount = Number(amount);
        if (category !== undefined) updates.category = category;
        if (description !== undefined) updates.description = description;
        if (date !== undefined) updates.date = date;

        const transaction = await Transaction.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user._id
            },
            updates,
            { new: true, runValidators: true }
        );

        if (!transaction) {
            return res.status(404).json({
                message: "Transaction not found"
            });
        }

        res.status(200).json({
            message: "Transaction updated successfully",
            transaction
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};
// Delete Transaction
const deleteTransaction = async (req, res) => {
    try {
        const transaction = await Transaction.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!transaction) {
            return res.status(404).json({
                message: "Transaction not found"
            });
        }

        res.status(200).json({
            message: "Transaction deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    addTransaction,
    getTransactions,
    updateTransaction,
    deleteTransaction
};