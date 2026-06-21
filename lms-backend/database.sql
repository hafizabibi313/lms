-- ================================================================
--   LMS DATABASE SCHEMA
--   Online Education System — Learning Management System
--   Run this file once to set up the entire database
--   Command: mysql -u root -p < database.sql
-- ================================================================

-- Create and select database
CREATE DATABASE IF NOT EXISTS lms_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lms_db;

-- ----------------------------------------------------------------
-- TABLE 1: users
-- Stores all user accounts (Admin, Teacher, Student)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  user_id         INT             NOT NULL AUTO_INCREMENT,
  full_name       VARCHAR(100)    NOT NULL,
  email           VARCHAR(150)    NOT NULL,
  password_hash   VARCHAR(255)    NOT NULL,
  role            ENUM('admin','teacher','student') NOT NULL DEFAULT 'student',
  profile_picture VARCHAR(255)    NULL DEFAULT NULL,
  bio             TEXT            NULL DEFAULT NULL,
  is_active       TINYINT(1)      NOT NULL DEFAULT 1,
  is_verified     TINYINT(1)      NOT NULL DEFAULT 0,
  failed_logins   TINYINT         NOT NULL DEFAULT 0,
  locked_until    DATETIME        NULL DEFAULT NULL,
  verify_token    VARCHAR(255)    NULL DEFAULT NULL,
  reset_token     VARCHAR(255)    NULL DEFAULT NULL,
  reset_expires   DATETIME        NULL DEFAULT NULL,
  created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (user_id),
  UNIQUE KEY uq_email (email),
  INDEX idx_role (role),
  INDEX idx_is_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 2: courses
