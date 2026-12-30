const Student = require("../models/Student");
const Skill = require("../models/Skill");
const SkillRequest = require("../models/SkillRequest");
const Session = require("../models/Session");
const Review = require("../models/Review");
const Message = require("../models/Message");
const AdminActivity = require("../models/AdminActivity");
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

module.exports = { dashboard, listStudents, removeStudent, listSkills, removeSkill, listRequests, removeRequest };
