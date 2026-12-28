const mongoose = require("mongoose");
const SkillRequest = require("../models/SkillRequest");
const Student = require("../models/Student");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

/**
 * POST /api/requests
 * Send a skill exchange request to another student.
 */
const createRequest = asyncHandler(async (req, res) => {
  const { receiverId, requestedSkill, message } = req.body;

  if (!mongoose.Types.ObjectId.isValid(receiverId)) {
    throw new ApiError(400, "Invalid receiverId format.");
  }

  if (receiverId.toString() === req.user._id.toString()) {
    throw new ApiError(400, "You cannot send a skill request to yourself.");
  }

  const receiver = await Student.findById(receiverId);
  if (!receiver) {
    throw new ApiError(404, "Target student not found.");
  }

  const skillRequest = await SkillRequest.create({
    senderId: req.user._id,
    receiverId,
    requestedSkill: requestedSkill.trim(),
    message: message.trim(),
    status: "Pending",
  });

  const populated = await SkillRequest.findById(skillRequest._id)
    .populate("senderId", "fullName department university profilePicture")
    .populate("receiverId", "fullName department university profilePicture");

  res.status(201).json({
    success: true,
    message: "Skill request sent successfully.",
    request: populated,
  });
});

/**
 * GET /api/requests/received
 * Fetch incoming skill requests for the authenticated student.
 */
const getReceivedRequests = asyncHandler(async (req, res) => {
  const requests = await SkillRequest.find({ receiverId: req.user._id })
    .populate("senderId", "fullName department university profilePicture")
    .populate("receiverId", "fullName department university profilePicture")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: requests.length,
    requests,
  });
});

/**
 * GET /api/requests/sent
 * Fetch outgoing skill requests sent by the authenticated student.
 */
const getSentRequests = asyncHandler(async (req, res) => {
  const requests = await SkillRequest.find({ senderId: req.user._id })
    .populate("senderId", "fullName department university profilePicture")
    .populate("receiverId", "fullName department university profilePicture")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: requests.length,
    requests,
  });
});

/**
 * PUT /api/requests/:id/status
 * Accept or reject an incoming skill request.
 */
const updateRequestStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!["Accepted", "Rejected"].includes(status)) {
    throw new ApiError(400, "Status must be either 'Accepted' or 'Rejected'.");
  }

  const skillRequest = await SkillRequest.findById(req.params.id);
  if (!skillRequest) {
    throw new ApiError(404, "Skill request not found.");
  }

  if (skillRequest.receiverId.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "Only the recipient student can accept or reject this request.",
    );
  }

  if (skillRequest.status !== "Pending") {
    throw new ApiError(
      400,
      `This request has already been ${skillRequest.status.toLowerCase()}.`,
    );
  }

  skillRequest.status = status;
  await skillRequest.save();

  const populated = await SkillRequest.findById(skillRequest._id)
    .populate("senderId", "fullName department university profilePicture")
    .populate("receiverId", "fullName department university profilePicture");

  res.status(200).json({
    success: true,
    message: `Request ${status.toLowerCase()} successfully.`,
    request: populated,
  });
});

module.exports = {
  createRequest,
  getReceivedRequests,
  getSentRequests,
  updateRequestStatus,
};
