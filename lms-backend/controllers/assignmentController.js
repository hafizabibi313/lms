// controllers/assignmentController.js
const db   = require('../config/db');
const path = require('path');
const fs   = require('fs');

const send = (res, status, success, message, data = {}) =>
  res.status(status).json({ success, message, ...data });

// ─── CREATE ASSIGNMENT (Teacher) ─────────────────────────────────
exports.createAssignment = async (req, res) => {
  try {
    const { course_id, title, description, due_date, max_marks, allow_resubmit } = req.body;

    if (!course_id || !title || !due_date) {
      return send(res, 400, false, 'Required: course_id, title, due_date.');
    }

    // Verify teacher owns course
    const [course] = await db.query(
      'SELECT teacher_id FROM courses WHERE course_id = ?', [course_id]
    );
    if (!course.length) return send(res, 404, false, 'Course not found.');
    if (course[0].teacher_id !== req.user.user_id) {
      return send(res, 403, false, 'You can only add assignments to your own courses.');
    }

    const attachmentPath = req.file
      ? `/uploads/${course_id}/${req.file.filename}`
      : null;

    const [result] = await db.query(
      `INSERT INTO assignments
       (course_id, teacher_id, title, description, due_date, max_marks, attachment_path, allow_resubmit)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [course_id, req.user.user_id, title, description || null,
       due_date, max_marks || 100, attachmentPath, allow_resubmit ? 1 : 0]
    );

    return send(res, 201, true, 'Assignment created successfully.', {
      data: { assignment_id: result.insertId, title, due_date, max_marks: max_marks || 100 }
    });
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GET ALL ASSIGNMENTS FOR A COURSE ────────────────────────────
exports.getCourseAssignments = async (req, res) => {
  try {
    const { courseId } = req.params;

    const [assignments] = await db.query(
      `SELECT a.*, u.full_name AS teacher_name,
              CASE WHEN NOW() > a.due_date THEN 1 ELSE 0 END AS is_expired
       FROM assignments a
       JOIN users u ON a.teacher_id = u.user_id
       WHERE a.course_id = ?
       ORDER BY a.due_date`,
      [courseId]
    );

    // If student — also show their submission status
    if (req.user.role === 'student') {
      for (let a of assignments) {
        const [sub] = await db.query(
          'SELECT submission_id, submitted_at, is_late, marks_obtained FROM submissions WHERE assignment_id = ? AND student_id = ?',
          [a.assignment_id, req.user.user_id]
        );
        a.my_submission = sub.length ? sub[0] : null;
      }
    }

    return send(res, 200, true, 'Assignments fetched.', { data: assignments });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── SUBMIT ASSIGNMENT (Student) ─────────────────────────────────
exports.submitAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;

    if (!req.file) return send(res, 400, false, 'No file uploaded.');

    const [assignment] = await db.query(
      'SELECT * FROM assignments WHERE assignment_id = ?', [assignmentId]
    );
    if (!assignment.length) return send(res, 404, false, 'Assignment not found.');

    const assign = assignment[0];

    // Check existing submission
    const [existing] = await db.query(
      'SELECT * FROM submissions WHERE assignment_id = ? AND student_id = ?',
      [assignmentId, req.user.user_id]
    );

    if (existing.length && !assign.allow_resubmit) {
      return send(res, 409, false, 'You have already submitted this assignment.');
    }

    const isLate     = new Date() > new Date(assign.due_date) ? 1 : 0;
    const filePath   = `/uploads/${assign.course_id}/${req.file.filename}`;

    if (existing.length && assign.allow_resubmit) {
      // Update existing submission
      await db.query(
        `UPDATE submissions SET file_name=?, file_path=?, submitted_at=NOW(), is_late=?,
         marks_obtained=NULL, feedback=NULL, graded_at=NULL
         WHERE assignment_id=? AND student_id=?`,
        [req.file.originalname, filePath, isLate, assignmentId, req.user.user_id]
      );
    } else {
      // New submission
      await db.query(
        `INSERT INTO submissions (assignment_id, student_id, file_name, file_path, is_late)
         VALUES (?, ?, ?, ?, ?)`,
        [assignmentId, req.user.user_id, req.file.originalname, filePath, isLate]
      );
    }

    return send(res, 201, true,
      isLate ? '⚠️ Submitted successfully (marked as LATE).' : '✅ Assignment submitted successfully.',
      { data: { is_late: isLate, submitted_at: new Date() } }
    );
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GET ALL SUBMISSIONS (Teacher) ───────────────────────────────
exports.getSubmissions = async (req, res) => {
  try {
    const { assignmentId } = req.params;

    const [submissions] = await db.query(`
      SELECT s.*, u.full_name, u.email
      FROM submissions s
      JOIN users u ON s.student_id = u.user_id
      WHERE s.assignment_id = ?
      ORDER BY s.submitted_at
    `, [assignmentId]);

    return send(res, 200, true, 'Submissions fetched.', {
      data: submissions,
      count: submissions.length
    });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GRADE SUBMISSION (Teacher) ──────────────────────────────────
exports.gradeSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const { marks_obtained, feedback } = req.body;

    if (marks_obtained === undefined) {
      return send(res, 400, false, 'marks_obtained is required.');
    }

    const [sub] = await db.query(
      'SELECT s.*, a.max_marks FROM submissions s JOIN assignments a ON s.assignment_id = a.assignment_id WHERE s.submission_id = ?',
      [submissionId]
    );
    if (!sub.length) return send(res, 404, false, 'Submission not found.');

    if (marks_obtained > sub[0].max_marks) {
      return send(res, 400, false, `Marks cannot exceed maximum marks (${sub[0].max_marks}).`);
    }

    await db.query(
      `UPDATE submissions SET marks_obtained=?, feedback=?, graded_at=NOW(), graded_by=?
       WHERE submission_id=?`,
      [marks_obtained, feedback || null, req.user.user_id, submissionId]
    );

    return send(res, 200, true, 'Submission graded successfully.');
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};
