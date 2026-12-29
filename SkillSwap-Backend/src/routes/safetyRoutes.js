const express = require("express");
const { createReport, blockStudent, unblockStudent, getBlocked } = require("../controllers/safetyController");
const { protect, requireStudent } = require("../middleware/authMiddleware");
const { requireFields, validateObjectId } = require("../middleware/validate");
const { blockProfanity } = require("../middleware/profanityFilter");

const router = express.Router();

router.use(protect, requireStudent);

router.post("/reports", requireFields(["reportedId", "reason"]), blockProfanity(["details"]), createReport);
router.get("/blocked", getBlocked);
router.post("/block/:id", validateObjectId("id"), blockStudent);
router.delete("/block/:id", validateObjectId("id"), unblockStudent);

module.exports = router;
