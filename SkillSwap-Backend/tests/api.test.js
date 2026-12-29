// API tests with Jest and Supertest. Database calls are mocked, so MongoDB is not needed.
const request = require("supertest");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test_secret";
process.env.RESEND_API_KEY = "";

const app = require("../src/app");
const Student = require("../src/models/Student");
const Report = require("../src/models/Report");
const Ticket = require("../src/models/Ticket");

const ME = "a".repeat(24);
const OTHER = "b".repeat(24);
const auth = { Authorization: `Bearer ${jwt.sign({ id: ME }, "test_secret")}` };

function loginAs(user = {}) {
  jest.spyOn(Student, "findById").mockReturnValue({
    select: async () => ({ _id: ME, role: "student", email: "me@example.com", ...user }),
  });
}

afterEach(() => jest.restoreAllMocks());

describe("Health", () => {
  test("API is running", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
  });
});

describe("Safety", () => {
  test("rejects a request without a token", async () => {
    const res = await request(app).get("/api/safety/blocked");
    expect(res.status).toBe(401);
  });

  test("profanity filter rejects an offensive name", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ fullName: "shit head", email: "a@example.com", password: "password123" });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/offensive/i);
  });

  test("a student can report another student", async () => {
    loginAs();
    jest.spyOn(Student, "findOne").mockResolvedValue({ _id: OTHER });
    jest.spyOn(Report, "findOne").mockResolvedValue(null);
    jest.spyOn(Report, "create").mockResolvedValue({});
    const res = await request(app).post("/api/safety/reports").set(auth).send({ reportedId: OTHER, reason: "Spam" });
    expect(res.status).toBe(201);
  });

  test("a student cannot report their own account", async () => {
    loginAs();
    const res = await request(app).post("/api/safety/reports").set(auth).send({ reportedId: ME, reason: "Spam" });
    expect(res.status).toBe(400);
  });

  test("a blocked student cannot be messaged", async () => {
    loginAs();
    jest.spyOn(Student, "exists").mockResolvedValue({ _id: OTHER });
    const res = await request(app).post("/api/chat/messages").set(auth).send({ receiverId: OTHER, messageText: "hi" });
    expect(res.status).toBe(403);
  });

  test("a student cannot open admin reports", async () => {
    loginAs();
    const res = await request(app).get("/api/admin/reports").set(auth);
    expect(res.status).toBe(403);
  });
});

describe("Email verification", () => {
  test("an unverified student cannot send a skill request", async () => {
    loginAs({ isVerified: false });
    const res = await request(app)
      .post("/api/requests")
      .set(auth)
      .send({ receiverId: OTHER, requestedSkill: "React", message: "hi" });
    expect(res.status).toBe(403);
  });

  test("creates a verification link in local development", async () => {
    loginAs({ isVerified: false });
    jest.spyOn(Student, "updateOne").mockResolvedValue({});
    const res = await request(app).post("/api/verify/send").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.link).toContain("/verify-email?token=");
  });

  test("rejects an invalid verification token", async () => {
    jest.spyOn(Student, "findOneAndUpdate").mockResolvedValue(null);
    const res = await request(app).post("/api/verify/confirm").send({ token: "wrong" });
    expect(res.status).toBe(400);
  });
});

describe("AI module", () => {
  test("needs a login", async () => {
    const res = await request(app).get("/api/ai/partners");
    expect(res.status).toBe(401);
  });
});

describe("Support", () => {
  const ticket = { type: "Bug", name: "Test", email: "a@example.com", subject: "Login", message: "Button broken" };

  test("accepts a bug report", async () => {
    jest.spyOn(Ticket, "create").mockResolvedValue({});
    const res = await request(app).post("/api/support").send(ticket);
    expect(res.status).toBe(201);
  });

  test("rejects an invalid email", async () => {
    const res = await request(app).post("/api/support").send({ ...ticket, email: "wrong" });
    expect(res.status).toBe(400);
  });
});

describe("Login rate limiting", () => {
  test("blocks after 5 failed attempts", async () => {
    const attempt = () => request(app).post("/api/auth/login").send({ email: "wrong", password: "x" });
    for (let i = 0; i < 5; i += 1) await attempt();
    const res = await attempt();
    expect(res.status).toBe(429);
  });
});
