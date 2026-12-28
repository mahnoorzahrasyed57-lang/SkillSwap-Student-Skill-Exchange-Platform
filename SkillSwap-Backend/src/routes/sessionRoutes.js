const express = require("express");
const {
  createSession,
  getSessions,
  updateSession,
  deleteSession,
} = require("../controllers/sessionController");
const { protect, requireStudent } = require("../middleware/authMiddleware");
const { requireFields, validateObjectId } = require("../middleware/validate");

const router = express.Router();

router.use(protect, requireStudent);

router.post(
  "/",
  requireFields(["otherStudentId", "skill", "date", "time"]),
  createSession,
);
router.get("/", getSessions);
router.put("/:id", validateObjectId("id"), updateSession);
router.delete("/:id", validateObjectId("id"), deleteSession);

module.exports = router;
