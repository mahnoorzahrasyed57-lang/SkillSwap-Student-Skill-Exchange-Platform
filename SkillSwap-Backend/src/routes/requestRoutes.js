const express = require("express");
const {
  createRequest,
  getReceivedRequests,
  getSentRequests,
  updateRequestStatus,
} = require("../controllers/requestController");
const { protect, requireStudent } = require("../middleware/authMiddleware");
const { requireFields, validateObjectId } = require("../middleware/validate");

const router = express.Router();

router.use(protect, requireStudent);

router.post(
  "/",
  requireFields(["receiverId", "requestedSkill", "message"]),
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
