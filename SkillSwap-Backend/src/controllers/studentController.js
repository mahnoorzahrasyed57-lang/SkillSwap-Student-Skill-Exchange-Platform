const Student = require("../models/Student");
const Skill = require("../models/Skill");
const SkillRequest = require("../models/SkillRequest");
const Session = require("../models/Session");
const Message = require("../models/Message");
const Review = require("../models/Review");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { validateEmailFormat } = require("../middleware/validate");

/**
 * Calculate profile completion percentage from filled fields.
 */
function calculateProfileCompletion(student, skillCount) {
  const checks = [
    Boolean(student.fullName && student.fullName.trim()),
    Boolean(student.email && student.email.trim()),
    Boolean(student.bio && student.bio.trim()),
    Boolean(student.department && student.department.trim()),
    Boolean(student.university && student.university.trim()),
    skillCount > 0 || (student.skillsOffered && student.skillsOffered.length > 0),
    Boolean(student.skillsInterestedIn && student.skillsInterestedIn.length > 0),
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

/**
 * Deduplicate and trim an array of non-empty strings.
 */
function normalizeStringArray(items) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const result = [];

  for (const item of items) {
    if (typeof item !== "string") continue;
    const cleaned = item.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }
  return result;
}

/**
 * GET /api/students
 * Fetch registered students with search and category filters.
 */
const getStudents = asyncHandler(async (req, res) => {
  const { search = "", category = "", excludeSelf = "false" } = req.query;

  const studentQuery = {};
  if (excludeSelf === "true" && req.user) {
    studentQuery._id = { $ne: req.user._id };
  }

  const students = await Student.find(studentQuery)
    .select("-email -password -__v")
    .sort({ createdAt: -1 })
    .lean();

  const studentIds = students.map((s) => s._id);

  const [allSkills, reviewStats] = await Promise.all([
    Skill.find({ studentId: { $in: studentIds } }).lean(),
    Review.aggregate([
      { $match: { reviewedStudentId: { $in: studentIds } } },
      {
        $group: {
          _id: "$reviewedStudentId",
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
  ]);

  const skillsByStudent = new Map();
  for (const skill of allSkills) {
    const key = skill.studentId.toString();
    if (!skillsByStudent.has(key)) skillsByStudent.set(key, []);
    skillsByStudent.get(key).push(skill);
  }

  const ratingByStudent = new Map();
  for (const stat of reviewStats) {
    ratingByStudent.set(stat._id.toString(), {
      averageRating: Number((stat.averageRating || 0).toFixed(1)),
      totalReviews: stat.totalReviews || 0,
    });
  }

  const searchLower = String(search).trim().toLowerCase();
  const categoryLower = String(category).trim().toLowerCase();

  let enriched = students.map((student) => {
    const sid = student._id.toString();
    const skillDocs = skillsByStudent.get(sid) || [];
    const skillNames = skillDocs.map((s) => s.skillName);
    const mergedTeachingSkills = normalizeStringArray([
      ...skillNames,
      ...(student.skillsOffered || []),
    ]);
    const categories = normalizeStringArray(
      skillDocs.map((s) => s.category || "Development"),
    );
    const rating = ratingByStudent.get(sid) || {
      averageRating: 0,
      totalReviews: 0,
    };

    return {
      ...student,
      skillsOffered: mergedTeachingSkills,
      skills: skillDocs,
      categories,
      averageRating: rating.averageRating,
      totalReviews: rating.totalReviews,
    };
  });

  if (searchLower) {
    enriched = enriched.filter((student) => {
      return (
        student.fullName.toLowerCase().includes(searchLower) ||
        (student.department || "").toLowerCase().includes(searchLower) ||
        (student.university || "").toLowerCase().includes(searchLower) ||
        (student.bio || "").toLowerCase().includes(searchLower) ||
        student.skillsOffered.some((s) =>
          s.toLowerCase().includes(searchLower),
        ) ||
        (student.skillsInterestedIn || []).some((s) =>
          s.toLowerCase().includes(searchLower),
        )
      );
    });
  }

  if (categoryLower && categoryLower !== "all skills" && categoryLower !== "all") {
    enriched = enriched.filter((student) =>
      student.categories.some((cat) => cat.toLowerCase() === categoryLower),
    );
  }

  res.status(200).json({
    success: true,
    count: enriched.length,
    students: enriched,
  });
});

/**
 * GET /api/students/dashboard
 * Return real database statistics and recent activities for logged-in student.
 */
const getDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [
    mySkills,
    pendingRequestsCount,
    sessions,
    receivedReviews,
    recentRequests,
    recentMessages,
  ] = await Promise.all([
    Skill.find({ studentId: userId }).sort({ createdAt: -1 }).lean(),
    SkillRequest.countDocuments({ receiverId: userId, status: "Pending" }),
    Session.find({
      $or: [{ studentId: userId }, { otherStudentId: userId }],
    })
      .populate("studentId", "fullName department")
      .populate("otherStudentId", "fullName department")
      .sort({ date: 1, time: 1 })
      .lean(),
    Review.find({ reviewedStudentId: userId })
      .populate("reviewerId", "fullName")
      .sort({ createdAt: -1 })
      .lean(),
    SkillRequest.find({
      $or: [{ senderId: userId }, { receiverId: userId }],
    })
      .populate("senderId", "fullName")
      .populate("receiverId", "fullName")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Message.find({
      $or: [{ senderId: userId }, { receiverId: userId }],
    })
      .populate("senderId", "fullName")
      .populate("receiverId", "fullName")
      .sort({ timestamp: -1 })
      .limit(5)
      .lean(),
  ]);

  const upcomingSessions = sessions.filter(
    (s) => s.status === "Pending" || s.status === "Accepted",
  );

  const totalSkills =
    mySkills.length > 0
      ? mySkills.length
      : (req.user.skillsOffered || []).length;

  const averageRating =
    receivedReviews.length > 0
      ? Number(
          (
            receivedReviews.reduce((sum, r) => sum + r.rating, 0) /
            receivedReviews.length
          ).toFixed(1),
        )
      : 0;

  const recentActivities = [];

  for (const reqItem of recentRequests) {
    const isIncoming =
      reqItem.receiverId?._id?.toString() === userId.toString();
    const otherName = isIncoming
      ? reqItem.senderId?.fullName || "A student"
      : reqItem.receiverId?.fullName || "A student";

    recentActivities.push({
      id: `req-${reqItem._id}`,
      icon: "📩",
      title: isIncoming ? "Skill request received" : "Skill request sent",
      detail: isIncoming
        ? `${otherName} requested ${reqItem.requestedSkill} (${reqItem.status}).`
        : `You requested ${reqItem.requestedSkill} from ${otherName} (${reqItem.status}).`,
      createdAt: reqItem.createdAt,
    });
  }

  for (const session of upcomingSessions.slice(0, 3)) {
    const isCreator = session.studentId?._id?.toString() === userId.toString();
    const partnerName = isCreator
      ? session.otherStudentId?.fullName || "Student"
      : session.studentId?.fullName || "Student";

    recentActivities.push({
      id: `ses-${session._id}`,
      icon: "📅",
      title: `Session (${session.status})`,
      detail: `${session.skill} session with ${partnerName} on ${session.date}.`,
      createdAt: session.createdAt,
    });
  }

  for (const msg of recentMessages.slice(0, 3)) {
    const isSender = msg.senderId?._id?.toString() === userId.toString();
    const partnerName = isSender
      ? msg.receiverId?.fullName || "Student"
      : msg.senderId?.fullName || "Student";

    recentActivities.push({
      id: `msg-${msg._id}`,
      icon: "💬",
      title: isSender ? "Message sent" : "New message",
      detail: isSender
        ? `You messaged ${partnerName}.`
        : `${partnerName} sent you a message.`,
      createdAt: msg.timestamp || msg.createdAt,
    });
  }

  for (const rev of receivedReviews.slice(0, 2)) {
    recentActivities.push({
      id: `rev-${rev._id}`,
      icon: "⭐",
      title: "New review received",
      detail: `${rev.reviewerId?.fullName || "A student"} rated you ${rev.rating}/5.`,
      createdAt: rev.createdAt,
    });
  }

  recentActivities.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const profileCompletion = calculateProfileCompletion(req.user, mySkills.length);

  res.status(200).json({
    success: true,
    dashboard: {
      student: req.user.toJSON(),
      stats: {
        totalSkills,
        pendingRequests: pendingRequestsCount,
        upcomingSessions: upcomingSessions.length,
        averageRating,
        totalReviews: receivedReviews.length,
      },
      profileCompletion,
      mySkills,
      upcomingSessions: upcomingSessions.slice(0, 3),
      recentActivities: recentActivities.slice(0, 8),
    },
  });
});

/**
 * GET /api/students/:id
 * Fetch a specific student's public profile, skills, and rating summary.
 */
const getStudentById = asyncHandler(async (req, res) => {
  const isOwner =
    req.user && req.user._id.toString() === req.params.id.toString();

  const studentQuery = Student.findById(req.params.id);
  if (!isOwner) {
    studentQuery.select("-email -password -__v");
  }

  const student = await studentQuery.lean();
  if (!student) {
    throw new ApiError(404, "Student not found.");
  }

  const [skills, reviews] = await Promise.all([
    Skill.find({ studentId: student._id }).sort({ createdAt: -1 }).lean(),
    Review.find({ reviewedStudentId: student._id })
      .populate("reviewerId", "fullName department profilePicture")
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const averageRating =
    reviews.length > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          ).toFixed(1),
        )
      : 0;

  res.status(200).json({
    success: true,
    student: {
      ...student,
      skills,
      reviews,
      averageRating,
      totalReviews: reviews.length,
    },
  });
});

/**
 * PUT /api/students/profile
 * Update the logged-in student's profile details.
 */
const updateProfile = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    bio,
    profilePicture,
    department,
    university,
    skillsOffered,
    skillsInterestedIn,
  } = req.body;

  const student = await Student.findById(req.user._id);
  if (!student) {
    throw new ApiError(404, "Student account not found.");
  }

  if (fullName !== undefined) {
    if (typeof fullName !== "string" || fullName.trim().length < 2) {
      throw new ApiError(400, "Full name must be at least 2 characters.");
    }
    student.fullName = fullName.trim();
  }

  if (email !== undefined) {
    if (!validateEmailFormat(email)) {
      throw new ApiError(400, "Please provide a valid email address.");
    }
    const normalizedEmail = email.toLowerCase().trim();
    if (normalizedEmail !== student.email) {
      const existing = await Student.findOne({
        email: normalizedEmail,
        _id: { $ne: student._id },
      });
      if (existing) {
        throw new ApiError(409, "This email is already in use.");
      }
      student.email = normalizedEmail;
      student.isVerified = false;
    }
  }

  if (bio !== undefined) student.bio = String(bio).trim();
  if (profilePicture !== undefined)
    student.profilePicture = String(profilePicture).trim();
  if (department !== undefined) student.department = String(department).trim();
  if (university !== undefined) student.university = String(university).trim();

  if (skillsOffered !== undefined) {
    student.skillsOffered = normalizeStringArray(skillsOffered);
  }

  if (skillsInterestedIn !== undefined) {
    student.skillsInterestedIn = normalizeStringArray(skillsInterestedIn);
  }

  await student.save();

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    student: student.toJSON(),
  });
});

module.exports = {
  getStudents,
  getDashboard,
  getStudentById,
  updateProfile,
};
