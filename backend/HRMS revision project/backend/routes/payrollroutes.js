const express = require("express");
const router = express.Router();

const {
    generatePayroll,
    getPayrolls,
    updatePayroll,
    markPayrollPaid
} = require("../controllers/payrollcontroller");

const { protect, authorize } = require("../middleware/authmiddleware");

router.post("/generate", protect, authorize("admin", "hr"), generatePayroll);
router.get("/", protect, getPayrolls);
router.put("/:id", protect, authorize("admin", "hr"), updatePayroll);
router.patch("/:id/pay", protect, authorize("admin", "hr"), markPayrollPaid);

module.exports = router;
