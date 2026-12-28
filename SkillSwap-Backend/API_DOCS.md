# SkillSwap REST API Documentation

Base URL: `http://localhost:5000/api`

All protected routes require an `Authorization` header:
```
Authorization: Bearer <jwt_token>
```

Error responses use the standard format:
```json
{
  "success": false,
  "message": "Error description"
}
```

---

## 1. Authentication

### `POST /api/auth/signup`
Register a new student account.
- **Auth:** Public
- **Body:**
  ```json
  {
    "fullName": "Alex Morgan",
    "email": "alex@example.com",
    "password": "Password123"
  }
  ```
- **Response (`201`):**
  ```json
  {
    "success": true,
    "message": "Student account created successfully.",
    "token": "<jwt>",
    "student": { "_id": "...", "fullName": "Alex Morgan", "email": "alex@example.com" }
  }
  ```

### `POST /api/auth/login`
Authenticate a student with email and password.
- **Auth:** Public
- **Body:**
  ```json
  {
    "email": "alex@example.com",
    "password": "Password123"
  }
  ```
- **Response (`200`):** Returns `{ success: true, token, student }`.

### `POST /api/auth/forgot-password`
Request a password reset link. In development, the reset token is returned for local testing. In production, configure `RESEND_API_KEY` and `SMTP_FROM` to send a 15-minute reset link through Resend.

### `POST /api/auth/reset-password`
Update the password using a valid, unexpired, single-use reset token.

### `GET /api/auth/me`
Get the currently authenticated student's profile, skills, and rating summary.
- **Auth:** Protected
- **Response (`200`):** `{ success: true, student }`

---

## 2. Students

### `GET /api/students`
Fetch registered students with their skills and average ratings.
- **Auth:** Public (optional JWT)
- **Query Params:** `search`, `category`, `excludeSelf=true|false`
- **Response (`200`):** `{ success: true, count, students }`

### `GET /api/students/dashboard`
Fetch real-time dashboard statistics, skills, upcoming sessions, and recent activities for the logged-in student.
- **Auth:** Protected
- **Response (`200`):** `{ success: true, dashboard: { student, stats, profileCompletion, mySkills, upcomingSessions, recentActivities } }`

### `GET /api/students/:id`
Fetch a specific student's profile, skills, and reviews.
- **Auth:** Public (optional JWT)
- **Response (`200`):** `{ success: true, student }`

### `PUT /api/students/profile`
Update the authenticated student's profile details.
- **Auth:** Protected
- **Body:** Any of `{ fullName, email, bio, profilePicture, department, university, skillsOffered, skillsInterestedIn }`
- **Response (`200`):** `{ success: true, student }`

---

## 3. Skills

### `POST /api/skills`
Add a new skill for the authenticated student (syncs with `Student.skillsOffered`).
- **Auth:** Protected
- **Body:**
  ```json
  {
    "skillName": "React",
    "description": "Hooks and SPA architecture",
    "category": "Development",
    "skillLevel": "Advanced"
  }
  ```
- **Response (`201`):** `{ success: true, skill }`

### `GET /api/skills`
Fetch all skills across students.
- **Auth:** Public
- **Query Params:** `search`, `category`, `level`, `studentId`
- **Response (`200`):** `{ success: true, count, skills }`

### `GET /api/skills/my-skills`
Fetch skills belonging to the authenticated student.
- **Auth:** Protected
- **Response (`200`):** `{ success: true, count, skills }`

### `PUT /api/skills/:id`
Update a skill (owner only).
- **Auth:** Protected
- **Body:** `{ skillName, description, category, skillLevel }`
- **Response (`200`):** `{ success: true, skill }`

### `DELETE /api/skills/:id`
Delete a skill (owner only).
- **Auth:** Protected
- **Response (`200`):** `{ success: true, message }`

---

## 4. Skill Requests

### `POST /api/requests`
Send a skill exchange request to another student.
- **Auth:** Protected
- **Body:** `{ receiverId, requestedSkill, message }`
- **Response (`201`):** `{ success: true, request }`

