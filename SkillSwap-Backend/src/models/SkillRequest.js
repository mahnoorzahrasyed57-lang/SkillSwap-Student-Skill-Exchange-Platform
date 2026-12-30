const mongoose = require("mongoose");

const skillRequestSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Sender ID is required"],
      index: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Receiver ID is required"],
      index: true,
    },
    requestedSkill: {
      type: String,
      required: [true, "Requested skill is required"],
      trim: true,
      maxlength: [120, "Requested skill cannot exceed 120 characters"],
    },
    message: {
      type: String,
      required: [true, "Request message is required"],
      trim: true,
      maxlength: [1000, "Message cannot exceed 1000 characters"],
    },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected"],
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

module.exports = mongoose.model("SkillRequest", skillRequestSchema);
