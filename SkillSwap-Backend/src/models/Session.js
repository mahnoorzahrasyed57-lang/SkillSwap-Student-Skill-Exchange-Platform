const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Student ID is required"],
      index: true,
    },
    otherStudentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Other Student ID is required"],
      index: true,
    },
    skill: {
      type: String,
      required: [true, "Skill is required"],
      trim: true,
      maxlength: [120, "Skill cannot exceed 120 characters"],
    },
    date: {
      type: String,
      required: [true, "Date is required"],
      trim: true,
    },
    time: {
      type: String,
      required: [true, "Time is required"],
      trim: true,
    },
    duration: {
      type: String,
      default: "60 minutes",
      trim: true,
    },
    meetingDetails: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Meeting details cannot exceed 500 characters"],
    },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Completed", "Cancelled"],
      default: "Pending",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

module.exports = mongoose.model("Session", sessionSchema);
