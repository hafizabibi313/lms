// routes/quizRoutes.js
const express = require('express');
const router  = express.Router();
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');
const ctrl = require('../controllers/quizController');

// GET    /api/v1/quizzes/course/:courseId     — all quizzes for a course
router.get('/course/:courseId',   verifyToken, ctrl.getCourseQuizzes);

// POST   /api/v1/quizzes                     — create quiz (teacher)
router.post('/',                  verifyToken, authorizeRoles('teacher'), ctrl.createQuiz);

// GET    /api/v1/quizzes/:quizId             — get quiz with questions
router.get('/:quizId',            verifyToken, ctrl.getQuiz);

// POST   /api/v1/quizzes/:quizId/submit      — submit quiz (student)
router.post('/:quizId/submit',    verifyToken, authorizeRoles('student'), ctrl.submitQuiz);

// GET    /api/v1/quizzes/:quizId/results     — get results
router.get('/:quizId/results',    verifyToken, ctrl.getQuizResults);

// POST   /api/v1/quizzes/:quizId/questions      — add question (teacher)
router.post('/:quizId/questions',          verifyToken, authorizeRoles('teacher'), ctrl.addQuestion);

// PUT    /api/v1/quizzes/:quizId               — update quiz settings (teacher)
router.put('/:quizId',                     verifyToken, authorizeRoles('teacher'), ctrl.updateQuiz);

// DELETE /api/v1/quizzes/:quizId               — delete quiz (teacher/admin)
router.delete('/:quizId',                  verifyToken, authorizeRoles('teacher','admin'), ctrl.deleteQuiz);

// PUT    /api/v1/quizzes/questions/:questionId — update question
router.put('/questions/:questionId',       verifyToken, authorizeRoles('teacher'), ctrl.updateQuestion);

// DELETE /api/v1/quizzes/questions/:questionId — delete question
router.delete('/questions/:questionId',    verifyToken, authorizeRoles('teacher'), ctrl.deleteQuestion);

module.exports = router;
