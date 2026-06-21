// controllers/quizController.js
const db = require('../config/db');

const send = (res, status, success, message, data = {}) =>
  res.status(status).json({ success, message, ...data });

// ─── CREATE QUIZ (Teacher) ────────────────────────────────────────
exports.createQuiz = async (req, res) => {
  try {
    const {
      course_id, title, description,
      time_limit_mins, passing_score,
      start_datetime, end_datetime,
      max_attempts, show_answers, questions
    } = req.body;

    if (!course_id || !title || !time_limit_mins || !start_datetime || !end_datetime) {
      return send(res, 400, false, 'Required: course_id, title, time_limit_mins, start_datetime, end_datetime.');
    }

    // Verify teacher owns this course
    const [course] = await db.query(
      'SELECT teacher_id FROM courses WHERE course_id = ?', [course_id]
    );
    if (!course.length) return send(res, 404, false, 'Course not found.');
    if (course[0].teacher_id !== req.user.user_id) {
      return send(res, 403, false, 'You can only add quizzes to your own courses.');
    }

    // Calculate total marks from questions
    const totalMarks = questions
      ? questions.reduce((sum, q) => sum + (q.marks || 1), 0)
      : 0;

    // Insert quiz
    const [result] = await db.query(
      `INSERT INTO quizzes
       (course_id, title, description, time_limit_mins, total_marks, passing_score,
        start_datetime, end_datetime, max_attempts, show_answers)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [course_id, title, description || null, time_limit_mins, totalMarks,
       passing_score || 50.00, start_datetime, end_datetime,
       max_attempts || 1, show_answers !== undefined ? show_answers : 1]
    );

    const quizId = result.insertId;

    // Insert questions if provided
    if (questions && questions.length > 0) {
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        await db.query(
          `INSERT INTO quiz_questions
           (quiz_id, question_order, question_text, question_type, options_json, correct_answer, marks, explanation)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [quizId, i + 1, q.question_text, q.question_type,
           q.options_json ? JSON.stringify(q.options_json) : null,
           q.correct_answer, q.marks || 1, q.explanation || null]
        );
      }
    }

    return send(res, 201, true, 'Quiz created successfully.', {
      data: { quiz_id: quizId, title, total_marks: totalMarks, questions_count: questions?.length || 0 }
    });
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error creating quiz.');
  }
};

// ─── GET ALL QUIZZES FOR A COURSE ────────────────────────────────
exports.getCourseQuizzes = async (req, res) => {
  try {
    const { courseId } = req.params;

    const [quizzes] = await db.query(
      `SELECT quiz_id, title, description, time_limit_mins, total_marks,
              passing_score, start_datetime, end_datetime, max_attempts
       FROM quizzes WHERE course_id = ?
       ORDER BY start_datetime`,
      [courseId]
    );

    return send(res, 200, true, 'Quizzes fetched.', { data: quizzes });
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── GET SINGLE QUIZ WITH QUESTIONS (for student attempt) ────────
exports.getQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const isTeacher = req.user.role === 'teacher' || req.user.role === 'admin';

    const [quizRows] = await db.query(
      'SELECT * FROM quizzes WHERE quiz_id = ?', [quizId]
    );
    if (!quizRows.length) return send(res, 404, false, 'Quiz not found.');

    const quiz = quizRows[0];
    const now  = new Date();

    // Students can only access within the time window
    if (!isTeacher) {
      if (now < new Date(quiz.start_datetime)) {
        return send(res, 400, false, 'This quiz has not started yet.');
      }
      if (now > new Date(quiz.end_datetime)) {
        return send(res, 400, false, 'This quiz has already ended.');
      }

      // Check attempts
      const [attempts] = await db.query(
        'SELECT attempt_id FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?',
        [quizId, req.user.user_id]
      );
      if (attempts.length >= quiz.max_attempts) {
        return send(res, 400, false, 'You have used all your attempts for this quiz.');
      }
    }

    // Get questions — always fetch all columns, hide correct_answer from students after
    const [questions] = await db.query(
      `SELECT question_id, question_order, question_text, question_type,
              options_json, marks, correct_answer, explanation
       FROM quiz_questions WHERE quiz_id = ?
       ORDER BY question_order`,
      [quizId]
    );

    // Parse options_json safely and hide answers from students
    const parsedQuestions = questions.map(q => {
      let parsedOptions = null;
      if (q.options_json) {
        try {
          // If already a string that looks like JSON array
          parsedOptions = typeof q.options_json === 'string'
            ? JSON.parse(q.options_json)
            : q.options_json;
        } catch (e) {
          // Not valid JSON — wrap plain text in array or set null
          parsedOptions = q.options_json ? [q.options_json] : null;
        }
      }

      const parsed = { ...q, options_json: parsedOptions };
      // Remove correct answer from student view
      if (!isTeacher) {
        delete parsed.correct_answer;
        delete parsed.explanation;
      }
      return parsed;
    });

    return send(res, 200, true, 'Quiz fetched.', {
      data: { ...quiz, questions: parsedQuestions }
    });
  } catch (err) {
    console.error('getQuiz error:', err);
    return send(res, 500, false, 'Server error.');
  }
};

