
const RecurringTransaction = require("../models/RecurringTransaction");

// Add Recurring Transaction
const addRecurringTransaction = async (req, res) => {
    try {
        const {
            type,
            amount,
            category,
            description,
            frequency,
            nextDate
        } = req.body;

        if (!type || !amount || amount <= 0 || !category || !nextDate) {
            return res.status(400).json({
                message: "Please provide valid recurring transaction details"
            });
        }

        const recurring = await RecurringTransaction.create({
            user: req.user._id,
            type,
            amount,
            category,
            description,
            frequency,
            nextDate
        });

        res.status(201).json({
            message: "Recurring transaction added successfully",
            recurring
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get Recurring Transactions
const getRecurringTransactions = async (req, res) => {
    try {
        const recurring = await RecurringTransaction.find({
            user: req.user._id
        });

        res.status(200).json({ recurring });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update Recurring Transaction
const updateRecurringTransaction = async (req, res) => {
    try {
        const { type, amount, category, description, frequency, nextDate } = req.body;

        if (type !== undefined && !["income", "expense"].includes(type)) {
            return res.status(400).json({
                message: "Type must be income or expense"
            });
        }

        if (amount !== undefined && (!Number.isFinite(Number(amount)) || Number(amount) <= 0)) {
            return res.status(400).json({
                message: "Amount must be greater than zero"
            });
        }

        if (frequency !== undefined && !["daily", "weekly", "monthly", "yearly"].includes(frequency)) {
            return res.status(400).json({
                message: "Invalid frequency"
            });
        }

        const updates = {};
        if (type !== undefined) updates.type = type;
        if (amount !== undefined) updates.amount = Number(amount);
        if (category !== undefined) updates.category = category;
        if (description !== undefined) updates.description = description;
        if (frequency !== undefined) updates.frequency = frequency;
        if (nextDate !== undefined) updates.nextDate = nextDate;

        const recurring = await RecurringTransaction.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            updates,
            { new: true, runValidators: true }
        );

        if (!recurring) {
            return res.status(404).json({
                message: "Recurring transaction not found"
            });
        }

        res.status(200).json({
            message: "Recurring transaction updated successfully",
            recurring
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Delete Recurring Transaction
const deleteRecurringTransaction = async (req, res) => {
    try {
        const recurring = await RecurringTransaction.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!recurring) {
            return res.status(404).json({
                message: "Recurring transaction not found"
            });
        }

        res.status(200).json({
            message: "Recurring transaction deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    addRecurringTransaction,
    getRecurringTransactions,
    updateRecurringTransaction,
    deleteRecurringTransaction
};
