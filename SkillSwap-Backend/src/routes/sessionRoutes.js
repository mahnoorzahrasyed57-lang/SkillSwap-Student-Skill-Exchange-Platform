const express = require("express");
const {
  createSession,
  getSessions,
  updateSession,
  deleteSession,
} = require("../controllers/sessionController");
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
  requireFields(["otherStudentId", "skill", "date", "time"]),
  blockProfanity(["skill", "meetingDetails"]),
  blockGuard("otherStudentId"),
  createSession,
);
router.get("/", getSessions);
router.put("/:id", validateObjectId("id"), blockProfanity(["skill", "meetingDetails"]), updateSession);
router.delete("/:id", validateObjectId("id"), deleteSession);

module.exports = router;