// ─── SUBMIT QUIZ (Student) — Auto-Grade ──────────────────────────
exports.submitQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const { answers, auto_submitted } = req.body;
    // answers format: { "question_id": "student_answer", ... }

    if (!answers) return send(res, 400, false, 'Answers are required.');

    const [quizRows] = await db.query('SELECT * FROM quizzes WHERE quiz_id = ?', [quizId]);
    if (!quizRows.length) return send(res, 404, false, 'Quiz not found.');

    const quiz = quizRows[0];
    const now  = new Date();

    // Time window check
    if (now > new Date(quiz.end_datetime)) {
      return send(res, 400, false, 'Quiz submission window has closed.');
    }

    // Check duplicate attempt
    const [existing] = await db.query(
      'SELECT attempt_id FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?',
      [quizId, req.user.user_id]
    );
    if (existing.length >= quiz.max_attempts) {
      return send(res, 400, false, 'You have already submitted this quiz.');
    }

    // Get all questions with correct answers
    const [questions] = await db.query(
      'SELECT * FROM quiz_questions WHERE quiz_id = ?', [quizId]
    );

    // Auto-grade MCQ and True/False
    let score = 0;
    const gradedAnswers = {};

    for (const q of questions) {
      const studentAnswer = answers[q.question_id];
      gradedAnswers[q.question_id] = {
        student_answer:  studentAnswer || null,
        correct_answer:  q.correct_answer,
        marks_obtained:  0,
        type:            q.question_type
      };

      if (q.question_type === 'mcq' || q.question_type === 'true_false') {
        if (studentAnswer &&
            studentAnswer.toString().toLowerCase().trim() ===
            q.correct_answer.toString().toLowerCase().trim()) {
          score += q.marks;
          gradedAnswers[q.question_id].marks_obtained = q.marks;
          gradedAnswers[q.question_id].correct = true;
        } else {
          gradedAnswers[q.question_id].correct = false;
        }
      } else {
        // short_answer — flag for manual review
        gradedAnswers[q.question_id].pending_review = true;
      }
    }

    const percentage = quiz.total_marks > 0
      ? parseFloat(((score / quiz.total_marks) * 100).toFixed(2))
      : 0;
    const passed = percentage >= parseFloat(quiz.passing_score);

    // Save attempt
    await db.query(
      `INSERT INTO quiz_attempts
       (quiz_id, student_id, answers_json, score, percentage, passed, started_at, submitted_at, auto_submitted)
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW(), ?)`,
      [quizId, req.user.user_id, JSON.stringify(gradedAnswers),
       score, percentage, passed ? 1 : 0, auto_submitted ? 1 : 0]
    );

    return send(res, 200, true, 'Quiz submitted successfully.', {
      data: {
        score,
        total_marks:  quiz.total_marks,
        percentage,
        passed,
        passing_score: quiz.passing_score,
        graded_answers: quiz.show_answers ? gradedAnswers : undefined
      }
    });
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error submitting quiz.');
  }
};

