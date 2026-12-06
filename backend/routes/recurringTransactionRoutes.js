
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    addRecurringTransaction,
    getRecurringTransactions,
    updateRecurringTransaction,
    deleteRecurringTransaction
} = require("../controllers/recurringTransactionController");

router.post("/", protect, addRecurringTransaction);
router.get("/", protect, getRecurringTransactions);
router.put("/:id", protect, updateRecurringTransaction);
router.delete("/:id", protect, deleteRecurringTransaction);

module.exports = router;
