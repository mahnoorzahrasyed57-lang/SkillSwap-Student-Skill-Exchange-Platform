const express = require("express");
const {
  createReview,
  getAllReviews,
  getReviewsByStudent,
  deleteReview,
} = require("../controllers/reviewController");
const { protect, optionalAuth, requireStudent } = require("../middleware/authMiddleware");
const { requireFields, validateObjectId } = require("../middleware/validate");
const { requireVerified } = require("../middleware/requireVerified");
const { blockProfanity } = require("../middleware/profanityFilter");

const router = express.Router();

router.post(
  "/",
  protect,
  requireStudent,
  requireVerified,
  requireFields(["reviewedStudentId", "rating", "comment"]),
  blockProfanity(["comment", "skill"]),
  createReview,
);
router.get("/", optionalAuth, getAllReviews);
router.get("/:studentId", validateObjectId("studentId"), getReviewsByStudent);
router.delete("/:id", protect, requireStudent, validateObjectId("id"), deleteReview);

module.exports = router;
