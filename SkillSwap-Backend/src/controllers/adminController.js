const Student = require("../models/Student");
const Skill = require("../models/Skill");
const SkillRequest = require("../models/SkillRequest");
const Session = require("../models/Session");
const Review = require("../models/Review");
const Message = require("../models/Message");
const AdminActivity = require("../models/AdminActivity");
const Report = require("../models/Report");
const Ticket = require("../models/Ticket");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const dashboard = asyncHandler(async (_req, res) => {
  const [students, skills, requests, sessions, reviews, recentStudents] = await Promise.all([
    Student.countDocuments({ role: "student" }), Skill.countDocuments(),
    SkillRequest.countDocuments(), Session.countDocuments(), Review.countDocuments(),
    Student.find({ role: "student" }).select("fullName email department university createdAt").sort({ createdAt: -1 }).limit(8),
  ]);
  const [recentSkills, recentRequests, recentSessions, adminActivities] = await Promise.all([
    Skill.find().populate("studentId", "fullName email").sort({ createdAt: -1 }).limit(6),
    SkillRequest.find().populate("senderId receiverId", "fullName email").sort({ createdAt: -1 }).limit(6),
    Session.find().populate("studentId otherStudentId", "fullName email").sort({ createdAt: -1 }).limit(6),
    AdminActivity.find().populate("adminId", "fullName email").sort({ createdAt: -1 }).limit(20),
  ]);
  res.json({ success: true, stats: { students, skills, requests, sessions, reviews }, recentStudents, recentSkills, recentRequests, recentSessions, adminActivities });
});
const listStudents = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 100);
  const filter = { role: "student" };
  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [{ fullName: new RegExp(safe, "i") }, { email: new RegExp(safe, "i") }];
  }
  const students = await Student.find(filter).select("fullName email department university createdAt").sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, students });
});
const removeStudent = asyncHandler(async (req, res) => {
  if (req.params.id === String(req.user._id)) throw new ApiError(400, "You cannot delete your own account.");
  const student = await Student.findOne({ _id: req.params.id, role: "student" });
  if (!student) throw new ApiError(404, "Student not found.");
  const studentId = student._id;
  // Remove dependent records before removing the account to avoid orphaned references.
  await Promise.all([
    Skill.deleteMany({ studentId }),
    SkillRequest.deleteMany({ $or: [{ senderId: studentId }, { receiverId: studentId }] }),
    Session.deleteMany({ $or: [{ studentId }, { otherStudentId: studentId }] }),
    Review.deleteMany({ $or: [{ reviewerId: studentId }, { reviewedStudentId: studentId }] }),
    Message.deleteMany({ $or: [{ senderId: studentId }, { receiverId: studentId }] }),
    Report.deleteMany({ $or: [{ reporterId: studentId }, { reportedId: studentId }] }),
    Student.updateMany({ blockedUsers: studentId }, { $pull: { blockedUsers: studentId } }),
  ]);
  await student.deleteOne();
  await AdminActivity.create({ adminId: req.user._id, action: "Deleted student", targetType: "student", targetId: String(studentId), summary: `Deleted student account: ${student.fullName} (${student.email})` });
  res.json({ success: true, message: "Student account and related records deleted." });
});
const listSkills = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 100);
  const filter = q ? { skillName: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") } : {};
  const skills = await Skill.find(filter).populate("studentId", "fullName email").sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, skills });
});

const removeSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) throw new ApiError(404, "Skill not found.");
  const ownerId = skill.studentId;
  await skill.deleteOne();
  await AdminActivity.create({ adminId: req.user._id, action: "Removed skill", targetType: "skill", targetId: String(skill._id), summary: `Removed skill: ${skill.skillName}` });
  const remaining = await Skill.find({ studentId: ownerId }).select("skillName").lean();
  await Student.findByIdAndUpdate(ownerId, { skillsOffered: [...new Set(remaining.map((item) => item.skillName.trim()))] });
  res.json({ success: true, message: "Skill removed." });
});

const removeRequest = asyncHandler(async (req, res) => {
  const request = await SkillRequest.findByIdAndDelete(req.params.id);
  if (!request) throw new ApiError(404, "Request not found.");
  await AdminActivity.create({ adminId: req.user._id, action: "Removed request", targetType: "request", targetId: String(request._id), summary: `Removed request for: ${request.requestedSkill}` });
  res.json({ success: true, message: "Request removed." });
});

const listRequests = asyncHandler(async (req, res) => {
  const status = String(req.query.status || "").trim();
  const filter = {};
  if (["Pending", "Accepted", "Rejected"].includes(status)) filter.status = status;
  const requests = await SkillRequest.find(filter)
    .populate("senderId receiverId", "fullName email")
    .sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, requests });
});

const listReports = asyncHandler(async (_req, res) => {
  const reports = await Report.find()
    .populate("reporterId reportedId", "fullName email")
    .sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, reports });
});

const updateReport = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["Resolved", "Dismissed"].includes(status)) throw new ApiError(400, "Status must be Resolved or Dismissed.");
  const report = await Report.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!report) throw new ApiError(404, "Report not found.");
  await AdminActivity.create({ adminId: req.user._id, action: `${status} report`, targetType: "report", targetId: String(report._id), summary: `${status} a report for: ${report.reason}` });
  res.json({ success: true, message: `Report ${status.toLowerCase()}.` });
});

const listTickets = asyncHandler(async (_req, res) => {
  const tickets = await Ticket.find().sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, tickets });
});

const closeTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findByIdAndUpdate(req.params.id, { status: "Closed" }, { new: true });
  if (!ticket) throw new ApiError(404, "Message not found.");
  res.json({ success: true, message: "Marked as closed." });
});

module.exports = { listTickets, closeTicket, listReports, updateReport, dashboard, listStudents, removeStudent, listSkills, removeSkill, listRequests, removeRequest };
