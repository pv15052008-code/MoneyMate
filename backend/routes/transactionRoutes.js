
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const {
    addTransaction,
    getTransactions,
    updateTransaction,
    deleteTransaction
} = require("../controllers/transactionController");

// Add Transaction (Protected Route)
router.post("/", protect, addTransaction);
// Get All Transactions
router.get("/", protect, getTransactions);
// Update Transaction
router.put("/:id", protect, updateTransaction);
router.delete("/:id", protect, deleteTransaction);
module.exports = router;
