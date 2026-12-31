const Attendance = require("../models/attendance");
const Employee = require("../models/employee");

const normalizeUTCDate = (input) => {
    const d = input ? new Date(input) : new Date();
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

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

// CHECK IN (EMPLOYEE SELF)
const checkIn = async (req, res) => {
    try {
        const employee = await resolveEmployeeForUser(req.user);
        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "No employee profile linked to your account"
            });
        }

        const today = normalizeUTCDate();
        const existing = await Attendance.findOne({ employee: employee._id, date: today });

        if (existing && existing.checkIn) {
            return res.status(400).json({
                success: false,
                message: "Already checked in today"
            });
        }

        const record = await Attendance.findOneAndUpdate(
            { employee: employee._id, date: today },
            {
                $set: {
                    status: "present",
                    checkIn: new Date()
                }
            },
            { new: true, upsert: true }
        ).populate("employee", "firstName lastName employeeId");

        res.status(200).json({
            success: true,
            message: "Checked in successfully",
            attendance: record
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// CHECK OUT (EMPLOYEE SELF)
const checkOut = async (req, res) => {
    try {
        const employee = await resolveEmployeeForUser(req.user);
        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "No employee profile linked to your account"
            });
        }

        const today = normalizeUTCDate();
        const record = await Attendance.findOne({ employee: employee._id, date: today });

        if (!record || !record.checkIn) {
            return res.status(400).json({
                success: false,
                message: "Please check in first"
            });
        }

        record.checkOut = new Date();
        await record.save();

        const populated = await Attendance.findById(record._id)
            .populate("employee", "firstName lastName employeeId");

        res.status(200).json({
            success: true,
            message: "Checked out successfully",
            attendance: populated
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// MARK ATTENDANCE (ADMIN / HR)
const markAttendance = async (req, res) => {
    try {
        const { employeeId, date, status, remarks } = req.body;

        if (!employeeId || !status) {
            return res.status(400).json({
                success: false,
                message: "Employee and status are required"
            });
        }

        const targetDate = normalizeUTCDate(date);

        const record = await Attendance.findOneAndUpdate(
            { employee: employeeId, date: targetDate },
            {
                $set: {
                    status,
                    remarks: remarks || "",
                    ...(status === "present" ? { checkIn: new Date() } : {})
                }
            },
            { new: true, upsert: true, runValidators: true }
        ).populate({
            path: "employee",
            select: "firstName lastName employeeId department",
            populate: { path: "department", select: "name" }
        });

        res.status(200).json({
            success: true,
            message: "Attendance saved",
            attendance: record
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET ATTENDANCE RECORDS
const getAttendance = async (req, res) => {
    try {
        const { date, month, year, status, employee: employeeFilter } = req.query;
        const filter = {};

        if (date) {
            filter.date = normalizeUTCDate(date);
        } else if (month && year) {
            const m = Number(month) - 1;
            const y = Number(year);
            filter.date = {
                $gte: new Date(Date.UTC(y, m, 1)),
                $lt: new Date(Date.UTC(y, m + 1, 1))
            };
        }

        if (status && status !== "all") {
            filter.status = status;
        }

        if (["admin", "hr"].includes(req.user.role)) {
            if (employeeFilter && employeeFilter !== "all") {
                filter.employee = employeeFilter;
            }
        } else {
            const employee = await resolveEmployeeForUser(req.user);
            if (!employee) {
                return res.status(200).json({ success: true, count: 0, records: [] });
            }
            filter.employee = employee._id;
        }

        const records = await Attendance.find(filter)
            .populate({
                path: "employee",
                select: "firstName lastName employeeId department",
                populate: { path: "department", select: "name" }
            })
            .sort({ date: -1, createdAt: -1 });

        res.status(200).json({
            success: true,
            count: records.length,
            records
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    checkIn,
    checkOut,
    markAttendance,
    getAttendance
};
