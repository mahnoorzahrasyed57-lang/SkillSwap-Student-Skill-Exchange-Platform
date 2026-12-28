const express = require("express");
const {
  sendMessage,
  getConversations,
  getConversationWithStudent,
} = require("../controllers/chatController");
const { protect, requireStudent } = require("../middleware/authMiddleware");
const { requireFields, validateObjectId } = require("../middleware/validate");

const router = express.Router();

router.use(protect, requireStudent);

router.post("/messages", requireFields(["receiverId"]), sendMessage);
router.get("/conversations", getConversations);
router.get(
  "/:studentId",
  validateObjectId("studentId"),
  getConversationWithStudent,
);

module.exports = router;
