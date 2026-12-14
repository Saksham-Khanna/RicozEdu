import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { FeedbackProvider } from "@/components/feedback";
import { MotionConfig } from "motion/react";

import AuthLayout from "@/layouts/AuthLayout";
import AppLayout from "@/layouts/AppLayout";

import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/pages/ResetPasswordPage";

import DashboardPage from "@/pages/DashboardPage";
import InstitutionsPage from "@/pages/InstitutionsPage";
import InstitutionPage from "@/pages/InstitutionPage";
import StudentsPage from "@/pages/StudentsPage";
import StudentDetailPage from "@/pages/StudentDetailPage";
import TeachersPage from "@/pages/TeachersPage";
import DepartmentsPage from "@/pages/DepartmentsPage";
import CoursesPage from "@/pages/CoursesPage";
import CourseDetailPage from "@/pages/CourseDetailPage";
import ExamsPage from "@/pages/ExamsPage";
import ExamDetailPage from "@/pages/ExamDetailPage";
import AssignmentsPage from "@/pages/AssignmentsPage";
import AssignmentDetailPage from "@/pages/AssignmentDetailPage";
import AttendancePage from "@/pages/AttendancePage";
import MaterialsPage from "@/pages/MaterialsPage";
import ReportsPage from "@/pages/ReportsPage";
import NotificationsPage from "@/pages/NotificationsPage";
import ProfilePage from "@/pages/ProfilePage";

import LandingPage from "./landing/pages/LandingPage";
import LandingNavbar from "./landing/components/layout/Navbar";
import LandingFooter from "./landing/components/layout/Footer";

function LandingLayout() {
  return (
    <div className="landing-page min-h-screen bg-white text-ink">
      <LandingNavbar />
      <LandingPage />
      <LandingFooter />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <FeedbackProvider>
          <Routes>
            {/* Public Landing Page */}
            <Route path="/" element={<LandingLayout />} />

            {/* Auth routes */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>

            {/* App routes */}
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/institutions" element={<InstitutionsPage />} />
              <Route path="/institution" element={<InstitutionPage />} />
              <Route path="/students" element={<StudentsPage />} />
              <Route path="/students/:id" element={<StudentDetailPage />} />
              <Route path="/teachers" element={<TeachersPage />} />
              <Route path="/departments" element={<DepartmentsPage />} />
              <Route path="/courses" element={<CoursesPage />} />
              <Route path="/courses/:id" element={<CourseDetailPage />} />
              <Route path="/exams" element={<ExamsPage />} />
              <Route path="/exams/:id" element={<ExamDetailPage />} />
              <Route path="/assignments" element={<AssignmentsPage />} />
              <Route path="/assignments/:id" element={<AssignmentDetailPage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/materials" element={<MaterialsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </FeedbackProvider>
      </MotionConfig>
    </BrowserRouter>
  );
}
