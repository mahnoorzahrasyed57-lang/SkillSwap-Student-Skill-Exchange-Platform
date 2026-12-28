const mongoose = require("mongoose");
const Session = require("../models/Session");
const Student = require("../models/Student");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const ALLOWED_STATUSES = ["Pending", "Accepted", "Completed", "Cancelled"];

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function durationToMinutes(value) {
  const match = String(value || "60 minutes").match(/\d+/);
  return Math.max(15, Math.min(480, Number(match?.[0] || 60)));
}

function toMinutes(value) {
  const match = String(value || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

async function assertNoScheduleConflict({ studentIds, date, time, duration, excludeId }) {
  const start = toMinutes(time);
  if (start === null) throw new ApiError(400, "Time must use 24-hour HH:mm format (for example, 14:30).");
  const end = start + durationToMinutes(duration);
  if (end > 1440) throw new ApiError(400, "Session duration cannot extend past midnight.");
  const filter = {
    date: String(date),
    status: { $in: ["Pending", "Accepted"] },
    $or: [{ studentId: { $in: studentIds } }, { otherStudentId: { $in: studentIds } }],
  };
  if (excludeId) filter._id = { $ne: excludeId };
  const existing = await Session.find(filter).select("time duration studentId otherStudentId");
  const ids = studentIds.map(String);
  for (const item of existing) {
    if (![String(item.studentId), String(item.otherStudentId)].some((id) => ids.includes(id))) continue;
    const existingStart = toMinutes(item.time);
    if (existingStart === null) continue;
    const existingEnd = existingStart + durationToMinutes(item.duration);
    if (start < existingEnd && existingStart < end) {
      throw new ApiError(409, "A participant already has a session during this time. Please choose another time.");
    }
  }
}


/**
 * POST /api/sessions
 * Create a new skill exchange session request.
 */
const createSession = asyncHandler(async (req, res) => {
  const { otherStudentId, skill, date, time, duration, meetingDetails } =
    req.body;

  if (!mongoose.Types.ObjectId.isValid(otherStudentId)) {
    throw new ApiError(400, "Invalid otherStudentId format.");
  }

  if (otherStudentId.toString() === req.user._id.toString()) {
    throw new ApiError(400, "You cannot schedule a session with yourself.");
  }

  const otherStudent = await Student.findById(otherStudentId);
  if (!otherStudent) {
    throw new ApiError(404, "Target student not found.");
  }

  if (!isValidDate(date)) {
    throw new ApiError(400, "Date must use YYYY-MM-DD format.");
  }
  await assertNoScheduleConflict({ studentIds: [req.user._id, otherStudentId], date, time, duration });

  const session = await Session.create({
    studentId: req.user._id,
    otherStudentId,
    skill: skill.trim(),
    date: String(date).trim(),
    time: String(time).trim(),
    duration: duration ? String(duration).trim() : "60 minutes",
    meetingDetails: meetingDetails ? String(meetingDetails).trim() : "",
    status: "Pending",
  });

  const populated = await Session.findById(session._id)
    .populate("studentId", "fullName department university profilePicture")
    .populate("otherStudentId", "fullName department university profilePicture");

  res.status(201).json({
    success: true,
    message: "Session created successfully.",
    session: populated,
  });
});

/**
 * GET /api/sessions
 * Fetch all sessions where the authenticated student is a participant.
 */
const getSessions = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const sessions = await Session.find({
    $or: [{ studentId: userId }, { otherStudentId: userId }],
  })
    .populate("studentId", "fullName department university profilePicture")
    .populate("otherStudentId", "fullName department university profilePicture")
    .sort({ date: 1, time: 1 });

  res.status(200).json({
    success: true,
    count: sessions.length,
    sessions,
  });
});

/**
 * PUT /api/sessions/:id
 * Update, reschedule, or change status of an authorized session.
 */
const updateSession = asyncHandler(async (req, res) => {
  const session = await Session.findById(req.params.id);
  if (!session) {
    throw new ApiError(404, "Session not found.");
  }

  const userId = req.user._id.toString();
  const isCreator = session.studentId.toString() === userId;
  const isOtherStudent = session.otherStudentId.toString() === userId;

  if (!isCreator && !isOtherStudent) {
    throw new ApiError(403, "You are not authorized to modify this session.");
  }

  const { skill, date, time, duration, meetingDetails, status } = req.body;

  if (status !== undefined) {
    if (!ALLOWED_STATUSES.includes(status)) {
      throw new ApiError(
        400,
        `Invalid status. Allowed values: ${ALLOWED_STATUSES.join(", ")}.`,
      );
    }

    if (status === "Accepted" && !isOtherStudent) {
      throw new ApiError(
        403,
        "Only the invited student can accept this session request.",
      );
    }

    if (
      session.status === "Completed" ||
      session.status === "Cancelled"
    ) {
      throw new ApiError(
        400,
        `Cannot update a session that is already ${session.status.toLowerCase()}.`,
      );
    }

    session.status = status;
  }

  const isRescheduling =
    date !== undefined ||
    time !== undefined ||
    duration !== undefined ||
    skill !== undefined ||
    meetingDetails !== undefined;

  if (isRescheduling) {
    if (skill !== undefined && String(skill).trim()) {
      session.skill = String(skill).trim();
    }
    if (date !== undefined && String(date).trim()) {
      session.date = String(date).trim();
    }
    if (time !== undefined && String(time).trim()) {
      session.time = String(time).trim();
    }
    if (duration !== undefined && String(duration).trim()) {
      session.duration = String(duration).trim();
    }
    if (meetingDetails !== undefined) {
      session.meetingDetails = String(meetingDetails).trim();
    }

    if (status === undefined) {
      session.status = "Pending";
    }
    if (!isValidDate(session.date)) {
      throw new ApiError(400, "Date must use YYYY-MM-DD format.");
    }
    await assertNoScheduleConflict({
      studentIds: [session.studentId, session.otherStudentId],
      date: session.date,
      time: session.time,
      duration: session.duration,
      excludeId: session._id,
    });
  }

  if (status === "Accepted" && !isRescheduling) {
    await assertNoScheduleConflict({
      studentIds: [session.studentId, session.otherStudentId],
      date: session.date,
      time: session.time,
      duration: session.duration,
      excludeId: session._id,
    });
  }

  await session.save();

  const populated = await Session.findById(session._id)
    .populate("studentId", "fullName department university profilePicture")
    .populate("otherStudentId", "fullName department university profilePicture");

  res.status(200).json({
    success: true,
    message: "Session updated successfully.",
    session: populated,
  });
});

/**
 * DELETE /api/sessions/:id
 * Delete/cancel a session owned by the participant.
 */
const deleteSession = asyncHandler(async (req, res) => {
  const session = await Session.findById(req.params.id);
  if (!session) {
    throw new ApiError(404, "Session not found.");
  }

  const userId = req.user._id.toString();
  const isParticipant =
    session.studentId.toString() === userId ||
    session.otherStudentId.toString() === userId;

  if (!isParticipant) {
    throw new ApiError(403, "You are not authorized to delete this session.");
  }

  await session.deleteOne();

  res.status(200).json({
    success: true,
    message: "Session deleted successfully.",
  });
});

module.exports = {
  createSession,
  getSessions,
  updateSession,
  deleteSession,
};
