
const mongoose = require("mongoose");

const recurringTransactionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        type: {
            type: String,
            enum: ["income", "expense"],
            required: true
        },
        amount: {
            type: Number,
            required: true,
            min: 0.01
        },
        category: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            trim: true
        },
        frequency: {
            type: String,
            enum: ["daily", "weekly", "monthly", "yearly"],
            default: "monthly"
        },
        nextDate: {
            type: Date,
            required: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model(
    "RecurringTransaction",
    recurringTransactionSchema
);
