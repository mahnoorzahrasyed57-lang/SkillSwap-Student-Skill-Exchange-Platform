const express = require("express");
const {
  sendMessage,
  getConversations,
  getConversationWithStudent,
} = require("../controllers/chatController");
const { protect, requireStudent } = require("../middleware/authMiddleware");
const { requireFields, validateObjectId } = require("../middleware/validate");
const { requireVerified } = require("../middleware/requireVerified");
const { blockProfanity } = require("../middleware/profanityFilter");
const { blockGuard } = require("../middleware/blockGuard");

const router = express.Router();

router.use(protect, requireStudent);

router.post("/messages", requireVerified, requireFields(["receiverId"]), blockProfanity(["messageText", "fileName"]), blockGuard("receiverId"), sendMessage);
router.get("/conversations", getConversations);
router.get(
  "/:studentId",
  validateObjectId("studentId"),
  getConversationWithStudent,
);

module.exports = router;
