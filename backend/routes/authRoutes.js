const protect = require("../middleware/authMiddleware");
const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser
} = require("../controllers/authController");

// Register API
router.post("/register", registerUser);

// Login API
router.post("/login", loginUser);
// Get Logged-in User
router.get("/me", protect, (req, res) => {
    res.status(200).json({
        message: "User authenticated successfully",
        user: req.user
    });
});
module.exports = router;
