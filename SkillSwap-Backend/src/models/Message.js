const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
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
    messageText: {
      type: String,
      default: "",
      trim: true,
      maxlength: [2000, "Message text cannot exceed 2000 characters"],
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    readStatus: {
      type: Boolean,
      default: false,
    },
    fileName: {
      type: String,
      default: "",
    },
    fileUrl: {
      type: String,
      default: "",
    },
    fileType: {
      type: String,
      default: "",
    },
    audioUrl: {
      type: String,
      default: "",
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

messageSchema.index({ senderId: 1, receiverId: 1, timestamp: 1 });

module.exports = mongoose.model("Message", messageSchema);
