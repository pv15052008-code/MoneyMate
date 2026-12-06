const Budget = require("../models/Budget");

// Add Budget
const addBudget = async (req, res) => {
    try {
        const { category, amount, month, year } = req.body;

        if (!category || !amount || !month || !year) {
            return res.status(400).json({
                message: "Please provide all budget details"
            });
        }

        if (amount <= 0 || month < 1 || month > 12) {
            return res.status(400).json({
                message: "Invalid budget amount or month"
            });
        }

        const budget = await Budget.create({
            user: req.user._id,
            category,
            amount,
            month,
            year
        });

        res.status(201).json({
            message: "Budget added successfully",
            budget
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Get Budgets
const getBudgets = async (req, res) => {
    try {
        const budgets = await Budget.find({
            user: req.user._id
        });

        res.status(200).json({ budgets });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Update Budget
const updateBudget = async (req, res) => {
    try {
        const { category, amount, month, year } = req.body;

        if (amount !== undefined && (!Number.isFinite(Number(amount)) || Number(amount) <= 0)) {
            return res.status(400).json({
                message: "Budget amount must be greater than zero"
            });
        }

        if (month !== undefined && (Number(month) < 1 || Number(month) > 12)) {
            return res.status(400).json({
                message: "Invalid month"
            });
        }

        const updates = {};
        if (category !== undefined) updates.category = category;
        if (amount !== undefined) updates.amount = Number(amount);
        if (month !== undefined) updates.month = Number(month);
        if (year !== undefined) updates.year = Number(year);

        const budget = await Budget.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            updates,
            { new: true, runValidators: true }
        );

        if (!budget) {
            return res.status(404).json({
                message: "Budget not found"
            });
        }

        res.status(200).json({
            message: "Budget updated successfully",
            budget
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Delete Budget
const deleteBudget = async (req, res) => {
    try {
        const budget = await Budget.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!budget) {
            return res.status(404).json({
                message: "Budget not found"
            });
        }

        res.status(200).json({
            message: "Budget deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    addBudget,
    getBudgets,
    updateBudget,
    deleteBudget
};