### `GET /api/requests/received`
Fetch incoming requests sent to the authenticated student.
- **Auth:** Protected
- **Response (`200`):** `{ success: true, count, requests }`

### `GET /api/requests/sent`
Fetch outgoing requests sent by the authenticated student.
- **Auth:** Protected
- **Response (`200`):** `{ success: true, count, requests }`

### `PUT /api/requests/:id/status`
Accept or reject a pending incoming request (recipient only).
- **Auth:** Protected
- **Body:** `{ status: "Accepted" | "Rejected" }`
- **Response (`200`):** `{ success: true, request }`

---

## 5. Chat & Messaging

### `POST /api/chat/messages`
Send a message to another student.
- **Auth:** Protected
- **Body:** `{ receiverId, messageText, fileName?, fileUrl?, fileType?, audioUrl? }`
- **Response (`201`):** `{ success: true, data }`

### `GET /api/chat/conversations`
Fetch conversation summaries (partner, last message, unread count) for the authenticated student.
- **Auth:** Protected
- **Response (`200`):** `{ success: true, count, conversations }`

### `GET /api/chat/:studentId`
Fetch message history between the authenticated student and `:studentId`, and mark incoming messages as read.
- **Auth:** Protected
- **Response (`200`):** `{ success: true, partner, count, messages }`

---

## 6. Session Scheduling

### `POST /api/sessions`
Create a new session request with another student.
- **Auth:** Protected
- **Body:** `{ otherStudentId, skill, date, time, duration?, meetingDetails? }`
- **Response (`201`):** `{ success: true, session }`

### `GET /api/sessions`
Fetch all sessions where the authenticated student is a participant.
- **Auth:** Protected
- **Response (`200`):** `{ success: true, count, sessions }`

### `PUT /api/sessions/:id`
Reschedule or update status (`Pending`, `Accepted`, `Completed`, `Cancelled`) for a session (participants only; `Accepted` restricted to the invited student).
- **Auth:** Protected
- **Body:** `{ skill?, date?, time?, duration?, meetingDetails?, status? }`
- **Response (`200`):** `{ success: true, session }`

### `DELETE /api/sessions/:id`
Delete a session (participants only).
- **Auth:** Protected
- **Response (`200`):** `{ success: true, message }`

---

## 7. Reviews & Ratings

### `POST /api/reviews`
Submit a 1–5 rating and comment for another student (self-reviews are rejected with `400`).
- **Auth:** Protected
- **Body:** `{ reviewedStudentId, rating, comment, skill? }`
- **Response (`201`):** `{ success: true, review }`

### `GET /api/reviews`
Fetch community reviews with summary statistics (`averageRating`, `totalReviews`, `fiveStarCount`).
- **Auth:** Public (optional JWT)
- **Query Params:** `studentId`, `mine=true`
- **Response (`200`):** `{ success: true, averageRating, totalReviews, fiveStarCount, reviews }`

### `GET /api/reviews/:studentId`
Fetch all reviews and average rating for a specific student.
- **Auth:** Public
- **Response (`200`):** `{ success: true, student, averageRating, totalReviews, fiveStarCount, reviews }`

### `DELETE /api/reviews/:id`
Delete a review authored by the authenticated student.
- **Auth:** Protected
- **Response (`200`):** `{ success: true, message }`


## 8. Admin Module

All admin endpoints require a valid JWT for an account with `role: "admin"`. Configure `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the backend environment to create/promote the initial admin account at startup.

- `GET /api/admin/dashboard` — platform counts, recent student/skill/request/session activity, and the admin action log.
- `GET /api/admin/students?q=...` — search student accounts.
- `DELETE /api/admin/students/:id` — remove a student and related skills, requests, sessions, reviews and messages.
- `GET /api/admin/skills?q=...` — search/list skills.
- `DELETE /api/admin/skills/:id` — remove a skill and synchronize the owner's offered-skills list.
- `GET /api/admin/requests?status=Pending|Accepted|Rejected` — list platform requests.
- `DELETE /api/admin/requests/:id` — remove a request.
