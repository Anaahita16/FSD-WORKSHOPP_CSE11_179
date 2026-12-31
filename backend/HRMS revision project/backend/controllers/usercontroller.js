const bcrypt = require("bcryptjs");
const User = require("../models/user");
const Employee = require("../models/employee");

// GET ALL USERS (ADMIN / HR)
const getUsers = async (req, res) => {
    try {
        const users = await User.find().select("-password").sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            count: users.length,
            users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// CREATE USER BY ADMIN
const createUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Name, email, and password (min 8 chars) are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existing = await User.findOne({ email: normalizedEmail });

        if (existing) {
            return res.status(400).json({
                success: false,
                message: "Email already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: ["admin", "hr", "employee"].includes(role) ? role : "employee"
        });

        await Employee.findOneAndUpdate(
            { email: normalizedEmail, $or: [{ user: { $exists: false } }, { user: null }] },
            { user: user._id }
        );

        res.status(201).json({
            success: true,
            message: "User created successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE USER ROLE OR STATUS (ADMIN)
const updateUser = async (req, res) => {
    try {
        const { role, isActive, name } = req.body;
        const updates = {};

        if (name !== undefined) updates.name = name.trim();
        if (role !== undefined && ["admin", "hr", "employee"].includes(role)) updates.role = role;
        if (isActive !== undefined) updates.isActive = Boolean(isActive);

        const user = await User.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "User updated successfully",
            user
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    getUsers,
    createUser,
    updateUser
};
