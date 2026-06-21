// routes/gradeRoutes.js
const express = require('express');
const router  = express.Router();
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');
const ctrl = require('../controllers/gradeController');

router.post('/course/:courseId/compute',                  verifyToken, authorizeRoles('teacher'), ctrl.computeGrades);
router.get('/course/:courseId',                           verifyToken, ctrl.getGradeBook);
router.get('/course/:courseId/my',                        verifyToken, authorizeRoles('student'), ctrl.getMyGrade);
router.put('/course/:courseId/student/:studentId/manual', verifyToken, authorizeRoles('teacher'), ctrl.updateManualMarks);

module.exports = router;
