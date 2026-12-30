const express = require("express");
const { signup, login, getMe, forgotPassword, resetPassword } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { requireFields } = require("../middleware/validate");
const { blockProfanity } = require("../middleware/profanityFilter");
const { loginLimiter, signupLimiter, passwordResetLimiter } = require("../middleware/rateLimiters");

const router = express.Router();

router.post(
  "/signup",
  signupLimiter,
  requireFields(["fullName", "email", "password"]),
  blockProfanity(["fullName", "bio", "department", "university", "skillsOffered", "skillsInterestedIn"]),
  signup,
);
router.post("/login", loginLimiter, requireFields(["email", "password"]), login);
router.post("/forgot-password", passwordResetLimiter, requireFields(["email"]), forgotPassword);
router.post("/reset-password", passwordResetLimiter, requireFields(["token", "password"]), resetPassword);
router.get("/me", protect, getMe);

module.exports = router;
