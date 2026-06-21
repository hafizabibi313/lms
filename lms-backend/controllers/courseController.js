// controllers/courseController.js

const db   = require('../config/db');
const path = require('path');
const fs   = require('fs');

const send = (res, status, success, message, data = {}) =>
  res.status(status).json({ success, message, ...data });

// ─── GET ALL COURSES (public browse) ─────────────────────────────
exports.getAllCourses = async (req, res) => {
  try {
    const { search, category, page = 1, limit = 12 } = req.query;
    const offset = (page - 1) * limit;

    let sql = `
      SELECT c.course_id, c.title, c.description, c.category,
             c.thumbnail_path, c.enrollment_status, c.created_at,
             u.full_name AS teacher_name,
             COUNT(DISTINCT e.enrollment_id) AS enrolled_count,
             ROUND(AVG(f.rating), 1)         AS avg_rating,
             COUNT(DISTINCT f.feedback_id)   AS review_count
      FROM courses c
      JOIN users u ON c.teacher_id = u.user_id
      LEFT JOIN enrollments e ON c.course_id = e.course_id AND e.status = 'active'
      LEFT JOIN course_feedback f ON c.course_id = f.course_id
      WHERE c.enrollment_status = 'open'
    `;
    const params = [];

    if (search) {
      sql += ' AND (c.title LIKE ? OR c.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (category) {
      sql += ' AND c.category = ?';
      params.push(category);
    }

    sql += ' GROUP BY c.course_id ORDER BY c.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [courses] = await db.query(sql, params);

    // Total count for pagination
    const [[{ total }]] = await db.query(
      'SELECT COUNT(*) AS total FROM courses WHERE enrollment_status = "open"'
    );

    return send(res, 200, true, 'Courses fetched.', {
      data: courses,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error fetching courses.');
  }
};

// ─── GET SINGLE COURSE ───────────────────────────────────────────
exports.getCourseById = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.*, u.full_name AS teacher_name, u.profile_picture AS teacher_pic,
             COUNT(DISTINCT e.enrollment_id) AS enrolled_count,
             ROUND(AVG(f.rating), 1) AS avg_rating
      FROM courses c
      JOIN users u ON c.teacher_id = u.user_id
      LEFT JOIN enrollments e ON c.course_id = e.course_id
      LEFT JOIN course_feedback f ON c.course_id = f.course_id
      WHERE c.course_id = ?
      GROUP BY c.course_id
    `, [req.params.id]);

    if (!rows.length) return send(res, 404, false, 'Course not found.');
    return send(res, 200, true, 'Course fetched.', { data: rows[0] });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── CREATE COURSE (teacher) ─────────────────────────────────────
exports.createCourse = async (req, res) => {
  try {
    const { title, description, category, enrollment_status, start_date, end_date } = req.body;

    if (!title) return send(res, 400, false, 'Course title is required.');

    const thumbnailPath = req.file
      ? `/uploads/thumbnails/${req.file.filename}`
      : null;

    const [result] = await db.query(
      `INSERT INTO courses (teacher_id, title, description, category, thumbnail_path, enrollment_status, start_date, end_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.user_id, title.trim(), description || null, category || null,
       thumbnailPath, enrollment_status || 'open', start_date || null, end_date || null]
    );

    return send(res, 201, true, 'Course created successfully.', {
      data: { course_id: result.insertId, title, enrollment_status }
    });
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error creating course.');
  }
};

// ─── UPDATE COURSE (teacher — owner only) ────────────────────────
exports.updateCourse = async (req, res) => {
  try {
    const { id } = req.params;

    // Ownership check
    const [rows] = await db.query(
      'SELECT * FROM courses WHERE course_id = ?', [id]
    );
    if (!rows.length) return send(res, 404, false, 'Course not found.');
    if (rows[0].teacher_id !== req.user.user_id && req.user.role !== 'admin') {
      return send(res, 403, false, 'You can only edit your own courses.');
    }

    const { title, description, category, enrollment_status, start_date, end_date } = req.body;
    const thumbnailPath = req.file
      ? `/uploads/thumbnails/${req.file.filename}`
      : rows[0].thumbnail_path;

    await db.query(
      `UPDATE courses SET title=?, description=?, category=?, thumbnail_path=?,
       enrollment_status=?, start_date=?, end_date=? WHERE course_id=?`,
      [title || rows[0].title, description ?? rows[0].description,
       category ?? rows[0].category, thumbnailPath,
       enrollment_status || rows[0].enrollment_status,
       start_date || rows[0].start_date, end_date || rows[0].end_date, id]
    );

    return send(res, 200, true, 'Course updated successfully.');
  } catch (err) {
    return send(res, 500, false, 'Server error updating course.');
  }
};

