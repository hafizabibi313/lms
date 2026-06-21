// controllers/attendanceController.js
const db = require('../config/db');

const send = (res, status, success, message, data = {}) =>
  res.status(status).json({ success, message, ...data });

// ─── MARK ATTENDANCE (Teacher) ───────────────────────────────────
exports.markAttendance = async (req, res) => {
  try {
    const { course_id, session_date, attendance } = req.body;
    // attendance = [{ student_id: 1, status: 'present', remarks: '' }, ...]

    if (!course_id || !session_date || !attendance || !attendance.length) {
      return send(res, 400, false, 'Required: course_id, session_date, attendance array.');
    }

    // Verify teacher owns course
    const [course] = await db.query(
      'SELECT teacher_id FROM courses WHERE course_id = ?', [course_id]
    );
    if (!course.length) return send(res, 404, false, 'Course not found.');
    if (course[0].teacher_id !== req.user.user_id) {
      return send(res, 403, false, 'You can only mark attendance for your own courses.');
    }

    // Upsert each student's attendance
    for (const record of attendance) {
      await db.query(
        `INSERT INTO attendance (course_id, student_id, session_date, status, marked_by, remarks)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status=VALUES(status), remarks=VALUES(remarks), marked_by=VALUES(marked_by)`,
        [course_id, record.student_id, session_date,
         record.status, req.user.user_id, record.remarks || null]
      );
    }

    return send(res, 200, true, `Attendance marked for ${attendance.length} students.`);
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error marking attendance.');
  }
};

// ─── GET ATTENDANCE REPORT FOR A COURSE ──────────────────────────
exports.getAttendanceReport = async (req, res) => {
  try {
    const { courseId } = req.params;

    // Get all sessions
    const [sessions] = await db.query(
      'SELECT DISTINCT session_date FROM attendance WHERE course_id = ? ORDER BY session_date',
      [courseId]
    );
    const totalSessions = sessions.length;

    // Get per-student summary
    const [summary] = await db.query(`
      SELECT
        u.user_id, u.full_name, u.email,
        COUNT(CASE WHEN a.status = 'present' THEN 1 END) AS present_count,
        COUNT(CASE WHEN a.status = 'absent'  THEN 1 END) AS absent_count,
        COUNT(CASE WHEN a.status = 'late'    THEN 1 END) AS late_count,
        COUNT(a.attendance_id) AS total_marked,
        ROUND(
          (COUNT(CASE WHEN a.status IN ('present','late') THEN 1 END) / ? ) * 100
        , 1) AS attendance_percentage
      FROM enrollments e
      JOIN users u ON e.student_id = u.user_id
      LEFT JOIN attendance a ON a.student_id = u.user_id AND a.course_id = ?
      WHERE e.course_id = ? AND e.status = 'active'
      GROUP BY u.user_id
      ORDER BY u.full_name
    `, [totalSessions || 1, courseId, courseId]);

    // Flag low attendance (< 75%)
    const withAlerts = summary.map(s => ({
      ...s,
      low_attendance: s.attendance_percentage < 75
    }));

    return send(res, 200, true, 'Attendance report fetched.', {
      data: {
        total_sessions: totalSessions,
        sessions,
        students: withAlerts
      }
    });
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GET ATTENDANCE FOR A SPECIFIC SESSION ────────────────────────
exports.getSessionAttendance = async (req, res) => {
  try {
    const { courseId, date } = req.params;

    const [records] = await db.query(`
      SELECT a.*, u.full_name, u.email
      FROM attendance a
      JOIN users u ON a.student_id = u.user_id
      WHERE a.course_id = ? AND a.session_date = ?
      ORDER BY u.full_name
    `, [courseId, date]);

    return send(res, 200, true, 'Session attendance fetched.', { data: records });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GET MY ATTENDANCE (Student) ─────────────────────────────────
exports.getMyAttendance = async (req, res) => {
  try {
    const { courseId } = req.params;

    const [records] = await db.query(
      `SELECT session_date, status, remarks
       FROM attendance
       WHERE course_id = ? AND student_id = ?
       ORDER BY session_date`,
      [courseId, req.user.user_id]
    );

    const total   = records.length;
    const present = records.filter(r => r.status === 'present').length;
    const late    = records.filter(r => r.status === 'late').length;
    const absent  = records.filter(r => r.status === 'absent').length;
    const percentage = total > 0
      ? parseFloat(((present + late) / total * 100).toFixed(1))
      : 0;

    return send(res, 200, true, 'Your attendance fetched.', {
      data: {
        records,
        summary: { total, present, late, absent, percentage, low_attendance: percentage < 75 }
      }
    });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};
