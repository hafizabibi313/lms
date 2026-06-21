// routes/assignmentRoutes.js
const express = require('express');
const router  = express.Router();
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadMaterial } = require('../middleware/uploadMiddleware');
const ctrl = require('../controllers/assignmentController');

router.get('/course/:courseId',          verifyToken, ctrl.getCourseAssignments);
router.post('/',                         verifyToken, authorizeRoles('teacher'), uploadMaterial, ctrl.createAssignment);
router.post('/:assignmentId/submit',     verifyToken, authorizeRoles('student'), uploadMaterial, ctrl.submitAssignment);
router.get('/:assignmentId/submissions', verifyToken, authorizeRoles('teacher','admin'), ctrl.getSubmissions);
router.put('/submissions/:submissionId/grade', verifyToken, authorizeRoles('teacher'), ctrl.gradeSubmission);

module.exports = router;
