const crypto = require("crypto");
const express = require("express");
const rateLimit = require("express-rate-limit");
const Student = require("../models/Student");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
const hash = (token) => crypto.createHash("sha256").update(token).digest("hex");

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: { success: false, message: "Too many verification requests. Please try again after 15 minutes." },
});

// Create a 24-hour link. Email it through Resend, or return it during local development.
router.post(
  "/send",
  limiter,
  protect,
  asyncHandler(async (req, res) => {
    if (req.user.isVerified !== false) {
      return res.json({ success: true, message: "Your email is already verified." });
    }
    const hasEmailProvider = Boolean(process.env.RESEND_API_KEY && process.env.SMTP_FROM);
    if (process.env.NODE_ENV === "production" && !hasEmailProvider) {
      throw new ApiError(503, "Verification email is not configured.");
    }
    const token = crypto.randomBytes(32).toString("hex");
    await Student.updateOne(
      { _id: req.user._id },
      { verifyToken: hash(token), verifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    );
    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim().replace(/\/$/, "");
    const link = `${clientUrl}/verify-email?token=${token}`;

    if (!hasEmailProvider) {
      return res.json({ success: true, message: "Verification link created (local testing).", link });
    }
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.SMTP_FROM,
        to: [req.user.email],
        subject: "Verify your SkillSwap email",
        text: `Open this link to verify your email. It expires in 24 hours: ${link}`,
      }),
    });
    if (!response.ok) throw new ApiError(502, "Unable to send the verification email.");
    res.json({ success: true, message: "Verification email sent." });
  }),
);

router.post(
  "/confirm",
  asyncHandler(async (req, res) => {
    const { token } = req.body;
    if (typeof token !== "string" || !token) throw new ApiError(400, "Verification link is invalid.");
    const student = await Student.findOneAndUpdate(
      { verifyToken: hash(token), verifyExpires: { $gt: new Date() } },
      { isVerified: true, $unset: { verifyToken: 1, verifyExpires: 1 } },
    );
    if (!student) throw new ApiError(400, "This verification link is invalid or expired.");
    res.json({ success: true, message: "Email verified." });
  }),
);

module.exports = router;
