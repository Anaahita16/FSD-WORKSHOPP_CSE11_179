const Leave = require("../models/leave");
const Employee = require("../models/employee");

const resolveEmployeeForUser = async (user) => {
    const employee = await Employee.findOne({
        $or: [{ user: user._id }, { email: user.email }]
    });
    if (employee && !employee.user) {
        employee.user = user._id;
        await employee.save();
    }
    return employee;
};

// APPLY FOR LEAVE
const applyLeave = async (req, res) => {
    try {
        const { leaveType, startDate, endDate, reason, employeeId } = req.body;

        if (!leaveType || !startDate || !endDate || !reason) {
            return res.status(400).json({
                success: false,
                message: "Leave type, start date, end date and reason are required"
            });
        }

        let employee;
        if (employeeId && ["admin", "hr"].includes(req.user.role)) {
            employee = await Employee.findById(employeeId);
        } else {
            employee = await resolveEmployeeForUser(req.user);
        }

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "No employee profile linked to this account"
            });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);

        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
            return res.status(400).json({
                success: false,
                message: "End date must be on or after start date"
            });
        }

        const totalDays = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
        const available = employee.leaveBalance?.[leaveType] ?? 0;

        if (available < totalDays) {
            return res.status(400).json({
                success: false,
                message: `Insufficient ${leaveType} leave balance (${available} days available, ${totalDays} requested)`
            });
        }

        const leave = await Leave.create({
            employee: employee._id,
            leaveType,
            startDate: start,
            endDate: end,
            totalDays,
            reason: reason.trim()
        });

        const populated = await Leave.findById(leave._id)
            .populate({
                path: "employee",
                select: "firstName lastName employeeId department leaveBalance",
                populate: { path: "department", select: "name" }
            });

        res.status(201).json({
            success: true,
            message: "Leave request submitted successfully",
            leave: populated
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET LEAVES (all for admin/hr, own for employee)
const getLeaves = async (req, res) => {
    try {
        const { status, leaveType, employee: employeeFilter } = req.query;
        const filter = {};

        if (status && status !== "all") filter.status = status;
        if (leaveType && leaveType !== "all") filter.leaveType = leaveType;

        if (["admin", "hr"].includes(req.user.role)) {
            if (employeeFilter && employeeFilter !== "all") {
                filter.employee = employeeFilter;
            }
        } else {
            const employee = await resolveEmployeeForUser(req.user);
            if (!employee) {
                return res.status(200).json({ success: true, count: 0, leaves: [] });
            }
            filter.employee = employee._id;
        }

        const leaves = await Leave.find(filter)
            .populate({
                path: "employee",
                select: "firstName lastName employeeId email department leaveBalance",
                populate: { path: "department", select: "name" }
            })
            .populate("reviewedBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: leaves.length,
            leaves
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET LEAVE BALANCE
const getLeaveBalance = async (req, res) => {
    try {
        let employee;
        if (req.params.employeeId && ["admin", "hr"].includes(req.user.role)) {
            employee = await Employee.findById(req.params.employeeId).select("firstName lastName employeeId leaveBalance");
        } else {
            employee = await resolveEmployeeForUser(req.user);
        }

        if (!employee) {
            return res.status(200).json({
                success: true,
                leaveBalance: { annual: 0, sick: 0, casual: 0 },
                employee: null
            });
        }

        res.status(200).json({
            success: true,
            leaveBalance: employee.leaveBalance,
            employee: {
                _id: employee._id,
                employeeId: employee.employeeId,
                firstName: employee.firstName,
                lastName: employee.lastName
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// APPROVE OR REJECT LEAVE REQUEST (ADMIN / HR)
const reviewLeave = async (req, res) => {
    try {
        const { status, reviewRemarks } = req.body;

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be 'approved' or 'rejected'"
            });
        }

        const leave = await Leave.findById(req.params.id);

        if (!leave) {
            return res.status(404).json({
                success: false,
                message: "Leave request not found"
            });
        }

        if (leave.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: `Leave request has already been ${leave.status}`
            });
        }

        if (status === "approved") {
            const employee = await Employee.findById(leave.employee);
            if (!employee) {
                return res.status(404).json({
                    success: false,
                    message: "Employee not found"
                });
            }

            const currentBalance = employee.leaveBalance?.[leave.leaveType] ?? 0;
            if (currentBalance < leave.totalDays) {
                return res.status(400).json({
                    success: false,
                    message: `Employee only has ${currentBalance} ${leave.leaveType} days remaining`
                });
            }

            employee.leaveBalance[leave.leaveType] = currentBalance - leave.totalDays;
            await employee.save();
        }

        leave.status = status;
        leave.reviewRemarks = reviewRemarks || "";
        leave.reviewedBy = req.user._id;
        leave.reviewedAt = new Date();
        await leave.save();

        const populated = await Leave.findById(leave._id)
            .populate({
                path: "employee",
                select: "firstName lastName employeeId department leaveBalance",
                populate: { path: "department", select: "name" }
            })
            .populate("reviewedBy", "name email");

        res.status(200).json({
            success: true,
            message: `Leave request ${status}`,
            leave: populated
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    applyLeave,
    getLeaves,
    getLeaveBalance,
    reviewLeave
};
