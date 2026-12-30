const express = require("express");
const { signup, login, getMe, forgotPassword, resetPassword } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { requireFields } = require("../middleware/validate");

const router = express.Router();

router.post(
  "/signup",
  requireFields(["fullName", "email", "password"]),
  signup,
);
router.post("/login", requireFields(["email", "password"]), login);
router.post("/forgot-password", requireFields(["email"]), forgotPassword);
router.post("/reset-password", requireFields(["token", "password"]), resetPassword);
router.get("/me", protect, getMe);

module.exports = router;
