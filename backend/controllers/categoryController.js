const Category = require("../models/Category");

// Add Category
const addCategory = async (req, res) => {
    try {
        const { name, type } = req.body;

        if (!name || !type) {
            return res.status(400).json({
                message: "Please provide category name and type"
            });
        }

        if (!["income", "expense"].includes(type)) {
            return res.status(400).json({
                message: "Invalid category type"
            });
        }

        const category = await Category.create({
            user: req.user._id,
            name,
            type
        });

        res.status(201).json({
            message: "Category added successfully",
            category
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};
// Get All Categories
const getCategories = async (req, res) => {
    try {
        const categories = await Category.find({
            user: req.user._id
        }).sort({ name: 1 });

        res.status(200).json({
            categories
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};
// Update Category
const updateCategory = async (req, res) => {
    try {
        const { name, type } = req.body;

        if (type && !["income", "expense"].includes(type)) {
            return res.status(400).json({
                message: "Invalid category type"
            });
        }

        const category = await Category.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user._id
            },
            { name, type },
            { new: true, runValidators: true }
        );

        if (!category) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

        res.status(200).json({
            message: "Category updated successfully",
            category
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};
// Delete Category
const deleteCategory = async (req, res) => {
    try {
        const category = await Category.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!category) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

        res.status(200).json({
            message: "Category deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    addCategory,
    getCategories,
    updateCategory,
    deleteCategory
};