const express = require("express");
const {
  createSkill,
  getSkills,
  getMySkills,
  updateSkill,
  deleteSkill,
} = require("../controllers/skillController");
const { protect, requireStudent } = require("../middleware/authMiddleware");
const { requireFields, validateObjectId } = require("../middleware/validate");
const { blockProfanity } = require("../middleware/profanityFilter");

const router = express.Router();

router.get("/", getSkills);
router.get("/my-skills", protect, getMySkills);
router.post("/", protect, requireFields(["skillName"]), blockProfanity(["skillName", "description", "category"]), createSkill);
router.put("/:id", protect, validateObjectId("id"), blockProfanity(["skillName", "description", "category"]), updateSkill);
router.delete("/:id", protect, validateObjectId("id"), deleteSkill);

module.exports = router;
