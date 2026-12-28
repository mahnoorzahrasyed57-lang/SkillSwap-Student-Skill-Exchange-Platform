const mongoose = require("mongoose");
const Message = require("../models/Message");
const Student = require("../models/Student");
const Skill = require("../models/Skill");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

/**
 * POST /api/chat/messages
 * Send a chat message from the authenticated student to another student.
 */
const sendMessage = asyncHandler(async (req, res) => {
  const {
    receiverId,
    messageText = "",
    fileName = "",
    fileUrl = "",
    fileType = "",
    audioUrl = "",
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(receiverId)) {
    throw new ApiError(400, "Invalid receiverId format.");
  }

  if (receiverId.toString() === req.user._id.toString()) {
    throw new ApiError(400, "You cannot send a message to yourself.");
  }

  const hasContent =
    Boolean(String(messageText).trim()) ||
    Boolean(String(fileUrl).trim()) ||
    Boolean(String(audioUrl).trim());

  if (!hasContent) {
    throw new ApiError(400, "Message text or attachment is required.");
  }

  const receiver = await Student.findById(receiverId);
  if (!receiver) {
    throw new ApiError(404, "Recipient student not found.");
  }

  const newMessage = await Message.create({
    senderId: req.user._id,
    receiverId,
    messageText: String(messageText).trim(),
    fileName: String(fileName || ""),
    fileUrl: String(fileUrl || ""),
    fileType: String(fileType || ""),
    audioUrl: String(audioUrl || ""),
    timestamp: new Date(),
    readStatus: false,
  });

  res.status(201).json({
    success: true,
    message: "Message sent successfully.",
    data: newMessage,
  });
});

/**
 * GET /api/chat/conversations
 * Fetch all conversation threads for the authenticated student.
 */
const getConversations = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const messages = await Message.find({
    $or: [{ senderId: userId }, { receiverId: userId }],
  })
    .sort({ timestamp: -1 })
    .lean();

  const conversationMap = new Map();

  for (const msg of messages) {
    const isMeSender = msg.senderId.toString() === userId.toString();
    const partnerId = isMeSender
      ? msg.receiverId.toString()
      : msg.senderId.toString();

    if (!conversationMap.has(partnerId)) {
      conversationMap.set(partnerId, {
        partnerId,
        lastMessage: msg,
        unreadCount: 0,
      });
    }

    if (!isMeSender && !msg.readStatus) {
      conversationMap.get(partnerId).unreadCount += 1;
    }
  }

  const partnerIds = [...conversationMap.keys()];
  const [partners, skills] = await Promise.all([
    Student.find({ _id: { $in: partnerIds } })
      .select("fullName department university profilePicture skillsOffered")
      .lean(),
    Skill.find({ studentId: { $in: partnerIds } }).lean(),
  ]);

  const skillByStudent = new Map();
  for (const skill of skills) {
    const key = skill.studentId.toString();
    if (!skillByStudent.has(key)) {
      skillByStudent.set(key, skill.skillName);
    }
  }

  const partnerById = new Map(partners.map((p) => [p._id.toString(), p]));

  const conversations = partnerIds
    .map((pid) => {
      const partner = partnerById.get(pid);
      if (!partner) return null;
      const entry = conversationMap.get(pid);
      const primarySkill =
        skillByStudent.get(pid) ||
        partner.skillsOffered?.[0] ||
        partner.department ||
        "Skill Exchange";

      return {
        student: partner,
        skill: primarySkill,
        lastMessage: entry.lastMessage,
        unreadCount: entry.unreadCount,
      };
    })
    .filter(Boolean);

  res.status(200).json({
    success: true,
    count: conversations.length,
    conversations,
  });
});

/**
 * GET /api/chat/:studentId
 * Fetch authorized message history between the authenticated student and :studentId.
 */
const getConversationWithStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const userId = req.user._id;

  if (studentId.toString() === userId.toString()) {
    throw new ApiError(400, "Cannot open a conversation with yourself.");
  }

  const partner = await Student.findById(studentId)
    .select("fullName department university profilePicture skillsOffered")
    .lean();

  if (!partner) {
    throw new ApiError(404, "Student not found.");
  }

  const [messages] = await Promise.all([
    Message.find({
      $or: [
        { senderId: userId, receiverId: studentId },
        { senderId: studentId, receiverId: userId },
      ],
    })
      .sort({ timestamp: 1 })
      .lean(),
    Message.updateMany(
      {
        senderId: studentId,
        receiverId: userId,
        readStatus: false,
      },
      { $set: { readStatus: true } },
    ),
  ]);

  res.status(200).json({
    success: true,
    partner,
    count: messages.length,
    messages,
  });
});

module.exports = {
  sendMessage,
  getConversations,
  getConversationWithStudent,
};
