import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AdminPage } from "./pages/AdminPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { StudentAttendancePage } from "./pages/student/StudentAttendancePage";
import { StudentCheckInPage } from "./pages/student/StudentCheckInPage";
import { StudentLayout } from "./pages/student/StudentLayout";
import { TeacherLayout } from "./pages/teacher/TeacherLayout";
import { TeacherModulesPage } from "./pages/teacher/TeacherModulesPage";
import { TeacherOverviewPage } from "./pages/teacher/TeacherOverviewPage";
import { TeacherSessionsPage } from "./pages/teacher/TeacherSessionsPage";
import { PortalProvider } from "./state/PortalProvider";
import { ThemeProvider } from "./state/ThemeProvider";

function App() {
  return (
    <ThemeProvider>
      <PortalProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <TeacherLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<TeacherOverviewPage />} />
              <Route path="modules" element={<TeacherModulesPage />} />
              <Route path="sessions" element={<TeacherSessionsPage />} />
            </Route>
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <StudentLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<StudentCheckInPage />} />
              <Route path="attendance" element={<StudentAttendancePage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PortalProvider>
    </ThemeProvider>
  );
}

export default App;