// ─── DELETE COURSE ───────────────────────────────────────────────
exports.deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query('SELECT * FROM courses WHERE course_id = ?', [id]);

    if (!rows.length) return send(res, 404, false, 'Course not found.');
    if (rows[0].teacher_id !== req.user.user_id && req.user.role !== 'admin') {
      return send(res, 403, false, 'You can only delete your own courses.');
    }

    // Delete thumbnail file if exists
    if (rows[0].thumbnail_path) {
      const fullPath = path.join(__dirname, '..', rows[0].thumbnail_path);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }

    await db.query('DELETE FROM courses WHERE course_id = ?', [id]);
    return send(res, 200, true, 'Course deleted successfully.');
  } catch (err) {
    return send(res, 500, false, 'Server error deleting course.');
  }
};

// ─── ENROLL STUDENT ──────────────────────────────────────────────
exports.enrollStudent = async (req, res) => {
  try {
    const { id: courseId } = req.params;

    const [course] = await db.query(
      'SELECT * FROM courses WHERE course_id = ?', [courseId]
    );
    if (!course.length) return send(res, 404, false, 'Course not found.');
    if (course[0].enrollment_status === 'closed') {
      return send(res, 400, false, 'This course is not accepting enrollments.');
    }

    // Check already enrolled
    const [existing] = await db.query(
      'SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?',
      [req.user.user_id, courseId]
    );
    if (existing.length) return send(res, 409, false, 'You are already enrolled in this course.');

    await db.query(
      'INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)',
      [req.user.user_id, courseId]
    );

    return send(res, 201, true, 'Enrolled successfully!');
  } catch (err) {
    return send(res, 500, false, 'Server error enrolling.');
  }
};

// ─── UNENROLL STUDENT ────────────────────────────────────────────
exports.unenrollStudent = async (req, res) => {
  try {
    await db.query(
      'UPDATE enrollments SET status = "dropped" WHERE student_id = ? AND course_id = ?',
      [req.user.user_id, req.params.id]
    );
    return send(res, 200, true, 'Unenrolled from course.');
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GET ENROLLED STUDENTS ───────────────────────────────────────
exports.getEnrolledStudents = async (req, res) => {
  try {
    const [students] = await db.query(`
      SELECT u.user_id, u.full_name, u.email, u.profile_picture, e.enrolled_at, e.status
      FROM enrollments e
      JOIN users u ON e.student_id = u.user_id
      WHERE e.course_id = ? AND e.status = 'active'
      ORDER BY u.full_name
    `, [req.params.id]);

    return send(res, 200, true, 'Students fetched.', { data: students, count: students.length });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── REMOVE STUDENT FROM COURSE ──────────────────────────────────
exports.removeStudent = async (req, res) => {
  try {
    await db.query(
      'UPDATE enrollments SET status = "dropped" WHERE course_id = ? AND student_id = ?',
      [req.params.id, req.params.studentId]
    );
    return send(res, 200, true, 'Student removed from course.');
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GET MY COURSES ──────────────────────────────────────────────
exports.getMyCourses = async (req, res) => {
  try {
    let rows;
    if (req.user.role === 'teacher') {
      [rows] = await db.query(
        `SELECT c.*, COUNT(e.enrollment_id) AS enrolled_count
         FROM courses c
         LEFT JOIN enrollments e ON c.course_id = e.course_id AND e.status='active'
         WHERE c.teacher_id = ?
         GROUP BY c.course_id
         ORDER BY c.created_at DESC`,
        [req.user.user_id]
      );
    } else {
      [rows] = await db.query(
        `SELECT c.*, u.full_name AS teacher_name, e.enrolled_at
         FROM enrollments e
         JOIN courses c ON e.course_id = c.course_id
         JOIN users u ON c.teacher_id = u.user_id
         WHERE e.student_id = ? AND e.status = 'active'
         ORDER BY e.enrolled_at DESC`,
        [req.user.user_id]
      );
    }
    return send(res, 200, true, 'Courses fetched.', { data: rows });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};
