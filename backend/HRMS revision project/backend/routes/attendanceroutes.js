const express = require("express");
const router = express.Router();

const {
    checkIn,
    checkOut,
    markAttendance,
    getAttendance
} = require("../controllers/attendancecontroller");

const { protect, authorize } = require("../middleware/authmiddleware");

router.post("/check-in", protect, checkIn);
router.post("/check-out", protect, checkOut);
router.post("/", protect, authorize("admin", "hr"), markAttendance);
router.get("/", protect, getAttendance);

module.exports = router;
