const express = require("express");
const router = express.Router();

const {
    addEmployee,
    getEmployees,
    getMyProfile,
    getEmployeeById,
    updateEmployee,
    toggleEmployeeStatus,
    updateEmployeeSalary,
    deleteEmployee
} = require("../controllers/employeecontroller");

const { protect, authorize } = require("../middleware/authmiddleware");

router.get("/me", protect, getMyProfile);
router.post("/", protect, authorize("admin", "hr"), addEmployee);
router.get("/", protect, authorize("admin", "hr"), getEmployees);
router.get("/:id", protect, getEmployeeById);
router.put("/:id", protect, authorize("admin", "hr"), updateEmployee);
router.patch("/:id/status", protect, authorize("admin", "hr"), toggleEmployeeStatus);
router.put("/:id/salary", protect, authorize("admin", "hr"), updateEmployeeSalary);
router.delete("/:id", protect, authorize("admin", "hr"), deleteEmployee);

module.exports = router;
