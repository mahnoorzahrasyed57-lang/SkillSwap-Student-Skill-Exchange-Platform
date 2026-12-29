const rateLimit = require("express-rate-limit");

const FIFTEEN_MINUTES = 15 * 60 * 1000;

function createLimiter(limit, message, options = {}) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message },
    ...options,
  });
}

// Only failed logins count towards the limit.
const loginLimiter = createLimiter(
  5,
  "Too many failed login attempts. Please try again after 15 minutes.",
  { skipSuccessfulRequests: true },
);

const signupLimiter = createLimiter(10, "Too many signup attempts. Please try again after 15 minutes.");

const passwordResetLimiter = createLimiter(5, "Too many password reset attempts. Please try again after 15 minutes.");

module.exports = { loginLimiter, signupLimiter, passwordResetLimiter };
