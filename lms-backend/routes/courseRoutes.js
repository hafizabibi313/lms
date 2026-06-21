// routes/courseRoutes.js

const express    = require('express');
const router     = express.Router();
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadThumbnail } = require('../middleware/uploadMiddleware');
const courseController    = require('../controllers/courseController');

// ── Public ────────────────────────────────────────────────────────
// GET  /api/v1/courses              — browse all open courses
router.get('/', courseController.getAllCourses);

// GET  /api/v1/courses/:id          — course detail (public)
router.get('/:id', courseController.getCourseById);

// ── Teacher only ──────────────────────────────────────────────────
// POST /api/v1/courses              — create course
router.post('/',
  verifyToken,
  authorizeRoles('teacher'),
  uploadThumbnail,
  courseController.createCourse
);

// PUT  /api/v1/courses/:id          — update course
router.put('/:id',
  verifyToken,
  authorizeRoles('teacher'),
  uploadThumbnail,
  courseController.updateCourse
);

// DELETE /api/v1/courses/:id        — delete course
router.delete('/:id',
  verifyToken,
  authorizeRoles('teacher', 'admin'),
  courseController.deleteCourse
);

// GET  /api/v1/courses/:id/students — list enrolled students
router.get('/:id/students',
  verifyToken,
  authorizeRoles('teacher', 'admin'),
  courseController.getEnrolledStudents
);

// DELETE /api/v1/courses/:id/students/:studentId — remove student
router.delete('/:id/students/:studentId',
  verifyToken,
  authorizeRoles('teacher'),
  courseController.removeStudent
);

// ── Student only ──────────────────────────────────────────────────
// POST /api/v1/courses/:id/enroll   — enroll in course
router.post('/:id/enroll',
  verifyToken,
  authorizeRoles('student'),
  courseController.enrollStudent
);

// DELETE /api/v1/courses/:id/unenroll — drop course
router.delete('/:id/unenroll',
  verifyToken,
  authorizeRoles('student'),
  courseController.unenrollStudent
);

// ── Authenticated — my courses ────────────────────────────────────
// GET /api/v1/courses/my/list       — teacher: my courses / student: enrolled
router.get('/my/list',
  verifyToken,
  courseController.getMyCourses
);

module.exports = router;
