
const SavingsGoal = require("../models/SavingsGoal");

// Add Savings Goal
const addSavingsGoal = async (req, res) => {
    try {
        const { title, targetAmount, savedAmount, deadline } = req.body;

        if (!title || !targetAmount || targetAmount <= 0) {
            return res.status(400).json({
                message: "Please provide a valid title and target amount"
            });
        }

        const goal = await SavingsGoal.create({
            user: req.user._id,
            title,
            targetAmount,
            savedAmount: savedAmount || 0,
            deadline
        });

        res.status(201).json({
            message: "Savings goal added successfully",
            goal
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get Savings Goals
const getSavingsGoals = async (req, res) => {
    try {
        const goals = await SavingsGoal.find({
            user: req.user._id
        });

        res.status(200).json({ goals });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update Savings Goal
const updateSavingsGoal = async (req, res) => {
    try {
        const { title, targetAmount, savedAmount, deadline } = req.body;

        if (targetAmount !== undefined && (!Number.isFinite(Number(targetAmount)) || Number(targetAmount) <= 0)) {
            return res.status(400).json({
                message: "Target amount must be greater than zero"
            });
        }

        if (savedAmount !== undefined && (!Number.isFinite(Number(savedAmount)) || Number(savedAmount) < 0)) {
            return res.status(400).json({
                message: "Saved amount cannot be negative"
            });
        }

        const updates = {};
        if (title !== undefined) updates.title = title;
        if (targetAmount !== undefined) updates.targetAmount = Number(targetAmount);
        if (savedAmount !== undefined) updates.savedAmount = Number(savedAmount);
        if (deadline !== undefined) updates.deadline = deadline || null;

        const goal = await SavingsGoal.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            updates,
            { new: true, runValidators: true }
        );

        if (!goal) {
            return res.status(404).json({
                message: "Savings goal not found"
            });
        }

        res.status(200).json({
            message: "Savings goal updated successfully",
            goal
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Delete Savings Goal
const deleteSavingsGoal = async (req, res) => {
    try {
        const goal = await SavingsGoal.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!goal) {
            return res.status(404).json({
                message: "Savings goal not found"
            });
        }

        res.status(200).json({
            message: "Savings goal deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    addSavingsGoal,
    getSavingsGoals,
    updateSavingsGoal,
    deleteSavingsGoal
};
