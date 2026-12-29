const mongoose = require("mongoose");
const Student = require("../models/Student");
const Report = require("../models/Report");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

async function findOtherStudent(req, id) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new ApiError(400, "Invalid student id.");
  if (String(id) === String(req.user._id)) throw new ApiError(400, "You cannot do this to your own account.");
  const student = await Student.findOne({ _id: id, role: "student" });
  if (!student) throw new ApiError(404, "Student not found.");
  return student;
}

const createReport = asyncHandler(async (req, res) => {
  const { reportedId, reason, details = "" } = req.body;
  if (!Report.REASONS.includes(reason)) throw new ApiError(400, "Please choose a valid reason.");
  if (typeof details !== "string" || details.length > 500) {
    throw new ApiError(400, "Details must be 500 characters or fewer.");
  }
  await findOtherStudent(req, reportedId);
  const existing = await Report.findOne({ reporterId: req.user._id, reportedId, status: "Open" });
  if (existing) throw new ApiError(409, "You already have an open report for this student.");
  await Report.create({ reporterId: req.user._id, reportedId, reason, details });
  res.status(201).json({ success: true, message: "Report submitted. An admin will review it." });
});

const blockStudent = asyncHandler(async (req, res) => {
  const student = await findOtherStudent(req, req.params.id);
  await Student.updateOne({ _id: req.user._id }, { $addToSet: { blockedUsers: student._id } });
  res.json({ success: true, message: "Student blocked." });
});

const unblockStudent = asyncHandler(async (req, res) => {
  await Student.updateOne({ _id: req.user._id }, { $pull: { blockedUsers: req.params.id } });
  res.json({ success: true, message: "Student unblocked." });
});

const getBlocked = asyncHandler(async (req, res) => {
  const me = await Student.findById(req.user._id)
    .select("+blockedUsers")
    .populate("blockedUsers", "fullName department");
  res.json({ success: true, blocked: me.blockedUsers });
});

module.exports = { createReport, blockStudent, unblockStudent, getBlocked };
