const express = require("express");
const { getPartners, getSkillSuggestions, writeBio } = require("../controllers/aiController");
const { protect, requireStudent } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, requireStudent);

router.get("/partners", getPartners);
router.get("/skills", getSkillSuggestions);
router.post("/bio", writeBio);

module.exports = router;
