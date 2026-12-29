const mongoose = require("mongoose");

const REASONS = ["Spam", "Harassment", "Inappropriate content", "Fake profile", "Other"];
const STATUSES = ["Open", "Resolved", "Dismissed"];

const reportSchema = new mongoose.Schema(
  {
    reporterId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    reportedId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    reason: { type: String, enum: REASONS, required: true },
    details: { type: String, default: "", trim: true, maxlength: 500 },
    status: { type: String, enum: STATUSES, default: "Open", index: true },
  },
  { timestamps: true },
);

const Report = mongoose.model("Report", reportSchema);
Report.REASONS = REASONS;
Report.STATUSES = STATUSES;

module.exports = Report;
