
const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema({
    employeeId: {
        type: String,
        required: true,
        unique: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    firstName: {
        type: String,
        required: true
    },
    lastName: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },
    phone: String,
    address: String,
    dateOfBirth: Date,
    joiningDate: Date,
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Department"
    },
    designation: String,
    employmentStatus: {
        type: String,
        enum: ["active", "inactive"],
        default: "active"
    },
    salaryStructure: {
        basicSalary: {
            type: Number,
            default: 0
        },
        allowances: {
            type: Number,
            default: 0
        },
        deductions: {
            type: Number,
            default: 0
        }
    },
    leaveBalance: {
        annual: {
            type: Number,
            default: 12
        },
        sick: {
            type: Number,
            default: 10
        },
        casual: {
            type: Number,
            default: 7
        }
    }
}, {
    timestamps: true
});

module.exports = mongoose.model("Employee", employeeSchema);
