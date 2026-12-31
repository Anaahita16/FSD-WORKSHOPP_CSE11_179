const express = require("express");
const router = express.Router();

const {
    applyLeave,
    getLeaves,
    getLeaveBalance,
    reviewLeave
} = require("../controllers/leavecontroller");

const { protect, authorize } = require("../middleware/authmiddleware");

router.post("/", protect, applyLeave);
router.get("/", protect, getLeaves);
router.get("/balance", protect, getLeaveBalance);
router.get("/balance/:employeeId", protect, authorize("admin", "hr"), getLeaveBalance);
router.patch("/:id/review", protect, authorize("admin", "hr"), reviewLeave);

module.exports = router;
