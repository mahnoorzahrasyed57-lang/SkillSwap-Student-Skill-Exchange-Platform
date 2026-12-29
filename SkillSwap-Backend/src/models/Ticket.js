const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Contact", "Bug"], required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 150 },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: ["Open", "Closed"], default: "Open" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Ticket", ticketSchema);
