const mongoose = require("mongoose");

const adminActivitySchema = new mongoose.Schema({
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
  action: { type: String, required: true, trim: true, maxlength: 80 },
  targetType: { type: String, enum: ["student", "skill", "request", "report"], required: true },
  targetId: { type: String, required: true },
  summary: { type: String, required: true, trim: true, maxlength: 240 },
}, { timestamps: true });

module.exports = mongoose.model("AdminActivity", adminActivitySchema);
