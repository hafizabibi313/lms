// controllers/gradeController.js
const db = require('../config/db');

const send = (res, status, success, message, data = {}) =>
  res.status(status).json({ success, message, ...data });

// Letter grade calculator
function getLetterGrade(percentage) {
  if (percentage >= 90) return 'A';
  if (percentage >= 80) return 'B';
  if (percentage >= 70) return 'C';
  if (percentage >= 60) return 'D';
  return 'F';
}

// ─── COMPUTE & UPDATE GRADES FOR ALL STUDENTS IN A COURSE ────────
exports.computeGrades = async (req, res) => {
  try {
    const { courseId } = req.params;

    // Get all enrolled students
    const [students] = await db.query(
      'SELECT student_id FROM enrollments WHERE course_id = ? AND status = "active"',
      [courseId]
    );

    for (const { student_id } of students) {
      // Quiz total
      const [[quizResult]] = await db.query(`
        SELECT COALESCE(SUM(qa.score), 0) AS quiz_total
        FROM quiz_attempts qa
        JOIN quizzes q ON qa.quiz_id = q.quiz_id
        WHERE q.course_id = ? AND qa.student_id = ?
      `, [courseId, student_id]);

      // Assignment total
      const [[assignResult]] = await db.query(`
        SELECT COALESCE(SUM(s.marks_obtained), 0) AS assign_total
        FROM submissions s
        JOIN assignments a ON s.assignment_id = a.assignment_id
        WHERE a.course_id = ? AND s.student_id = ? AND s.marks_obtained IS NOT NULL
      `, [courseId, student_id]);

      // Max possible marks
      const [[maxQuiz]] = await db.query(
        'SELECT COALESCE(SUM(total_marks), 0) AS max FROM quizzes WHERE course_id = ?', [courseId]
      );
      const [[maxAssign]] = await db.query(
        'SELECT COALESCE(SUM(max_marks), 0) AS max FROM assignments WHERE course_id = ?', [courseId]
      );

      const quizTotal   = parseFloat(quizResult.quiz_total)    || 0;
      const assignTotal = parseFloat(assignResult.assign_total) || 0;
      const totalMarks  = quizTotal + assignTotal;
      const maxMarks    = (parseFloat(maxQuiz.max) || 0) + (parseFloat(maxAssign.max) || 0);
      const percentage  = maxMarks > 0 ? parseFloat(((totalMarks / maxMarks) * 100).toFixed(2)) : 0;
      const gradeLetter = getLetterGrade(percentage);

      // Upsert grade
      await db.query(`
        INSERT INTO grades (course_id, student_id, quiz_total, assignment_total, total_marks, percentage, grade_letter)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          quiz_total=VALUES(quiz_total), assignment_total=VALUES(assignment_total),
          total_marks=VALUES(total_marks), percentage=VALUES(percentage), grade_letter=VALUES(grade_letter)
      `, [courseId, student_id, quizTotal, assignTotal, totalMarks, percentage, gradeLetter]);
    }

    return send(res, 200, true, 'Grades computed for all students.');
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error computing grades.');
  }
};

// ─── GET GRADE BOOK (Teacher) ────────────────────────────────────
exports.getGradeBook = async (req, res) => {
  try {
    const { courseId } = req.params;

    const [grades] = await db.query(`
      SELECT g.*, u.full_name, u.email
      FROM grades g
      JOIN users u ON g.student_id = u.user_id
      WHERE g.course_id = ?
      ORDER BY g.percentage DESC
    `, [courseId]);

    // Class average
    const avg = grades.length
      ? (grades.reduce((s, g) => s + parseFloat(g.percentage), 0) / grades.length).toFixed(2)
      : 0;

    return send(res, 200, true, 'Grade book fetched.', {
      data: grades,
      class_average: parseFloat(avg)
    });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GET MY GRADE (Student) ───────────────────────────────────────
exports.getMyGrade = async (req, res) => {
  try {
    const { courseId } = req.params;

    const [rows] = await db.query(
      'SELECT * FROM grades WHERE course_id = ? AND student_id = ?',
      [courseId, req.user.user_id]
    );

    if (!rows.length) return send(res, 404, false, 'Grade not computed yet.');
    return send(res, 200, true, 'Your grade fetched.', { data: rows[0] });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── MANUAL GRADE OVERRIDE (Teacher) ─────────────────────────────
exports.updateManualMarks = async (req, res) => {
  try {
    const { courseId, studentId } = req.params;
    const { manual_marks } = req.body;

    await db.query(
      `INSERT INTO grades (course_id, student_id, manual_marks)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE manual_marks = VALUES(manual_marks)`,
      [courseId, studentId, manual_marks || 0]
    );

    return send(res, 200, true, 'Manual marks updated.');
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};
