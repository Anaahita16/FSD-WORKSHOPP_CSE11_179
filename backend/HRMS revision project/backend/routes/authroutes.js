const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    getMe,
    forgotPassword,
    resetPassword,
    changePassword
} = require("../controllers/authcontroller");
const { protect } = require("../middleware/authmiddleware");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", protect, getMe);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.put("/change-password", protect, changePassword);

module.exports = router;
