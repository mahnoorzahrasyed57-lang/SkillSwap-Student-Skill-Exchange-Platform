const Student = require("../models/Student");
const Skill = require("../models/Skill");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const norm = (value) => String(value).trim().toLowerCase();

// Skills a student teaches (profile list and Skill records) and wants to learn.
async function loadPeople(userId) {
  const [me, others, skills] = await Promise.all([
    Student.findById(userId).select("+blockedUsers").lean(),
    Student.find({ _id: { $ne: userId }, role: "student" })
      .select("fullName department university skillsOffered skillsInterestedIn +blockedUsers")
      .lean(),
    Skill.find().select("skillName studentId").lean(),
  ]);
  const teachesOf = (person) =>
    [
      ...(person.skillsOffered || []),
      ...skills.filter((s) => String(s.studentId) === String(person._id)).map((s) => s.skillName),
    ];
  const blocked = new Set((me.blockedUsers || []).map(String));
  const visible = others.filter(
    (o) => !blocked.has(String(o._id)) && !(o.blockedUsers || []).map(String).includes(String(userId)),
  );
  return { me, others: visible, teachesOf };
}

/** Partner score: 3 per skill they can teach me, 2 per skill I can teach them, 1 for same department. */
const getPartners = asyncHandler(async (req, res) => {
  const { me, others, teachesOf } = await loadPeople(req.user._id);
  const iWant = new Set((me.skillsInterestedIn || []).map(norm));
  const iTeach = new Set(teachesOf(me).map(norm));

  const partners = others
    .map((other) => {
      const theyTeach = [...new Set(teachesOf(other).map(norm))].filter((s) => iWant.has(s));
      const theyWant = [...new Set((other.skillsInterestedIn || []).map(norm))].filter((s) => iTeach.has(s));
      const sameDepartment = Boolean(me.department) && norm(me.department) === norm(other.department || "");
      return {
        _id: other._id,
        fullName: other.fullName,
        department: other.department,
        score: theyTeach.length * 3 + theyWant.length * 2 + (sameDepartment ? 1 : 0),
        reasons: [
          theyTeach.length && `Can teach you: ${theyTeach.join(", ")}`,
          theyWant.length && `Wants to learn from you: ${theyWant.join(", ")}`,
          sameDepartment && "Same department",
        ].filter(Boolean),
      };
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  res.json({ success: true, partners });
});

/** Suggest skills that students with overlapping skills also teach or want to learn. */
const getSkillSuggestions = asyncHandler(async (req, res) => {
  const { me, others, teachesOf } = await loadPeople(req.user._id);
  const mine = new Set([...teachesOf(me), ...(me.skillsInterestedIn || [])].map(norm));
  const scores = new Map();

  for (const other of others) {
    const theirs = new Map();
    for (const s of [...teachesOf(other), ...(other.skillsInterestedIn || [])]) theirs.set(norm(s), s.trim());
    const overlap = [...theirs.keys()].filter((k) => mine.has(k)).length;
    for (const [key, label] of theirs) {
      if (mine.has(key)) continue;
      const entry = scores.get(key) || { skill: label, score: 0 };
      entry.score += 1 + overlap * 2;
      scores.set(key, entry);
    }
  }

  const skills = [...scores.values()].sort((a, b) => b.score - a.score).slice(0, 6).map((e) => e.skill);
  res.json({ success: true, skills });
});

function templateBio(me, teaches, wants) {
  const intro = me.department ? `I am a ${me.department} student` : "I am a student";
  const at = me.university ? ` at ${me.university}` : "";
  const teach = teaches.length ? ` I can help others with ${teaches.join(", ")}.` : "";
  const learn = wants.length ? ` I am looking to learn ${wants.join(", ")}.` : "";
  return `${intro}${at}.${teach}${learn}`;
}

/** Write a bio with Gemini when a key is configured, otherwise with a template. */
const writeBio = asyncHandler(async (req, res) => {
  const { me, teachesOf } = await loadPeople(req.user._id);
  const teaches = [...new Set(teachesOf(me))];
  const wants = me.skillsInterestedIn || [];
  if (!teaches.length && !wants.length) {
    throw new ApiError(400, "Add at least one skill to your profile first.");
  }

  const key = process.env.GEMINI_API_KEY;
  if (key) {
    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const prompt =
      "Write a friendly profile bio of at most 60 words, in first person, for a student skill exchange app. " +
      "Use only these facts and return only the bio. " +
      JSON.stringify({ department: me.department, university: me.university, teaches, wantsToLearn: wants });
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
      const data = await response.json();
      const bio = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
      if (bio) return res.json({ success: true, source: "ai", bio: bio.slice(0, 1000) });
    } catch (error) {
      console.error("AI bio failed:", error.message);
    }
  }
  res.json({ success: true, source: "template", bio: templateBio(me, teaches, wants) });
});

module.exports = { getPartners, getSkillSuggestions, writeBio };
