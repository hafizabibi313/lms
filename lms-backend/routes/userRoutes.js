// routes/userRoutes.js
const express = require('express');
const router  = express.Router();
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadProfile } = require('../middleware/uploadMiddleware');
const db = require('../config/db');

// GET /api/v1/users/profile
router.get('/profile', verifyToken, async (req, res) => {
  const [rows] = await db.query(
    'SELECT user_id,full_name,email,role,profile_picture,bio,is_verified,created_at FROM users WHERE user_id=?',
    [req.user.user_id]
  );
  res.json({ success: true, data: rows[0] });
});

// GET /api/v1/users/all — get all users for messaging (any logged-in user)
router.get('/all', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT user_id, full_name, email, role, profile_picture
       FROM users
       WHERE user_id != ? AND is_active = 1
       ORDER BY role, full_name`,
      [req.user.user_id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// PUT /api/v1/users/profile
router.put('/profile', verifyToken, uploadProfile, async (req, res) => {
  const { full_name, bio } = req.body;
  const pic = req.file ? `/uploads/profiles/${req.file.filename}` : undefined;
  const sets = [];
  const vals = [];
  if (full_name) { sets.push('full_name=?'); vals.push(full_name); }
  if (bio !== undefined) { sets.push('bio=?'); vals.push(bio); }
  if (pic) { sets.push('profile_picture=?'); vals.push(pic); }
  if (sets.length) {
    vals.push(req.user.user_id);
    await db.query(`UPDATE users SET ${sets.join(',')} WHERE user_id=?`, vals);
  }
  res.json({ success: true, message: 'Profile updated.' });
});

module.exports = router;
