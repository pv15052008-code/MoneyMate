const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const {
    addCategory,
    getCategories,
    updateCategory,
    deleteCategory

} = require("../controllers/categoryController");
// Add Category (Protected Route)
router.post("/", protect, addCategory);
// Get All Categories
router.get("/", protect, getCategories);
// Update Category
router.put("/:id", protect, updateCategory);
// Delete Category
router.delete("/:id", protect, deleteCategory);

module.exports = router;