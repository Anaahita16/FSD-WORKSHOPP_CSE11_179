const Employee = require("../models/employee");
const Department = require("../models/department");
const Attendance = require("../models/attendance");
const Leave = require("../models/leave");
const Payroll = require("../models/payroll");

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const getDashboardStats = async (req, res) => {
    try {
        const now = new Date();
        const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
        const sevenDaysAgo = new Date(todayUTC);
        sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

        const currentMonth = now.getUTCMonth() + 1;
        const currentYear = now.getUTCFullYear();

        const [
            totalEmployees,
            activeEmployees,
            inactiveEmployees,
            departments,
            deptCounts,
            todayAttendanceRows,
            trendRows,
            pendingLeavesCount,
            approvedLeavesCount,
            rejectedLeavesCount,
            recentPendingLeaves,
            currentMonthPayrolls,
            payrollHistoryAgg
        ] = await Promise.all([
            Employee.countDocuments(),
            Employee.countDocuments({ employmentStatus: "active" }),
            Employee.countDocuments({ employmentStatus: "inactive" }),
            Department.find({ isActive: true }).select("name"),
            Employee.aggregate([
                { $match: { department: { $ne: null } } },
                { $group: { _id: "$department", count: { $sum: 1 } } }
            ]),
            Attendance.aggregate([
                { $match: { date: todayUTC } },
                { $group: { _id: "$status", count: { $sum: 1 } } }
            ]),
            Attendance.aggregate([
                { $match: { date: { $gte: sevenDaysAgo, $lte: todayUTC } } },
                {
                    $group: {
                        _id: { date: "$date", status: "$status" },
                        count: { $sum: 1 }
                    }
                }
            ]),
            Leave.countDocuments({ status: "pending" }),
            Leave.countDocuments({ status: "approved" }),
            Leave.countDocuments({ status: "rejected" }),
            Leave.find({ status: "pending" })
                .populate("employee", "firstName lastName employeeId")
                .sort({ createdAt: -1 })
                .limit(5),
            Payroll.find({ month: currentMonth, year: currentYear }),
            Payroll.aggregate([
                {
                    $group: {
                        _id: { year: "$year", month: "$month" },
                        totalNet: { $sum: "$netSalary" },
                        totalGross: { $sum: "$grossSalary" },
                        count: { $sum: 1 }
                    }
                },
                { $sort: { "_id.year": -1, "_id.month": -1 } },
                { $limit: 6 }
            ])
        ]);

        // Department-wise counts
        const deptCountMap = new Map(deptCounts.map((d) => [d._id.toString(), d.count]));
        const departmentStats = departments.map((dept) => ({
            _id: dept._id,
            name: dept.name,
            count: deptCountMap.get(dept._id.toString()) || 0
        }));

        // Today's attendance breakdown
        const todayMap = new Map(todayAttendanceRows.map((r) => [r._id, r.count]));
        const presentToday = todayMap.get("present") || 0;
        const absentToday = todayMap.get("absent") || 0;
        const halfDayToday = todayMap.get("half-day") || 0;
        const leaveToday = todayMap.get("leave") || 0;

        // 7-day attendance trend chart array
        const trendMap = new Map();
        for (let i = 0; i < 7; i++) {
            const d = new Date(sevenDaysAgo);
            d.setUTCDate(sevenDaysAgo.getUTCDate() + i);
            const key = d.toISOString().slice(0, 10);
            trendMap.set(key, {
                date: key,
                label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
                present: 0,
                absent: 0,
                leave: 0
            });
        }
        for (const row of trendRows) {
            const key = new Date(row._id.date).toISOString().slice(0, 10);
            const entry = trendMap.get(key);
            if (!entry) continue;
            if (row._id.status === "present" || row._id.status === "half-day") {
                entry.present += row.count;
            } else if (row._id.status === "absent") {
                entry.absent += row.count;
            } else if (row._id.status === "leave") {
                entry.leave += row.count;
            }
        }

        // Current month payroll summary
        const currentMonthNet = currentMonthPayrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0);
        const currentMonthGross = currentMonthPayrolls.reduce((sum, p) => sum + (p.grossSalary || 0), 0);
        const paidCount = currentMonthPayrolls.filter((p) => p.paymentStatus === "paid").length;

        const monthlyPayrollTrend = [...payrollHistoryAgg]
            .reverse()
            .map((item) => ({
                label: `${MONTH_NAMES[(item._id.month - 1) % 12]} ${item._id.year}`,
                month: item._id.month,
                year: item._id.year,
                totalNet: item.totalNet,
                totalGross: item.totalGross,
                count: item.count
            }));

        res.status(200).json({
            success: true,
            stats: {
                employees: {
                    total: totalEmployees,
                    active: activeEmployees,
                    inactive: inactiveEmployees
                },
                departments: departmentStats,
                attendanceToday: {
                    present: presentToday,
                    absent: absentToday,
                    halfDay: halfDayToday,
                    onLeave: leaveToday
                },
                attendanceTrend: Array.from(trendMap.values()),
                leaves: {
                    pending: pendingLeavesCount,
                    approved: approvedLeavesCount,
                    rejected: rejectedLeavesCount,
                    recentPending: recentPendingLeaves
                },
                payroll: {
                    month: currentMonth,
                    year: currentYear,
                    monthLabel: `${MONTH_NAMES[currentMonth - 1]} ${currentYear}`,
                    totalNet: currentMonthNet,
                    totalGross: currentMonthGross,
                    recordsCount: currentMonthPayrolls.length,
                    paidCount,
                    pendingCount: currentMonthPayrolls.length - paidCount,
                    monthlyTrend: monthlyPayrollTrend
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = { getDashboardStats };
