// controllers/authController.js

const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const crypto  = require('crypto');
const db      = require('../config/db');

// ─── HELPERS ─────────────────────────────────────────────────────

const generateToken = (user) => jwt.sign(
  { user_id: user.user_id, full_name: user.full_name, email: user.email, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: process.env.JWT_EXPIRY || '24h' }
);

const sendResponse = (res, status, success, message, data = {}) =>
  res.status(status).json({ success, message, ...data });

// Simple email sender (you'll configure Nodemailer separately)
const sendEmail = async (to, subject, html) => {
  // TODO: plug in Nodemailer here (config/mailer.js in Phase 2)
  console.log(`📧 Email to: ${to} | Subject: ${subject}`);
};

// ─── REGISTER ────────────────────────────────────────────────────
exports.register = async (req, res) => {
  try {
    const { full_name, email, password, role } = req.body;

    // 1. Validate required fields
    if (!full_name || !email || !password || !role) {
      return sendResponse(res, 400, false, 'All fields are required: full_name, email, password, role.');
    }

    // 2. Validate role
    if (!['teacher', 'student'].includes(role)) {
      return sendResponse(res, 400, false, 'Role must be either "teacher" or "student".');
    }

    // 3. Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return sendResponse(res, 400, false, 'Invalid email format.');
    }

    // 4. Validate password strength
    if (password.length < 8) {
      return sendResponse(res, 400, false, 'Password must be at least 8 characters long.');
    }

    // 5. Check for duplicate email
    const [existing] = await db.query('SELECT user_id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return sendResponse(res, 409, false, 'This email is already registered.');
    }

    // 6. Hash password
    const rounds      = parseInt(process.env.BCRYPT_ROUNDS) || 10;
    const passwordHash = await bcrypt.hash(password, rounds);

    // 7. Generate email verification token
    const verifyToken = crypto.randomBytes(32).toString('hex');

    // 8. Insert user
    const [result] = await db.query(
      `INSERT INTO users (full_name, email, password_hash, role, verify_token)
       VALUES (?, ?, ?, ?, ?)`,
      [full_name.trim(), email.toLowerCase().trim(), passwordHash, role, verifyToken]
    );

    // 9. Send verification email
    const verifyUrl = `${process.env.FRONTEND_URL}/verify-email/${verifyToken}`;
    await sendEmail(
      email,
      'Verify your LMS account',
      `<h2>Welcome to LMS, ${full_name}!</h2>
       <p>Click the link below to verify your email:</p>
       <a href="${verifyUrl}">${verifyUrl}</a>
       <p>This link expires in 24 hours.</p>`
    );

    return sendResponse(res, 201, true,
      'Registration successful! Please check your email to verify your account.',
      { data: { user_id: result.insertId, email, role } }
    );

  } catch (err) {
    console.error('Register Error:', err);
    return sendResponse(res, 500, false, 'Server error during registration.');
  }
};

// ─── LOGIN ───────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendResponse(res, 400, false, 'Email and password are required.');
    }

    // 1. Find user
    const [rows] = await db.query(
      'SELECT * FROM users WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    // Generic message — don't reveal if email exists
    const invalidMsg = 'Invalid email or password.';
    if (rows.length === 0) return sendResponse(res, 401, false, invalidMsg);

    const user = rows[0];

    // 2. Check active status
    if (!user.is_active) {
      return sendResponse(res, 403, false, 'Your account has been deactivated. Contact admin.');
    }

    // 3. Check if account is locked
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      const remaining = Math.ceil((new Date(user.locked_until) - new Date()) / 60000);
      return sendResponse(res, 429, false,
        `Account locked. Try again in ${remaining} minute(s).`
      );
    }

    // 4. Compare password
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      // Increment failed attempts
      const newFails = user.failed_logins + 1;
      const maxFails = parseInt(process.env.MAX_LOGIN_ATTEMPTS) || 5;
      const lockMins = parseInt(process.env.LOCK_TIME_MINUTES)  || 15;

      if (newFails >= maxFails) {
        const lockUntil = new Date(Date.now() + lockMins * 60 * 1000);
        await db.query(
          'UPDATE users SET failed_logins = ?, locked_until = ? WHERE user_id = ?',
          [newFails, lockUntil, user.user_id]
        );
        return sendResponse(res, 429, false,
          `Too many failed attempts. Account locked for ${lockMins} minutes.`
        );
      }

      await db.query(
        'UPDATE users SET failed_logins = ? WHERE user_id = ?',
        [newFails, user.user_id]
      );
      return sendResponse(res, 401, false, invalidMsg);
    }

    // 5. Successful login — reset counters
    await db.query(
      'UPDATE users SET failed_logins = 0, locked_until = NULL WHERE user_id = ?',
      [user.user_id]
    );

    // 6. Generate JWT
    const token = generateToken(user);

    // 7. Return token + profile (never return password_hash)
    return sendResponse(res, 200, true, 'Login successful.', {
      token,
      data: {
        user_id:         user.user_id,
        full_name:       user.full_name,
        email:           user.email,
        role:            user.role,
        profile_picture: user.profile_picture,
        is_verified:     user.is_verified,
      }
    });

  } catch (err) {
    console.error('Login Error:', err);
    return sendResponse(res, 500, false, 'Server error during login.');
  }
};

