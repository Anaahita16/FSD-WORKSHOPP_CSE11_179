const Employee = require("../models/employee");
const User = require("../models/user");

// Helper to normalize empty optional ObjectId / date fields
const sanitizeEmployeePayload = (body) => {
    const data = { ...body };
    if (data.department === "") data.department = null;
    if (data.dateOfBirth === "") data.dateOfBirth = null;
    if (data.joiningDate === "") data.joiningDate = null;
    if (data.email) data.email = data.email.trim().toLowerCase();
    return data;
};

// 1. ADD EMPLOYEE
const addEmployee = async (req, res) => {
    try {
        const payload = sanitizeEmployeePayload(req.body);
        const {
            employeeId,
            firstName,
            lastName,
            email,
            phone,
            address,
            dateOfBirth,
            joiningDate,
            department,
            designation,
            employmentStatus,
            salaryStructure,
            leaveBalance
        } = payload;

        if (!employeeId || !firstName || !lastName || !email) {
            return res.status(400).json({
                success: false,
                message: "Employee ID, first name, last name and email are required"
            });
        }

        const existingEmployee = await Employee.findOne({
            $or: [
                { employeeId: employeeId.trim() },
                { email }
            ]
        });

        if (existingEmployee) {
            return res.status(400).json({
                success: false,
                message: "Employee ID or email already exists"
            });
        }

        const matchingUser = await User.findOne({ email });

        const employee = await Employee.create({
            employeeId: employeeId.trim(),
            user: matchingUser ? matchingUser._id : undefined,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email,
            phone,
            address,
            dateOfBirth,
            joiningDate,
            department,
            designation,
            employmentStatus: employmentStatus || "active",
            salaryStructure,
            leaveBalance
        });

        const populated = await Employee.findById(employee._id).populate("department", "name");

        res.status(201).json({
            success: true,
            message: "Employee added successfully",
            employee: populated
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 2. GET ALL EMPLOYEES (with search, department, status filters)
const getEmployees = async (req, res) => {
    try {
        const { search, department, status } = req.query;
        const filter = {};

        if (search) {
            filter.$or = [
                { firstName: { $regex: search, $options: "i" } },
                { lastName: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
                { employeeId: { $regex: search, $options: "i" } },
                { designation: { $regex: search, $options: "i" } }
            ];
        }

        if (department && department !== "all") {
            filter.department = department;
        }

        if (status && status !== "all") {
            filter.employmentStatus = status;
        }

        const employees = await Employee.find(filter)
            .populate("department", "name")
            .populate("user", "role isActive")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: employees.length,
            employees
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 3. GET LOGGED-IN EMPLOYEE'S OWN PROFILE
const getMyProfile = async (req, res) => {
    try {
        const employee = await Employee.findOne({
            $or: [{ user: req.user._id }, { email: req.user.email }]
        }).populate("department", "name description");

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "No employee profile linked to your account yet"
            });
        }

        res.status(200).json({
            success: true,
            employee
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 4. GET ONE EMPLOYEE BY ID
const getEmployeeById = async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id)
            .populate({
                path: "department",
                select: "name description manager",
                populate: { path: "manager", select: "firstName lastName employeeId" }
            })
            .populate("user", "role isActive");

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        // Allow employee role to inspect only their own profile
        if (
            req.user.role === "employee" &&
            employee.user?._id?.toString() !== req.user._id.toString() &&
            employee.email !== req.user.email
        ) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission"
            });
        }

        res.status(200).json({
            success: true,
            employee
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 5. UPDATE EMPLOYEE (including department, designation, status, salary)
const updateEmployee = async (req, res) => {
    try {
        const payload = sanitizeEmployeePayload(req.body);

        const employee = await Employee.findByIdAndUpdate(
            req.params.id,
            payload,
            { new: true, runValidators: true }
        ).populate("department", "name");

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Employee updated successfully",
            employee
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 6. TOGGLE ACTIVE / INACTIVE STATUS
const toggleEmployeeStatus = async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        const nextStatus = req.body.employmentStatus
            || (employee.employmentStatus === "active" ? "inactive" : "active");

        employee.employmentStatus = nextStatus;
        await employee.save();

        const populated = await Employee.findById(employee._id).populate("department", "name");

        res.status(200).json({
            success: true,
            message: `Employee marked as ${nextStatus}`,
            employee: populated
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 7. DEFINE / UPDATE EMPLOYEE SALARY STRUCTURE
const updateEmployeeSalary = async (req, res) => {
    try {
        const { basicSalary, allowances, deductions } = req.body;

        const employee = await Employee.findByIdAndUpdate(
            req.params.id,
            {
                salaryStructure: {
                    basicSalary: Number(basicSalary) || 0,
                    allowances: Number(allowances) || 0,
                    deductions: Number(deductions) || 0
                }
            },
            { new: true, runValidators: true }
        ).populate("department", "name");

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Salary structure updated successfully",
            employee
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// 8. DELETE EMPLOYEE
const deleteEmployee = async (req, res) => {
    try {
        const employee = await Employee.findByIdAndDelete(req.params.id);

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Employee deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    addEmployee,
    getEmployees,
    getMyProfile,
    getEmployeeById,
    updateEmployee,
    toggleEmployeeStatus,
    updateEmployeeSalary,
    deleteEmployee
};
