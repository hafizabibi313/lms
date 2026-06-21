# 🎓 LMS Backend — Online Education System
## Setup & Run Guide

---

## 📋 Prerequisites

Install these before starting:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | v18+ | https://nodejs.org |
| MySQL | 8.0+ | https://dev.mysql.com/downloads/ |
| Git | Any | https://git-scm.com |
| Postman | Any | https://postman.com (for API testing) |

---

## 🚀 Step-by-Step Setup

### Step 1 — Clone / Download Project
```bash
# If using Git:
git clone <your-repo-url>
cd lms-backend

# Or just open the folder in VS Code
```

### Step 2 — Install Dependencies
```bash
npm install
```

### Step 3 — Setup MySQL Database
```bash
# Open MySQL command line:
mysql -u root -p

# Run the schema file:
source /path/to/lms-backend/database.sql

# OR directly:
mysql -u root -p < database.sql
```

### Step 4 — Configure Environment Variables
```bash
# Copy the example file:
cp .env.example .env

# Open .env and fill in your values:
# - DB_PASSWORD = your MySQL root password
# - JWT_SECRET  = any long random string (32+ characters)
# - SMTP_USER   = your Gmail address
# - SMTP_PASS   = your Gmail App Password
```

**How to get Gmail App Password:**
1. Go to Google Account Settings
2. Security → 2-Step Verification (enable it)
3. App passwords → Select "Mail" → Generate
4. Copy the 16-character password into SMTP_PASS

### Step 5 — Start the Server
```bash
# Development mode (auto-restart on file change):
npm run dev

# Production mode:
npm start
```

### Step 6 — Test the API
Open Postman and test:
```
GET  http://localhost:5000/api/v1/health
```
You should see:
```json
{
  "success": true,
  "message": "LMS API is running",
  "version": "1.0.0"
}
```

---

## 📁 Project Structure

```
lms-backend/
├── config/
│   └── db.js              ← MySQL connection pool
├── controllers/
│   ├── authController.js  ← Register, Login, Forgot Password
│   └── courseController.js← Course CRUD + Enrollment
├── middleware/
│   ├── authMiddleware.js  ← JWT verification + Role check
│   └── uploadMiddleware.js← Multer file upload handling
├── models/                ← (Add query functions here later)
├── routes/
│   ├── authRoutes.js      ← /api/v1/auth/*
│   ├── userRoutes.js      ← /api/v1/users/*
│   ├── courseRoutes.js    ← /api/v1/courses/*
│   └── ... (Phase 3)
├── uploads/               ← Uploaded files stored here
├── logs/                  ← Error & access logs
├── database.sql           ← Complete DB schema (run once)
├── .env.example           ← Copy to .env and configure
├── server.js              ← Main entry point
└── package.json
```

---

## 🔗 API Endpoints (Phase 1 & 2)

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/auth/register | Register new user |
| POST | /api/v1/auth/login | Login & get JWT token |
| POST | /api/v1/auth/logout | Logout |
| POST | /api/v1/auth/forgot-password | Send reset email |
| POST | /api/v1/auth/reset-password | Reset with token |
| GET  | /api/v1/auth/verify-email/:token | Verify email |
| GET  | /api/v1/auth/me | Get current user |

### Courses
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /api/v1/courses | Public | Browse all courses |
| GET | /api/v1/courses/:id | Public | Course detail |
| POST | /api/v1/courses | Teacher | Create course |
| PUT | /api/v1/courses/:id | Teacher | Update course |
| DELETE | /api/v1/courses/:id | Teacher | Delete course |
| POST | /api/v1/courses/:id/enroll | Student | Enroll |
| GET | /api/v1/courses/my/list | Any | My courses |

---

## 🧪 Testing with Postman

### Register:
```json
POST /api/v1/auth/register
{
  "full_name": "Ahmed Ali",
  "email": "ahmed@test.com",
  "password": "Test1234",
  "role": "student"
}
```

### Login:
```json
POST /api/v1/auth/login
{
  "email": "ahmed@test.com",
  "password": "Test1234"
}
```
Copy the token from response.

### Use Token:
In Postman → Headers:
```
Authorization: Bearer <your_token_here>
```

---

## 🔐 Default Admin Account
```
Email:    admin@lms.com
Password: password
```
⚠️ **Change this immediately after first login!**

---

## 🗺️ Development Phases

| Phase | Status | Contents |
|-------|--------|----------|
| ✅ Phase 1 | Done | Project setup, Database, Config |
| ✅ Phase 1 | Done | Auth routes & controllers |
| ✅ Phase 1 | Done | Course routes & controllers |
| 🔜 Phase 2 | Next | File upload, Quiz, Assignments |
| 🔜 Phase 3 | Later | Attendance, Grades, Messaging |
| 🔜 Phase 4 | Later | Frontend (HTML/CSS/JS) |
