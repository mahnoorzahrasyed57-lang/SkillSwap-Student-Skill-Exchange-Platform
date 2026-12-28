const mongoose = require("mongoose");
const { env } = require("../config/env");
const connectDB = require("../config/db");
const Student = require("../models/Student");
const Skill = require("../models/Skill");
const SkillRequest = require("../models/SkillRequest");
const Message = require("../models/Message");
const Session = require("../models/Session");
const Review = require("../models/Review");

const SEED_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || "SkillSwap123!";

async function seedDatabase() {
  if (!env.mongoUri) {
    console.error("MONGO_URI is required in .env to run the seed script.");
    process.exit(1);
  }

  await connectDB(env.mongoUri);

  console.log("Clearing existing SkillSwap collections...");
  await Promise.all([
    Student.deleteMany({}),
    Skill.deleteMany({}),
    SkillRequest.deleteMany({}),
    Message.deleteMany({}),
    Session.deleteMany({}),
    Review.deleteMany({}),
  ]);

  console.log("Creating students...");
  const students = await Student.create([
    {
      fullName: "Alex Morgan",
      email: "alex@example.com",
      password: SEED_PASSWORD,
      bio: "Passionate student interested in technology, creativity and learning new skills.",
      department: "Computer Science",
      university: "National Tech University",
      skillsOffered: ["React", "JavaScript", "HTML & CSS"],
      skillsInterestedIn: ["UI/UX Design", "Python Programming", "Video Editing"],
    },
    {
      fullName: "Sarah Ahmed",
      email: "sarah@example.com",
      password: SEED_PASSWORD,
      bio: "Frontend developer interested in creating beautiful websites.",
      department: "Computer Science",
      university: "National Tech University",
      skillsOffered: ["React", "HTML & CSS", "JavaScript"],
      skillsInterestedIn: ["UI/UX Design", "Python"],
    },
    {
      fullName: "Ayesha Khan",
      email: "ayesha@example.com",
      password: SEED_PASSWORD,
      bio: "Creative designer who enjoys visual storytelling and branding.",
      department: "Software Engineering",
      university: "City Engineering University",
      skillsOffered: ["Graphic Design", "Canva", "Illustrator"],
      skillsInterestedIn: ["Web Development", "Figma"],
    },
    {
      fullName: "Hamza Ali",
      email: "hamza@example.com",
      password: SEED_PASSWORD,
      bio: "Programmer passionate about problem solving and technology.",
      department: "Computer Science",
      university: "National Tech University",
      skillsOffered: ["Python", "C++", "Data Structures"],
      skillsInterestedIn: ["React", "Machine Learning"],
    },
    {
      fullName: "Mariam Noor",
      email: "mariam@example.com",
      password: SEED_PASSWORD,
      bio: "Video editor and content creator who loves creative projects.",
      department: "Media Studies",
      university: "Arts & Media Institute",
      skillsOffered: ["Video Editing", "Content Writing"],
      skillsInterestedIn: ["Graphic Design", "Photography"],
    },
  ]);

  const [alex, sarah, ayesha, hamza, mariam] = students;

  console.log("Creating skills...");
  await Skill.create([
    {
      skillName: "React",
      description: "Building modern SPAs with React hooks and components.",
      category: "Development",
      skillLevel: "Advanced",
      studentId: alex._id,
    },
    {
      skillName: "JavaScript",
      description: "ES6+, async/await, and DOM fundamentals.",
      category: "Development",
      skillLevel: "Advanced",
      studentId: alex._id,
    },
    {
      skillName: "HTML & CSS",
      description: "Responsive layouts with Flexbox, Grid, and Tailwind CSS.",
      category: "Development",
      skillLevel: "Expert",
      studentId: alex._id,
    },
    {
      skillName: "React",
      description: "Component architecture and state management.",
      category: "Development",
      skillLevel: "Intermediate",
      studentId: sarah._id,
    },
    {
      skillName: "Graphic Design",
      description: "Brand identity, posters, and social media visuals.",
      category: "Design",
      skillLevel: "Advanced",
      studentId: ayesha._id,
    },
    {
      skillName: "Python",
      description: "Python programming, scripting, and algorithms.",
      category: "Development",
      skillLevel: "Advanced",
      studentId: hamza._id,
    },
    {
      skillName: "Video Editing",
      description: "Storytelling, cuts, transitions, and color grading.",
      category: "Creative",
      skillLevel: "Advanced",
      studentId: mariam._id,
    },
  ]);

  console.log("Creating skill requests...");
  await SkillRequest.create([
    {
      senderId: sarah._id,
      receiverId: alex._id,
      requestedSkill: "React",
      message: "I would love to learn React hooks from you. Can we exchange skills?",
      status: "Pending",
    },
    {
      senderId: hamza._id,
      receiverId: alex._id,
      requestedSkill: "JavaScript",
      message: "Interested in practicing async JavaScript together.",
      status: "Pending",
    },
    {
      senderId: alex._id,
      receiverId: ayesha._id,
      requestedSkill: "Graphic Design",
      message: "I would like to learn visual design principles from you.",
      status: "Accepted",
    },
  ]);

  console.log("Creating messages...");
  await Message.create([
    {
      senderId: sarah._id,
      receiverId: alex._id,
      messageText: "Hi Alex! I would love to learn React from you.",
      timestamp: new Date(Date.now() - 1000 * 60 * 45),
      readStatus: true,
    },
    {
      senderId: alex._id,
      receiverId: sarah._id,
      messageText: "Sure Sarah! Let's schedule a session this week.",
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      readStatus: true,
    },
  ]);

  console.log("Creating sessions...");
  await Session.create([
    {
      studentId: alex._id,
      otherStudentId: sarah._id,
      skill: "React Development",
      date: "2026-12-20",
      time: "10:00",
      duration: "60 minutes",
      meetingDetails: "Online Google Meet",
      status: "Accepted",
    },
    {
      studentId: hamza._id,
      otherStudentId: alex._id,
      skill: "Python Basics",
      date: "2026-12-22",
      time: "14:00",
      duration: "45 minutes",
      meetingDetails: "Campus Study Room 3",
      status: "Pending",
    },
  ]);

  console.log("Creating reviews...");
  await Review.create([
    {
      reviewerId: sarah._id,
      reviewedStudentId: alex._id,
      skill: "React Development",
      rating: 5,
      comment: "Amazing learning experience! Clear explanations and super patient.",
    },
    {
      reviewerId: ayesha._id,
      reviewedStudentId: alex._id,
      skill: "HTML & CSS",
      rating: 5,
      comment: "Very helpful session on responsive layouts.",
    },
    {
      reviewerId: alex._id,
      reviewedStudentId: sarah._id,
      skill: "UI/UX Critique",
      rating: 5,
      comment: "Great communication and thoughtful feedback.",
    },
  ]);

  console.log("Seed completed successfully.");
  await mongoose.connection.close();
}

seedDatabase().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
