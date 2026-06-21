// routes/adminRoutes.js
const express = require('express');
const router  = express.Router();
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');
const db = require('../config/db');

// GET stats
router.get('/stats', verifyToken, authorizeRoles('admin'), async (req, res) => {
  const [[users]]   = await db.query('SELECT COUNT(*) AS total, SUM(role="teacher") AS teachers, SUM(role="student") AS students FROM users');
  const [[courses]] = await db.query('SELECT COUNT(*) AS total FROM courses');
  const [[enrolls]] = await db.query('SELECT COUNT(*) AS total FROM enrollments');
  res.json({ success: true, data: { users, courses: courses.total, enrollments: enrolls.total } });
});

// GET all users
router.get('/users', verifyToken, authorizeRoles('admin'), async (req, res) => {
  const [rows] = await db.query('SELECT user_id,full_name,email,role,is_active,created_at FROM users ORDER BY created_at DESC');
  res.json({ success: true, data: rows });
});

// PATCH toggle user active
router.patch('/users/:id/toggle', verifyToken, authorizeRoles('admin'), async (req, res) => {
  await db.query('UPDATE users SET is_active = NOT is_active WHERE user_id = ?', [req.params.id]);
  res.json({ success: true, message: 'User status toggled.' });
});

module.exports = router;
