const Student = require("../models/Student");
const Skill = require("../models/Skill");
const Review = require("../models/Review");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const generateToken = require("../utils/generateToken");
const { validateEmailFormat } = require("../middleware/validate");
const crypto = require("crypto");

/**
 * POST /api/auth/signup
 * Register a new student account.
 */
const signup = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    password,
    bio,
    profilePicture,
    department,
    university,
    skillsOffered,
    skillsInterestedIn,
  } = req.body;

  if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.trim().length > 100) {
    throw new ApiError(400, "Full name must be between 2 and 100 characters.");
  }
  if (!validateEmailFormat(email)) {
    throw new ApiError(400, "Please provide a valid email address.");
  }

  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new ApiError(400, "Password must be at least 8 characters long.");
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existingStudent = await Student.findOne({ email: normalizedEmail });
  if (existingStudent) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const student = await Student.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    password,
    isVerified: false,
    bio: typeof bio === "string" ? bio.trim() : "",
    profilePicture:
      typeof profilePicture === "string" ? profilePicture.trim() : "",
    department: typeof department === "string" ? department.trim() : "",
    university: typeof university === "string" ? university.trim() : "",
    skillsOffered: Array.isArray(skillsOffered) ? skillsOffered : [],
    skillsInterestedIn: Array.isArray(skillsInterestedIn)
      ? skillsInterestedIn
      : [],
  });

  const token = generateToken(student._id);

  res.status(201).json({
    success: true,
    message: "Student account created successfully.",
    token,
    student: student.toJSON(),
  });
});

/**
 * POST /api/auth/login
 * Authenticate student using email and password.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!validateEmailFormat(email)) {
    throw new ApiError(400, "Please provide a valid email address.");
  }

  const normalizedEmail = email.toLowerCase().trim();
  const student = await Student.findOne({ email: normalizedEmail }).select(
    "+password",
  );

  if (!student) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const isMatch = await student.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const token = generateToken(student._id);

  res.status(200).json({
    success: true,
    message: "Login successful.",
    token,
    student: student.toJSON(),
  });
});

/**
 * GET /api/auth/me
 * Return currently authenticated student profile and stats.
 */
const getMe = asyncHandler(async (req, res) => {
  const [skills, reviewStats] = await Promise.all([
    Skill.find({ studentId: req.user._id }).sort({ createdAt: -1 }),
    Review.aggregate([
      { $match: { reviewedStudentId: req.user._id } },
      {
        $group: {
          _id: "$reviewedStudentId",
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
  ]);

  const stats = reviewStats[0] || { averageRating: 0, totalReviews: 0 };

  res.status(200).json({
    success: true,
    student: {
      ...req.user.toJSON(),
      skills,
      averageRating: Number((stats.averageRating || 0).toFixed(1)),
      totalReviews: stats.totalReviews || 0,
    },
  });
});


/** Create a short-lived reset token and deliver the reset link through Resend in production. */
const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "").toLowerCase().trim();
  if (!validateEmailFormat(email)) throw new ApiError(400, "Please provide a valid email address.");
  const hasEmailProvider = Boolean(process.env.RESEND_API_KEY && process.env.SMTP_FROM);
  if (process.env.NODE_ENV === "production" && !hasEmailProvider) {
    throw new ApiError(503, "Password reset email is not configured. Please contact the platform administrator.");
  }
  const student = await Student.findOne({ email }).select("+resetPasswordToken +resetPasswordExpires");
  const response = { success: true, message: "If the account exists, password reset instructions have been sent." };
  if (student) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    student.resetPasswordToken = crypto.createHash("sha256").update(rawToken).digest("hex");
    student.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await student.save();
    if (hasEmailProvider) {
      const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim().replace(/\/$/, "");
      const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;
      try {
        const emailResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: process.env.SMTP_FROM,
            to: [student.email],
            subject: "Reset your SkillSwap password",
            text: `Use this link to reset your SkillSwap password. It expires in 15 minutes: ${resetUrl}`,
            html: `<p>We received a request to reset your SkillSwap password.</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires in 15 minutes. If you did not request this, you can ignore this email.</p>`,
          }),
        });
        if (!emailResponse.ok) throw new Error(`Email provider returned ${emailResponse.status}`);
      } catch (_error) {
        student.resetPasswordToken = undefined;
        student.resetPasswordExpires = undefined;
        await student.save();
        throw new ApiError(502, "Unable to send the password reset email. Please try again later.");
      }
    } else if (process.env.NODE_ENV !== "production") {
      response.resetToken = rawToken;
    }
  }
  res.status(200).json(response);
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (typeof token !== "string" || typeof password !== "string" || password.length < 8) {
    throw new ApiError(400, "A valid reset token and password of at least 8 characters are required.");
  }
  const hashed = crypto.createHash("sha256").update(token).digest("hex");
  const student = await Student.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: new Date() },
  }).select("+password +resetPasswordToken +resetPasswordExpires");
  if (!student) throw new ApiError(400, "This password reset link is invalid or expired.");
  student.password = password;
  student.resetPasswordToken = undefined;
  student.resetPasswordExpires = undefined;
  await student.save();
  res.status(200).json({ success: true, message: "Password updated. You can now login." });
});

module.exports = { signup, login, getMe, forgotPassword, resetPassword };
