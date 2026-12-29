const mongoose = require("mongoose");
const Student = require("../models/Student");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

/**
 * Stop an action when either of the two students has blocked the other.
 * Must run after `protect`.
 * @param {string} field name of the body field holding the other student's id
 */
function blockGuard(field) {
  return asyncHandler(async (req, _res, next) => {
    const otherId = req.body?.[field];
    if (mongoose.Types.ObjectId.isValid(otherId)) {
      const blocked = await Student.exists({
        $or: [
          { _id: req.user._id, blockedUsers: otherId },
          { _id: otherId, blockedUsers: req.user._id },
        ],
      });
      if (blocked) throw new ApiError(403, "You cannot contact this student.");
    }
    next();
  });
}

module.exports = { blockGuard };
