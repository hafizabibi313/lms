import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './context/AuthContext';

import Login        from './pages/Login';
import Register     from './pages/Register';
import StudentDash  from './pages/student/Dashboard';
import TeacherDash  from './pages/teacher/Dashboard';
import AdminDash    from './pages/admin/Dashboard';
import Courses      from './pages/Courses';
import CourseDetail from './pages/CourseDetail';
import QuizPage     from './pages/student/QuizPage';
import CreateQuiz   from './pages/teacher/CreateQuiz';
import EditQuiz     from './pages/teacher/EditQuiz';
import QuizPreview  from './pages/teacher/QuizPreview';
import Messages     from './pages/Messages';
import Assignments  from './pages/Assignments';
import Attendance   from './pages/Attendance';
import GradeBook    from './pages/GradeBook';
import Feedback     from './pages/Feedback';
import NotFound     from './pages/NotFound';

function ProtectedRoute({ children, roles }) {
  const { user, token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
      <Routes>
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/student/dashboard"    element={<ProtectedRoute roles={['student']}><StudentDash /></ProtectedRoute>} />
        <Route path="/student/quiz/:quizId" element={<ProtectedRoute roles={['student']}><QuizPage /></ProtectedRoute>} />
        <Route path="/teacher/dashboard"                     element={<ProtectedRoute roles={['teacher']}><TeacherDash /></ProtectedRoute>} />
        <Route path="/teacher/courses/:courseId/quiz/create" element={<ProtectedRoute roles={['teacher']}><CreateQuiz /></ProtectedRoute>} />
        <Route path="/teacher/quiz/:quizId/edit"             element={<ProtectedRoute roles={['teacher']}><EditQuiz /></ProtectedRoute>} />
        <Route path="/teacher/quiz/:quizId/preview"          element={<ProtectedRoute roles={['teacher']}><QuizPreview /></ProtectedRoute>} />
        <Route path="/admin/dashboard" element={<ProtectedRoute roles={['admin']}><AdminDash /></ProtectedRoute>} />
        <Route path="/courses"                       element={<ProtectedRoute><Courses /></ProtectedRoute>} />
        <Route path="/courses/:id"                   element={<ProtectedRoute><CourseDetail /></ProtectedRoute>} />
        <Route path="/courses/:courseId/assignments" element={<ProtectedRoute><Assignments /></ProtectedRoute>} />
        <Route path="/courses/:courseId/attendance"  element={<ProtectedRoute><Attendance /></ProtectedRoute>} />
        <Route path="/courses/:courseId/grades"      element={<ProtectedRoute><GradeBook /></ProtectedRoute>} />
        <Route path="/courses/:courseId/feedback"    element={<ProtectedRoute><Feedback /></ProtectedRoute>} />
        <Route path="/messages"                      element={<ProtectedRoute><Messages /></ProtectedRoute>} />
        <Route path="/" element={<RootRedirect />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

function RootRedirect() {
  const { user, token } = useAuth();
  if (!token)                   return <Navigate to="/login"             replace />;
  if (user?.role === 'student') return <Navigate to="/student/dashboard" replace />;
  if (user?.role === 'teacher') return <Navigate to="/teacher/dashboard" replace />;
  if (user?.role === 'admin')   return <Navigate to="/admin/dashboard"   replace />;
  return <Navigate to="/login" replace />;
}
