const Payroll = require("../models/payroll");
const Employee = require("../models/employee");

// GENERATE MONTHLY PAYROLL (ADMIN / HR)
const generatePayroll = async (req, res) => {
    try {
        const { month, year, employeeId } = req.body;

        const m = Number(month);
        const y = Number(year);

        if (!m || m < 1 || m > 12 || !y) {
            return res.status(400).json({
                success: false,
                message: "Valid month (1-12) and year are required"
            });
        }

        const employeeFilter = { employmentStatus: "active" };
        if (employeeId && employeeId !== "all") {
            employeeFilter._id = employeeId;
        }

        const employees = await Employee.find(employeeFilter);

        if (employees.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No matching active employees found"
            });
        }

        let createdCount = 0;
        let skippedCount = 0;
        const createdRecords = [];

        for (const emp of employees) {
            const existing = await Payroll.findOne({
                employee: emp._id,
                month: m,
                year: y
            });

            if (existing) {
                skippedCount += 1;
                continue;
            }

            const basicSalary = Number(emp.salaryStructure?.basicSalary || 0);
            const allowances = Number(emp.salaryStructure?.allowances || 0);
            const deductions = Number(emp.salaryStructure?.deductions || 0);
            const grossSalary = basicSalary + allowances;
            const netSalary = Math.max(0, grossSalary - deductions);

            const record = await Payroll.create({
                employee: emp._id,
                month: m,
                year: y,
                basicSalary,
                allowances,
                deductions,
                grossSalary,
                netSalary
            });

            createdRecords.push(record);
            createdCount += 1;
        }

        res.status(201).json({
            success: true,
            message: `Generated ${createdCount} payroll record(s)${skippedCount ? `, skipped ${skippedCount} already generated` : ""}`,
            createdCount,
            skippedCount
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET PAYROLL HISTORY
const getPayrolls = async (req, res) => {
    try {
        const { month, year, paymentStatus, employee: employeeFilter } = req.query;
        const filter = {};

        if (month && month !== "all") filter.month = Number(month);
        if (year && year !== "all") filter.year = Number(year);
        if (paymentStatus && paymentStatus !== "all") filter.paymentStatus = paymentStatus;

        if (["admin", "hr"].includes(req.user.role)) {
            if (employeeFilter && employeeFilter !== "all") {
                filter.employee = employeeFilter;
            }
        } else {
            const emp = await Employee.findOne({
                $or: [{ user: req.user._id }, { email: req.user.email }]
            });
            if (!emp) {
                return res.status(200).json({ success: true, count: 0, payrolls: [] });
            }
            filter.employee = emp._id;
        }

        const payrolls = await Payroll.find(filter)
            .populate({
                path: "employee",
                select: "firstName lastName employeeId email designation department",
                populate: { path: "department", select: "name" }
            })
            .sort({ year: -1, month: -1, createdAt: -1 });

        res.status(200).json({
            success: true,
            count: payrolls.length,
            payrolls
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE SALARY BREAKDOWN FOR A PAYROLL RECORD
const updatePayroll = async (req, res) => {
    try {
        const payroll = await Payroll.findById(req.params.id);
        if (!payroll) {
            return res.status(404).json({
                success: false,
                message: "Payroll record not found"
            });
        }

        const basicSalary = req.body.basicSalary !== undefined
            ? Number(req.body.basicSalary)
            : payroll.basicSalary;
        const allowances = req.body.allowances !== undefined
            ? Number(req.body.allowances)
            : payroll.allowances;
        const deductions = req.body.deductions !== undefined
            ? Number(req.body.deductions)
            : payroll.deductions;

        payroll.basicSalary = basicSalary;
        payroll.allowances = allowances;
        payroll.deductions = deductions;
        payroll.grossSalary = basicSalary + allowances;
        payroll.netSalary = Math.max(0, payroll.grossSalary - deductions);

        await payroll.save();

        const populated = await Payroll.findById(payroll._id).populate({
            path: "employee",
            select: "firstName lastName employeeId email designation department",
            populate: { path: "department", select: "name" }
        });

        res.status(200).json({
            success: true,
            message: "Payroll updated successfully",
            payroll: populated
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// MARK PAYROLL AS PAID
const markPayrollPaid = async (req, res) => {
    try {
        const payroll = await Payroll.findByIdAndUpdate(
            req.params.id,
            {
                paymentStatus: "paid",
                paymentDate: new Date()
            },
            { new: true }
        ).populate({
            path: "employee",
            select: "firstName lastName employeeId email designation department",
            populate: { path: "department", select: "name" }
        });

        if (!payroll) {
            return res.status(404).json({
                success: false,
                message: "Payroll record not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Payroll marked as paid",
            payroll
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    generatePayroll,
    getPayrolls,
    updatePayroll,
    markPayrollPaid
};
