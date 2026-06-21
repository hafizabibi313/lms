// routes/feedbackRoutes.js
const express = require('express');
const router  = express.Router();
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');
const db = require('../config/db');

// POST — submit feedback
router.post('/', verifyToken, authorizeRoles('student'), async (req, res) => {
  const { course_id, rating, comment } = req.body;
  if (!course_id || !rating) return res.status(400).json({ success: false, message: 'course_id and rating required.' });
  await db.query(
    `INSERT INTO course_feedback (course_id, student_id, rating, comment) VALUES (?,?,?,?)
     ON DUPLICATE KEY UPDATE rating=VALUES(rating), comment=VALUES(comment)`,
    [course_id, req.user.user_id, rating, comment || null]
  );
  res.json({ success: true, message: 'Feedback submitted.' });
});

// GET — get feedback for a course
router.get('/course/:courseId', verifyToken, async (req, res) => {
  const [rows] = await db.query(
    `SELECT f.*, u.full_name FROM course_feedback f JOIN users u ON f.student_id=u.user_id WHERE f.course_id=? ORDER BY f.created_at DESC`,
    [req.params.courseId]
  );
  const [[avg]] = await db.query('SELECT ROUND(AVG(rating),1) AS avg_rating FROM course_feedback WHERE course_id=?', [req.params.courseId]);
  res.json({ success: true, data: rows, avg_rating: avg.avg_rating });
});

module.exports = router;
