const express = require("express");
const rateLimit = require("express-rate-limit");
const Ticket = require("../models/Ticket");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { requireFields, validateEmailFormat } = require("../middleware/validate");

const router = express.Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: { success: false, message: "Too many messages. Please try again after 15 minutes." },
});

router.post(
  "/",
  limiter,
  requireFields(["type", "name", "email", "subject", "message"]),
  asyncHandler(async (req, res) => {
    const { type, name, email, subject, message } = req.body;
    if (!validateEmailFormat(email)) throw new ApiError(400, "Please provide a valid email address.");
    await Ticket.create({ type, name, email, subject, message });
    res.status(201).json({ success: true, message: "Thank you. Your message has been sent." });
  }),
);

module.exports = router;
