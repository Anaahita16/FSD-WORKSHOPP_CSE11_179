const express = require("express");
const router = express.Router();

const {
    createDepartment,
    getDepartments,
    getDepartmentById,
    updateDepartment,
    deleteDepartment
} = require("../controllers/departmentcontroller");

const { protect, authorize } = require("../middleware/authmiddleware");

router.post("/", protect, authorize("admin", "hr"), createDepartment);
router.get("/", protect, getDepartments);
router.get("/:id", protect, getDepartmentById);
router.put("/:id", protect, authorize("admin", "hr"), updateDepartment);
router.delete("/:id", protect, authorize("admin", "hr"), deleteDepartment);

module.exports = router;
