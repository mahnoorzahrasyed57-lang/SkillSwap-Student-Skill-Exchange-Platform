const ApiError = require("../utils/ApiError");

/** Accounts created before email verification have no flag and stay allowed. Must run after `protect`. */
function requireVerified(req, _res, next) {
  if (req.user?.isVerified === false) {
    return next(new ApiError(403, "Please verify your email first. Open your Profile page."));
  }
  next();
}

module.exports = { requireVerified };
