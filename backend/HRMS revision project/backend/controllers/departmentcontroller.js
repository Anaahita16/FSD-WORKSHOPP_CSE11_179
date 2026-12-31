const Department = require("../models/department");
const Employee = require("../models/employee");

// 1. CREATE DEPARTMENT
const createDepartment = async (req, res) => {
    try {
        const { name, description, manager, budget, isActive } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Department name is required"
            });
        }

        const existingDepartment = await Department.findOne({
            name: { $regex: `^${name.trim()}$`, $options: "i" }
        });

        if (existingDepartment) {
            return res.status(400).json({
                success: false,
                message: "Department already exists"
            });
        }

        const department = await Department.create({
            name: name.trim(),
            description,
            manager: manager || null,
            budget: Number(budget) || 0,
            isActive: isActive !== undefined ? Boolean(isActive) : true
        });

        const populated = await Department.findById(department._id)
            .populate("manager", "firstName lastName employeeId email designation");

        res.status(201).json({
            success: true,
            message: "Department created successfully",
            department: { ...populated.toObject(), employeeCount: 0 }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 2. GET ALL DEPARTMENTS WITH LIVE EMPLOYEE COUNTS
const getDepartments = async (req, res) => {
    try {
        const [departments, counts] = await Promise.all([
            Department.find()
                .populate("manager", "firstName lastName employeeId email designation")
                .sort({ createdAt: -1 }),
            Employee.aggregate([
                { $match: { department: { $ne: null } } },
                { $group: { _id: "$department", count: { $sum: 1 } } }
            ])
        ]);

        const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

        const enriched = departments.map((dept) => ({
            ...dept.toObject(),
            employeeCount: countMap.get(dept._id.toString()) || 0
        }));

        res.status(200).json({
            success: true,
            count: enriched.length,
            departments: enriched
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 3. GET SINGLE DEPARTMENT + ITS EMPLOYEES (department-wise employee view)
const getDepartmentById = async (req, res) => {
    try {
        const department = await Department.findById(req.params.id)
            .populate("manager", "firstName lastName employeeId email designation");

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        const employees = await Employee.find({ department: department._id })
            .select("employeeId firstName lastName email designation employmentStatus joiningDate")
            .sort({ firstName: 1 });

        res.status(200).json({
            success: true,
            department: {
                ...department.toObject(),
                employeeCount: employees.length
            },
            employees
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 4. UPDATE DEPARTMENT & ASSIGN MANAGER
const updateDepartment = async (req, res) => {
    try {
        const updates = { ...req.body };
        if (updates.name) updates.name = updates.name.trim();
        if (updates.manager === "") updates.manager = null;
        if (updates.budget !== undefined) updates.budget = Number(updates.budget) || 0;

        const department = await Department.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        ).populate("manager", "firstName lastName employeeId email designation");

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        const employeeCount = await Employee.countDocuments({ department: department._id });

        res.status(200).json({
            success: true,
            message: "Department updated successfully",
            department: {
                ...department.toObject(),
                employeeCount
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 5. DELETE DEPARTMENT
const deleteDepartment = async (req, res) => {
    try {
        const department = await Department.findByIdAndDelete(req.params.id);

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        // Clear department reference on orphaned employees
        await Employee.updateMany(
            { department: req.params.id },
            { $set: { department: null } }
        );

        res.status(200).json({
            success: true,
            message: "Department deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    createDepartment,
    getDepartments,
    getDepartmentById,
    updateDepartment,
    deleteDepartment
};