-- Stores all courses created by teachers
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS courses (
  course_id         INT           NOT NULL AUTO_INCREMENT,
  teacher_id        INT           NOT NULL,
  title             VARCHAR(200)  NOT NULL,
  description       TEXT          NULL DEFAULT NULL,
  category          VARCHAR(100)  NULL DEFAULT NULL,
  thumbnail_path    VARCHAR(255)  NULL DEFAULT NULL,
  enrollment_status ENUM('open','closed') NOT NULL DEFAULT 'open',
  total_seats       INT           NULL DEFAULT NULL,
  start_date        DATE          NULL DEFAULT NULL,
  end_date          DATE          NULL DEFAULT NULL,
  created_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (course_id),
  FOREIGN KEY fk_course_teacher (teacher_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_teacher (teacher_id),
  INDEX idx_status (enrollment_status),
  INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 3: enrollments
-- Junction table — links students to courses (M:N)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS enrollments (
  enrollment_id INT       NOT NULL AUTO_INCREMENT,
  student_id    INT       NOT NULL,
  course_id     INT       NOT NULL,
  status        ENUM('active','dropped','completed') NOT NULL DEFAULT 'active',
  enrolled_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (enrollment_id),
  UNIQUE KEY uq_enrollment (student_id, course_id),
  FOREIGN KEY fk_enroll_student (student_id) REFERENCES users(user_id)   ON DELETE CASCADE,
  FOREIGN KEY fk_enroll_course  (course_id)  REFERENCES courses(course_id) ON DELETE CASCADE,
  INDEX idx_student (student_id),
  INDEX idx_course  (course_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 4: course_materials
-- Stores uploaded file metadata for each course
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_materials (
  material_id    INT           NOT NULL AUTO_INCREMENT,
  course_id      INT           NOT NULL,
  uploader_id    INT           NOT NULL,
  section_name   VARCHAR(100)  NULL DEFAULT NULL,
  original_name  VARCHAR(255)  NOT NULL,
  stored_name    VARCHAR(255)  NOT NULL,
  file_path      VARCHAR(500)  NOT NULL,
  file_type      VARCHAR(100)  NOT NULL,
  file_size      BIGINT        NOT NULL DEFAULT 0,
  download_count INT           NOT NULL DEFAULT 0,
  uploaded_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (material_id),
  FOREIGN KEY fk_mat_course   (course_id)   REFERENCES courses(course_id) ON DELETE CASCADE,
  FOREIGN KEY fk_mat_uploader (uploader_id) REFERENCES users(user_id)    ON DELETE CASCADE,
  INDEX idx_mat_course (course_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 5: quizzes
-- Quiz header record per course
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS quizzes (
  quiz_id         INT             NOT NULL AUTO_INCREMENT,
  course_id       INT             NOT NULL,
  title           VARCHAR(200)    NOT NULL,
  description     TEXT            NULL DEFAULT NULL,
  time_limit_mins INT             NOT NULL DEFAULT 30,
  total_marks     INT             NOT NULL DEFAULT 0,
  passing_score   DECIMAL(5,2)    NOT NULL DEFAULT 50.00,
  start_datetime  DATETIME        NOT NULL,
  end_datetime    DATETIME        NOT NULL,
  max_attempts    TINYINT         NOT NULL DEFAULT 1,
  show_answers    TINYINT(1)      NOT NULL DEFAULT 1,
  created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (quiz_id),
  FOREIGN KEY fk_quiz_course (course_id) REFERENCES courses(course_id) ON DELETE CASCADE,
  INDEX idx_quiz_course (course_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 6: quiz_questions
-- Individual questions belonging to a quiz
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS quiz_questions (
  question_id    INT     NOT NULL AUTO_INCREMENT,
  quiz_id        INT     NOT NULL,
  question_order INT     NOT NULL DEFAULT 1,
  question_text  TEXT    NOT NULL,
  question_type  ENUM('mcq','true_false','short_answer') NOT NULL,
  options_json   JSON    NULL DEFAULT NULL,
  correct_answer TEXT    NOT NULL,
  marks          INT     NOT NULL DEFAULT 1,
  explanation    TEXT    NULL DEFAULT NULL,

  PRIMARY KEY (question_id),
  FOREIGN KEY fk_qq_quiz (quiz_id) REFERENCES quizzes(quiz_id) ON DELETE CASCADE,
  INDEX idx_qq_quiz (quiz_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 7: quiz_attempts
-- Each student's quiz attempt and result
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS quiz_attempts (
  attempt_id     INT             NOT NULL AUTO_INCREMENT,
  quiz_id        INT             NOT NULL,
  student_id     INT             NOT NULL,
  answers_json   JSON            NOT NULL,
  score          DECIMAL(8,2)    NOT NULL DEFAULT 0,
  percentage     DECIMAL(5,2)    NOT NULL DEFAULT 0.00,
  passed         TINYINT(1)      NOT NULL DEFAULT 0,
  started_at     DATETIME        NOT NULL,
  submitted_at   DATETIME        NOT NULL,
  auto_submitted TINYINT(1)      NOT NULL DEFAULT 0,

  PRIMARY KEY (attempt_id),
  FOREIGN KEY fk_attempt_quiz    (quiz_id)    REFERENCES quizzes(quiz_id) ON DELETE CASCADE,
  FOREIGN KEY fk_attempt_student (student_id) REFERENCES users(user_id)  ON DELETE CASCADE,
  INDEX idx_attempt_quiz    (quiz_id),
  INDEX idx_attempt_student (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 8: assignments
-- Assignment details created by teachers
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assignments (
  assignment_id   INT           NOT NULL AUTO_INCREMENT,
  course_id       INT           NOT NULL,
  teacher_id      INT           NOT NULL,
  title           VARCHAR(200)  NOT NULL,
  description     TEXT          NULL DEFAULT NULL,
  due_date        DATETIME      NOT NULL,
  max_marks       INT           NOT NULL DEFAULT 100,
  attachment_path VARCHAR(500)  NULL DEFAULT NULL,
  allow_resubmit  TINYINT(1)    NOT NULL DEFAULT 0,
  created_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (assignment_id),
  FOREIGN KEY fk_assign_course  (course_id)  REFERENCES courses(course_id) ON DELETE CASCADE,
  FOREIGN KEY fk_assign_teacher (teacher_id) REFERENCES users(user_id)    ON DELETE CASCADE,
  INDEX idx_assign_course (course_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 9: submissions
-- Student assignment submissions + teacher grading
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS submissions (
  submission_id  INT           NOT NULL AUTO_INCREMENT,
  assignment_id  INT           NOT NULL,
  student_id     INT           NOT NULL,
  file_name      VARCHAR(255)  NOT NULL,
  file_path      VARCHAR(500)  NOT NULL,
  submitted_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_late        TINYINT(1)    NOT NULL DEFAULT 0,
  marks_obtained INT           NULL DEFAULT NULL,
  feedback       TEXT          NULL DEFAULT NULL,
  graded_at      TIMESTAMP     NULL DEFAULT NULL,
  graded_by      INT           NULL DEFAULT NULL,

  PRIMARY KEY (submission_id),
  UNIQUE KEY uq_submission (assignment_id, student_id),
  FOREIGN KEY fk_sub_assignment (assignment_id) REFERENCES assignments(assignment_id) ON DELETE CASCADE,
  FOREIGN KEY fk_sub_student    (student_id)    REFERENCES users(user_id)             ON DELETE CASCADE,
  FOREIGN KEY fk_sub_grader     (graded_by)     REFERENCES users(user_id)             ON DELETE SET NULL,
  INDEX idx_sub_assignment (assignment_id),
  INDEX idx_sub_student    (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 10: attendance
-- Per-session attendance records
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance (
  attendance_id INT          NOT NULL AUTO_INCREMENT,
  course_id     INT          NOT NULL,
  student_id    INT          NOT NULL,
  session_date  DATE         NOT NULL,
  status        ENUM('present','absent','late') NOT NULL,
  marked_by     INT          NOT NULL,
  remarks       VARCHAR(200) NULL DEFAULT NULL,
  marked_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (attendance_id),
  UNIQUE KEY uq_attendance (course_id, student_id, session_date),
  FOREIGN KEY fk_att_course   (course_id)   REFERENCES courses(course_id) ON DELETE CASCADE,
  FOREIGN KEY fk_att_student  (student_id)  REFERENCES users(user_id)     ON DELETE CASCADE,
  FOREIGN KEY fk_att_teacher  (marked_by)   REFERENCES users(user_id)     ON DELETE CASCADE,
  INDEX idx_att_course  (course_id),
  INDEX idx_att_student (student_id),
  INDEX idx_att_date    (session_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 11: grades
-- Final computed grade per student per course
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS grades (
  grade_id         INT             NOT NULL AUTO_INCREMENT,
  course_id        INT             NOT NULL,
  student_id       INT             NOT NULL,
  quiz_total       DECIMAL(8,2)    NOT NULL DEFAULT 0.00,
  assignment_total DECIMAL(8,2)    NOT NULL DEFAULT 0.00,
  manual_marks     DECIMAL(8,2)    NOT NULL DEFAULT 0.00,
  total_marks      DECIMAL(8,2)    NOT NULL DEFAULT 0.00,
  percentage       DECIMAL(5,2)    NOT NULL DEFAULT 0.00,
  grade_letter     VARCHAR(5)      NULL DEFAULT NULL,
  last_computed    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (grade_id),
  UNIQUE KEY uq_grade (course_id, student_id),
  FOREIGN KEY fk_grade_course   (course_id)  REFERENCES courses(course_id) ON DELETE CASCADE,
  FOREIGN KEY fk_grade_student  (student_id) REFERENCES users(user_id)     ON DELETE CASCADE,
  INDEX idx_grade_course  (course_id),
  INDEX idx_grade_student (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 12: messages
-- Direct messages between users
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS messages (
  message_id   INT       NOT NULL AUTO_INCREMENT,
  sender_id    INT       NOT NULL,
  receiver_id  INT       NOT NULL,
  message_text TEXT      NOT NULL,
  is_read      TINYINT(1) NOT NULL DEFAULT 0,
  read_at      TIMESTAMP NULL DEFAULT NULL,
  sent_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (message_id),
  FOREIGN KEY fk_msg_sender   (sender_id)   REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY fk_msg_receiver (receiver_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_msg_sender   (sender_id),
  INDEX idx_msg_receiver (receiver_id),
  INDEX idx_msg_conv     (sender_id, receiver_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------
-- TABLE 13: course_feedback
-- Student ratings and reviews per course
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_feedback (
  feedback_id INT       NOT NULL AUTO_INCREMENT,
  course_id   INT       NOT NULL,
  student_id  INT       NOT NULL,
  rating      TINYINT   NOT NULL,
  comment     TEXT      NULL DEFAULT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (feedback_id),
  UNIQUE KEY uq_feedback (course_id, student_id),
  CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5),
  FOREIGN KEY fk_fb_course  (course_id)  REFERENCES courses(course_id) ON DELETE CASCADE,
  FOREIGN KEY fk_fb_student (student_id) REFERENCES users(user_id)     ON DELETE CASCADE,
  INDEX idx_fb_course (course_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ================================================================
-- SEED DATA — Default Admin Account
-- Password: Admin@123  (bcrypt hash below)
-- CHANGE THIS PASSWORD IMMEDIATELY after first login!
-- ================================================================
INSERT IGNORE INTO users (full_name, email, password_hash, role, is_active, is_verified)
VALUES (
  'System Administrator',
  'admin@lms.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'admin',
  1,
  1
);

-- ================================================================
-- VERIFICATION QUERY — Run to confirm all tables created
-- ================================================================
SELECT
  table_name         AS 'Table',
  table_rows         AS 'Rows',
  create_time        AS 'Created'
FROM information_schema.tables
WHERE table_schema = 'lms_db'
ORDER BY table_name;
