const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");

/**
 * Middleware factory to validate that a route parameter is a valid MongoDB ObjectId.
 * @param {string} paramName
 */
function validateObjectId(paramName = "id") {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new ApiError(400, `Invalid ${paramName} format.`));
    }
    next();
  };
}

/**
 * Validate required string fields in req.body.
 * @param {string[]} fields
 */
function requireFields(fields) {
  return (req, _res, next) => {
    const missing = fields.filter((field) => {
      const val = req.body?.[field];
      if (val === undefined || val === null) return true;
      if (typeof val === "string" && val.trim() === "") return true;
      return false;
    });

    if (missing.length > 0) {
      return next(
        new ApiError(
          400,
          `Missing required field(s): ${missing.join(", ")}.`,
          { missingFields: missing },
        ),
      );
    }
    next();
  };
}

/**
 * Validate email format when email is provided.
 */
function validateEmailFormat(email) {
  return typeof email === "string" && /^\S+@\S+\.\S+$/.test(email.trim());
}

module.exports = {
  validateObjectId,
  requireFields,
  validateEmailFormat,
};
