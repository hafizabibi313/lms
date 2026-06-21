// controllers/materialController.js
const db   = require('../config/db');
const path = require('path');
const fs   = require('fs');

const send = (res, status, success, message, data = {}) =>
  res.status(status).json({ success, message, ...data });

// Helper — check if student/teacher is enrolled or owns the course
async function hasAccess(userId, role, courseId) {
  if (role === 'admin') return true;
  if (role === 'teacher') {
    const [rows] = await db.query(
      'SELECT course_id FROM courses WHERE course_id = ? AND teacher_id = ?',
      [courseId, userId]
    );
    return rows.length > 0;
  }
  // student
  const [rows] = await db.query(
    'SELECT enrollment_id FROM enrollments WHERE student_id = ? AND course_id = ? AND status = "active"',
    [userId, courseId]
  );
  return rows.length > 0;
}

// ─── GET ALL MATERIALS FOR A COURSE ──────────────────────────────
exports.getMaterials = async (req, res) => {
  try {
    const { courseId } = req.params;

    const access = await hasAccess(req.user.user_id, req.user.role, courseId);
    if (!access) return send(res, 403, false, 'You do not have access to this course.');

    const [materials] = await db.query(`
      SELECT m.*, u.full_name AS uploaded_by_name
      FROM course_materials m
      JOIN users u ON m.uploader_id = u.user_id
      WHERE m.course_id = ?
      ORDER BY m.section_name, m.uploaded_at DESC
    `, [courseId]);

    return send(res, 200, true, 'Materials fetched.', { data: materials, count: materials.length });
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error.');
  }
};

// ─── UPLOAD MATERIAL ─────────────────────────────────────────────
exports.uploadMaterial = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { section_name } = req.body;

    if (!req.file) return send(res, 400, false, 'No file uploaded.');

    const access = await hasAccess(req.user.user_id, req.user.role, courseId);
    if (!access) return send(res, 403, false, 'You do not have access to this course.');

    const filePath = `/uploads/${courseId}/${req.file.filename}`;

    const [result] = await db.query(
      `INSERT INTO course_materials
       (course_id, uploader_id, section_name, original_name, stored_name, file_path, file_type, file_size)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [courseId, req.user.user_id, section_name || null,
       req.file.originalname, req.file.filename,
       filePath, req.file.mimetype, req.file.size]
    );

    return send(res, 201, true, 'File uploaded successfully.', {
      data: {
        material_id:   result.insertId,
        original_name: req.file.originalname,
        file_type:     req.file.mimetype,
        file_size:     req.file.size,
        file_path:     filePath
      }
    });
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error uploading file.');
  }
};

// ─── DOWNLOAD MATERIAL ───────────────────────────────────────────
exports.downloadMaterial = async (req, res) => {
  try {
    const { materialId } = req.params;

    const [rows] = await db.query(
      'SELECT * FROM course_materials WHERE material_id = ?', [materialId]
    );
    if (!rows.length) return send(res, 404, false, 'File not found.');

    const material = rows[0];
    const access = await hasAccess(req.user.user_id, req.user.role, material.course_id);
    if (!access) return send(res, 403, false, 'Access denied.');

    const fullPath = path.join(__dirname, '..', material.file_path);
    if (!fs.existsSync(fullPath)) return send(res, 404, false, 'File not found on server.');

    // Increment download count
    await db.query(
      'UPDATE course_materials SET download_count = download_count + 1 WHERE material_id = ?',
      [materialId]
    );

    res.download(fullPath, material.original_name);
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error downloading file.');
  }
};

// ─── DELETE MATERIAL ─────────────────────────────────────────────
exports.deleteMaterial = async (req, res) => {
  try {
    const { materialId } = req.params;

    const [rows] = await db.query(
      'SELECT * FROM course_materials WHERE material_id = ?', [materialId]
    );
    if (!rows.length) return send(res, 404, false, 'Material not found.');

    const material = rows[0];

    // Only uploader, course teacher, or admin can delete
    const isTeacher = req.user.role === 'teacher';
    const isAdmin   = req.user.role === 'admin';
    const isUploader = material.uploader_id === req.user.user_id;

    if (!isUploader && !isAdmin) {
      if (isTeacher) {
        const [course] = await db.query(
          'SELECT teacher_id FROM courses WHERE course_id = ?', [material.course_id]
        );
        if (!course.length || course[0].teacher_id !== req.user.user_id) {
          return send(res, 403, false, 'You cannot delete this file.');
        }
      } else {
        return send(res, 403, false, 'You cannot delete this file.');
      }
    }

    // Delete file from disk
    const fullPath = path.join(__dirname, '..', material.file_path);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);

    await db.query('DELETE FROM course_materials WHERE material_id = ?', [materialId]);

    return send(res, 200, true, 'Material deleted successfully.');
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error.');
  }
};
