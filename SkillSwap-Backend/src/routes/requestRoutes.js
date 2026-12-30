const express = require("express");
const {
  createRequest,
  getReceivedRequests,
  getSentRequests,
  updateRequestStatus,
} = require("../controllers/requestController");
const { protect, requireStudent } = require("../middleware/authMiddleware");
const { requireFields, validateObjectId } = require("../middleware/validate");
const { requireVerified } = require("../middleware/requireVerified");
const { blockProfanity } = require("../middleware/profanityFilter");
const { blockGuard } = require("../middleware/blockGuard");

const router = express.Router();

router.use(protect, requireStudent);

router.post(
  "/",
  requireVerified,
  requireFields(["receiverId", "requestedSkill", "message"]),
  blockProfanity(["requestedSkill", "message"]),
  blockGuard("receiverId"),
  createRequest,
);
router.get("/received", getReceivedRequests);
router.get("/sent", getSentRequests);
router.put(
  "/:id/status",
  validateObjectId("id"),
  requireFields(["status"]),
  updateRequestStatus,
);

module.exports = router;
