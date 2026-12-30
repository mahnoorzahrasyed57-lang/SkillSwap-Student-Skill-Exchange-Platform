const express = require("express");
const {
  getStudents,
  getDashboard,
  getStudentById,
  updateProfile,
} = require("../controllers/studentController");
const { protect, optionalAuth, requireStudent } = require("../middleware/authMiddleware");
const { validateObjectId } = require("../middleware/validate");
const { blockProfanity } = require("../middleware/profanityFilter");

const router = express.Router();

router.get("/", optionalAuth, getStudents);
router.get("/dashboard", protect, requireStudent, getDashboard);
router.put("/profile", protect, requireStudent, blockProfanity(["fullName", "bio", "department", "university", "skillsOffered", "skillsInterestedIn"]), updateProfile);
router.get("/:id", optionalAuth, validateObjectId("id"), getStudentById);

module.exports = router;
