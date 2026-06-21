// routes/attendanceRoutes.js
const express = require('express');
const router  = express.Router();
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');
const ctrl = require('../controllers/attendanceController');

router.post('/',                              verifyToken, authorizeRoles('teacher'), ctrl.markAttendance);
router.get('/course/:courseId',               verifyToken, ctrl.getAttendanceReport);
router.get('/course/:courseId/session/:date', verifyToken, ctrl.getSessionAttendance);
router.get('/course/:courseId/my',            verifyToken, authorizeRoles('student'), ctrl.getMyAttendance);

module.exports = router;
