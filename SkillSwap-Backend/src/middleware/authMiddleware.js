const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { env } = require("../config/env");

/**
 * Verify JWT bearer token and attach authenticated student to req.user.
 */
const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Not authorized. Authentication token missing.");
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    throw new ApiError(401, "Not authorized. Invalid token format.");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, "Not authorized. Token is invalid or expired.");
  }

  const student = await Student.findById(decoded.id).select("-password");
  if (!student) {
    throw new ApiError(401, "Not authorized. Student account no longer exists.");
  }

  req.user = student;
  next();
});

/**
 * Attach req.user when a valid Bearer token is present, without blocking anonymous requests.
 */
const optionalAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next();
  }

  const token = authHeader.split(" ")[1];
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const student = await Student.findById(decoded.id).select("-password");
    if (student) {
      req.user = student;
    }
  } catch {
    // Ignore invalid optional tokens on public endpoints
  }

  next();
});

const requireStudent = (req, _res, next) => {
  if (!req.user || req.user.role !== "student") {
    return next(new ApiError(403, "Student access only."));
  }
  return next();
};

const requireAdmin = (req, _res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return next(new ApiError(403, "Admin access only."));
  }
  return next();
};

module.exports = { protect, optionalAuth, requireAdmin, requireStudent };
