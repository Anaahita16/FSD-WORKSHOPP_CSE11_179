const express = require("express");
const router = express.Router();

const { getUsers, createUser, updateUser } = require("../controllers/usercontroller");
const { protect, authorize } = require("../middleware/authmiddleware");

router.get("/", protect, authorize("admin", "hr"), getUsers);
router.post("/", protect, authorize("admin"), createUser);
router.patch("/:id", protect, authorize("admin"), updateUser);

module.exports = router;