// ─── LOGOUT ──────────────────────────────────────────────────────
exports.logout = async (req, res) => {
  // With JWT, logout is handled client-side by deleting the token.
  // For server-side invalidation, you'd maintain a token blacklist.
  return sendResponse(res, 200, true, 'Logged out successfully.');
};

// ─── FORGOT PASSWORD ─────────────────────────────────────────────
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return sendResponse(res, 400, false, 'Email is required.');

    const [rows] = await db.query('SELECT user_id, full_name FROM users WHERE email = ?', [email.toLowerCase().trim()]);

    // Always return success to prevent email enumeration
    const successMsg = 'If this email is registered, a reset link has been sent.';
    if (rows.length === 0) return sendResponse(res, 200, true, successMsg);

    const user        = rows[0];
    const resetToken  = crypto.randomBytes(32).toString('hex');
    const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db.query(
      'UPDATE users SET reset_token = ?, reset_expires = ? WHERE user_id = ?',
      [resetToken, resetExpiry, user.user_id]
    );

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    await sendEmail(
      email,
      'Password Reset Request — LMS',
      `<h2>Password Reset</h2>
       <p>Hi ${user.full_name},</p>
       <p>Click the link below to reset your password. This link expires in 1 hour:</p>
       <a href="${resetUrl}">${resetUrl}</a>
       <p>If you did not request this, please ignore this email.</p>`
    );

    return sendResponse(res, 200, true, successMsg);

  } catch (err) {
    console.error('Forgot Password Error:', err);
    return sendResponse(res, 500, false, 'Server error.');
  }
};

// ─── RESET PASSWORD ──────────────────────────────────────────────
exports.resetPassword = async (req, res) => {
  try {
    const { token, new_password } = req.body;
    if (!token || !new_password) {
      return sendResponse(res, 400, false, 'Token and new_password are required.');
    }
    if (new_password.length < 8) {
      return sendResponse(res, 400, false, 'Password must be at least 8 characters.');
    }

    const [rows] = await db.query(
      'SELECT user_id FROM users WHERE reset_token = ? AND reset_expires > NOW()',
      [token]
    );

    if (rows.length === 0) {
      return sendResponse(res, 400, false, 'Invalid or expired reset token.');
    }

    const hashedPassword = await bcrypt.hash(new_password, parseInt(process.env.BCRYPT_ROUNDS) || 10);
    await db.query(
      'UPDATE users SET password_hash = ?, reset_token = NULL, reset_expires = NULL WHERE user_id = ?',
      [hashedPassword, rows[0].user_id]
    );

    return sendResponse(res, 200, true, 'Password reset successful. Please login.');

  } catch (err) {
    console.error('Reset Password Error:', err);
    return sendResponse(res, 500, false, 'Server error.');
  }
};

// ─── VERIFY EMAIL ────────────────────────────────────────────────
exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    const [rows] = await db.query(
      'SELECT user_id FROM users WHERE verify_token = ?', [token]
    );

    if (rows.length === 0) {
      return sendResponse(res, 400, false, 'Invalid verification link.');
    }

    await db.query(
      'UPDATE users SET is_verified = 1, verify_token = NULL WHERE user_id = ?',
      [rows[0].user_id]
    );

    return sendResponse(res, 200, true, 'Email verified successfully! You can now login.');

  } catch (err) {
    console.error('Verify Email Error:', err);
    return sendResponse(res, 500, false, 'Server error.');
  }
};

// ─── GET CURRENT USER ────────────────────────────────────────────
exports.getMe = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT user_id, full_name, email, role, profile_picture, bio, is_verified, created_at FROM users WHERE user_id = ?',
      [req.user.user_id]
    );

    if (rows.length === 0) {
      return sendResponse(res, 404, false, 'User not found.');
    }

    return sendResponse(res, 200, true, 'User profile fetched.', { data: rows[0] });

  } catch (err) {
    console.error('GetMe Error:', err);
    return sendResponse(res, 500, false, 'Server error.');
  }
};