// ─── GET QUIZ RESULTS (Teacher view all / Student view own) ──────
exports.getQuizResults = async (req, res) => {
  try {
    const { quizId } = req.params;
    const isTeacher  = req.user.role === 'teacher' || req.user.role === 'admin';

    if (isTeacher) {
      const [results] = await db.query(`
        SELECT a.attempt_id, a.score, a.percentage, a.passed,
               a.submitted_at, a.auto_submitted,
               u.full_name, u.email
        FROM quiz_attempts a
        JOIN users u ON a.student_id = u.user_id
        WHERE a.quiz_id = ?
        ORDER BY a.percentage DESC
      `, [quizId]);
      return send(res, 200, true, 'Results fetched.', { data: results });
    } else {
      const [results] = await db.query(
        'SELECT * FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?',
        [quizId, req.user.user_id]
      );
      return send(res, 200, true, 'Your results.', { data: results });
    }
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── ADD QUESTION TO EXISTING QUIZ ───────────────────────────────
exports.addQuestion = async (req, res) => {
  try {
    const { quizId } = req.params;
    const { question_text, question_type, options_json, correct_answer, marks, explanation } = req.body;

    if (!question_text || !question_type || !correct_answer) {
      return send(res, 400, false, 'question_text, question_type, and correct_answer are required.');
    }

    // Get next order number
    const [[{ maxOrder }]] = await db.query(
      'SELECT MAX(question_order) AS maxOrder FROM quiz_questions WHERE quiz_id = ?', [quizId]
    );

    await db.query(
      `INSERT INTO quiz_questions
       (quiz_id, question_order, question_text, question_type, options_json, correct_answer, marks, explanation)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [quizId, (maxOrder || 0) + 1, question_text, question_type,
       options_json ? JSON.stringify(options_json) : null,
       correct_answer, marks || 1, explanation || null]
    );

    // Update total_marks
    await db.query(
      'UPDATE quizzes SET total_marks = total_marks + ? WHERE quiz_id = ?',
      [marks || 1, quizId]
    );

    return send(res, 201, true, 'Question added successfully.');
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── UPDATE QUIZ (Teacher) ────────────────────────────────────────
exports.updateQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const {
      title, description, time_limit_mins,
      passing_score, start_datetime, end_datetime,
      max_attempts, show_answers
    } = req.body;

    // Verify quiz exists and teacher owns it
    const [rows] = await db.query(
      `SELECT q.*, c.teacher_id FROM quizzes q
       JOIN courses c ON q.course_id = c.course_id
       WHERE q.quiz_id = ?`, [quizId]
    );
    if (!rows.length) return send(res, 404, false, 'Quiz not found.');
    if (rows[0].teacher_id !== req.user.user_id) {
      return send(res, 403, false, 'You can only edit your own quizzes.');
    }

    await db.query(
      `UPDATE quizzes SET
        title          = COALESCE(?, title),
        description    = COALESCE(?, description),
        time_limit_mins= COALESCE(?, time_limit_mins),
        passing_score  = COALESCE(?, passing_score),
        start_datetime = COALESCE(?, start_datetime),
        end_datetime   = COALESCE(?, end_datetime),
        max_attempts   = COALESCE(?, max_attempts),
        show_answers   = COALESCE(?, show_answers)
       WHERE quiz_id = ?`,
      [title||null, description||null, time_limit_mins||null,
       passing_score||null, start_datetime||null, end_datetime||null,
       max_attempts||null, show_answers??null, quizId]
    );

    return send(res, 200, true, 'Quiz updated successfully.');
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error.');
  }
};

// ─── DELETE QUIZ (Teacher) ────────────────────────────────────────
exports.deleteQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;

    const [rows] = await db.query(
      `SELECT q.quiz_id, c.teacher_id FROM quizzes q
       JOIN courses c ON q.course_id = c.course_id
       WHERE q.quiz_id = ?`, [quizId]
    );
    if (!rows.length) return send(res, 404, false, 'Quiz not found.');
    if (rows[0].teacher_id !== req.user.user_id && req.user.role !== 'admin') {
      return send(res, 403, false, 'You can only delete your own quizzes.');
    }

    // Delete questions and attempts first (FK safety)
    await db.query('DELETE FROM quiz_attempts  WHERE quiz_id = ?', [quizId]);
    await db.query('DELETE FROM quiz_questions WHERE quiz_id = ?', [quizId]);
    await db.query('DELETE FROM quizzes        WHERE quiz_id = ?', [quizId]);

    return send(res, 200, true, 'Quiz deleted successfully.');
  } catch (err) {
    console.error(err);
    return send(res, 500, false, 'Server error.');
  }
};

// ─── UPDATE QUESTION ─────────────────────────────────────────────
exports.updateQuestion = async (req, res) => {
  try {
    const { questionId } = req.params;
    const { question_text, question_type, options_json, correct_answer, marks, explanation } = req.body;

    await db.query(
      `UPDATE quiz_questions SET
        question_text  = COALESCE(?, question_text),
        question_type  = COALESCE(?, question_type),
        options_json   = COALESCE(?, options_json),
        correct_answer = COALESCE(?, correct_answer),
        marks          = COALESCE(?, marks),
        explanation    = COALESCE(?, explanation)
       WHERE question_id = ?`,
      [question_text||null, question_type||null,
       options_json ? JSON.stringify(options_json) : null,
       correct_answer||null, marks||null, explanation||null, questionId]
    );

    return send(res, 200, true, 'Question updated.');
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};

// ─── DELETE QUESTION ─────────────────────────────────────────────
exports.deleteQuestion = async (req, res) => {
  try {
    const { questionId } = req.params;
    const [[q]] = await db.query('SELECT marks FROM quiz_questions WHERE question_id = ?', [questionId]);
    if (!q) return send(res, 404, false, 'Question not found.');

    await db.query('DELETE FROM quiz_questions WHERE question_id = ?', [questionId]);
    // Update total marks
    await db.query(
      `UPDATE quizzes SET total_marks = (
         SELECT COALESCE(SUM(marks),0) FROM quiz_questions WHERE quiz_id = quizzes.quiz_id
       ) WHERE quiz_id = (SELECT quiz_id FROM quiz_questions WHERE question_id = ?)`,
      [questionId]
    );
    return send(res, 200, true, 'Question deleted.');
  } catch (err) {
    return send(res, 500, false, 'Server error.');
  }
};
