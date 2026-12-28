const Skill = require("../models/Skill");
const Student = require("../models/Student");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

/**
 * Keep Student.skillsOffered synchronized with the student's Skill documents.
 */
async function syncStudentOfferedSkills(studentId) {
  const skills = await Skill.find({ studentId }).select("skillName").lean();
  const uniqueNames = [...new Set(skills.map((s) => s.skillName.trim()))];
  await Student.findByIdAndUpdate(studentId, { skillsOffered: uniqueNames });
}

/**
 * POST /api/skills
 * Add a new skill for the authenticated student.
 */
const createSkill = asyncHandler(async (req, res) => {
  const { skillName, description, category, skillLevel } = req.body;
  if (typeof skillName !== "string" || !skillName.trim() || skillName.trim().length > 100) {
    throw new ApiError(400, "Skill name must be between 1 and 100 characters.");
  }
  if (description !== undefined && (typeof description !== "string" || description.length > 500)) {
    throw new ApiError(400, "Skill description must be 500 characters or fewer.");
  }
  const cleanedName = skillName.trim();

  const existing = await Skill.findOne({
    studentId: req.user._id,
    skillName: { $regex: new RegExp(`^${cleanedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
  });

  if (existing) {
    throw new ApiError(409, "You have already added this skill.");
  }

  const skill = await Skill.create({
    skillName: cleanedName,
    description: typeof description === "string" ? description.trim() : "",
    category:
      typeof category === "string" && category.trim()
        ? category.trim()
        : "Development",
    skillLevel: skillLevel || "Intermediate",
    studentId: req.user._id,
  });

  await syncStudentOfferedSkills(req.user._id);

  res.status(201).json({
    success: true,
    message: "Skill added successfully.",
    skill,
  });
});

/**
 * GET /api/skills
 * Fetch all available skills with optional filters.
 */
const getSkills = asyncHandler(async (req, res) => {
  const { search = "", category = "", level = "", studentId = "" } = req.query;

  const filter = {};
  if (studentId) filter.studentId = studentId;
  if (category && category.toLowerCase() !== "all" && category.toLowerCase() !== "all skills") {
    filter.category = { $regex: new RegExp(`^${String(category).trim()}$`, "i") };
  }
  if (level) {
    filter.skillLevel = level;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), "i");
    filter.$or = [{ skillName: regex }, { description: regex }, { category: regex }];
  }

  const skills = await Skill.find(filter)
    .populate("studentId", "fullName department university profilePicture")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: skills.length,
    skills,
  });
});

/**
 * GET /api/skills/my-skills
 * Fetch skills belonging to the authenticated student.
 */
const getMySkills = asyncHandler(async (req, res) => {
  const skills = await Skill.find({ studentId: req.user._id }).sort({
    createdAt: -1,
  });

  res.status(200).json({
    success: true,
    count: skills.length,
    skills,
  });
});

/**
 * PUT /api/skills/:id
 * Update a skill owned by the authenticated student.
 */
const updateSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) {
    throw new ApiError(404, "Skill not found.");
  }

  if (skill.studentId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to edit this skill.");
  }

  const { skillName, description, category, skillLevel } = req.body;

  if (skillName !== undefined) {
    if (!String(skillName).trim()) {
      throw new ApiError(400, "Skill name cannot be empty.");
    }
    skill.skillName = String(skillName).trim();
  }
  if (description !== undefined) skill.description = String(description).trim();
  if (category !== undefined && String(category).trim()) {
    skill.category = String(category).trim();
  }
  if (skillLevel !== undefined) skill.skillLevel = skillLevel;

  await skill.save();
  await syncStudentOfferedSkills(req.user._id);

  res.status(200).json({
    success: true,
    message: "Skill updated successfully.",
    skill,
  });
});

/**
 * DELETE /api/skills/:id
 * Delete a skill owned by the authenticated student.
 */
const deleteSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) {
    throw new ApiError(404, "Skill not found.");
  }

  if (skill.studentId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to delete this skill.");
  }

  await skill.deleteOne();
  await syncStudentOfferedSkills(req.user._id);

  res.status(200).json({
    success: true,
    message: "Skill deleted successfully.",
  });
});

module.exports = {
  createSkill,
  getSkills,
  getMySkills,
  updateSkill,
  deleteSkill,
};
