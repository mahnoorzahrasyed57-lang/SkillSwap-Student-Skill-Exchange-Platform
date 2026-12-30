const app = require("./src/app");
const connectDB = require("./src/config/db");
const { env, validateEnv } = require("./src/config/env");
const Student = require("./src/models/Student");

async function startServer() {
  try {
    validateEnv();
    await connectDB(env.mongoUri);
    // Create the first admin account from environment variables (never hard-code credentials).
    if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
      const existingAdmin = await Student.findOne({ email });
      if (!existingAdmin) {
        await Student.create({
          fullName: process.env.ADMIN_NAME || "SkillSwap Admin",
          email,
          password: process.env.ADMIN_PASSWORD,
          role: "admin",
        });
        console.log("Initial SkillSwap admin account created.");
      } else if (existingAdmin.role !== "admin") {
        existingAdmin.role = "admin";
        await existingAdmin.save();
        console.log("Configured account promoted to admin.");
      }
    }

    app.listen(env.port, () => {
      console.log(`SkillSwap backend running on port ${env.port}`);
    });
  } catch (error) {
    console.error("Failed to start SkillSwap backend:", error.message);
    process.exit(1);
  }
}

startServer();
