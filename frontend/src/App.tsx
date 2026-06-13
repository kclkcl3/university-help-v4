import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { TasksPage } from './pages/TasksPage';
import { TaskDetailPage } from './pages/TaskDetailPage';
import { CreateTaskPage } from './pages/CreateTaskPage';
import { MyCreatedTasksPage } from './pages/MyCreatedTasksPage';
import { MyExecutorTasksPage } from './pages/MyExecutorTasksPage';
import { ProfilePage } from './pages/ProfilePage';
import { useAuthStore } from './store/auth.store';
import { ToastProvider } from './components/ui/Toast';
import { ConfirmProvider } from './components/ui/Confirm';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <BrowserRouter>
          <Navbar />
          <main>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/" element={<Navigate to="/tasks" replace />} />
              <Route path="/tasks" element={<RequireAuth><TasksPage /></RequireAuth>} />
              <Route path="/tasks/new" element={<RequireAuth><CreateTaskPage /></RequireAuth>} />
              <Route path="/tasks/:id" element={<RequireAuth><TaskDetailPage /></RequireAuth>} />
              <Route path="/my/created" element={<RequireAuth><MyCreatedTasksPage /></RequireAuth>} />
              <Route path="/my/executor" element={<RequireAuth><MyExecutorTasksPage /></RequireAuth>} />
              <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
              <Route path="/students/:id" element={<RequireAuth><ProfilePage /></RequireAuth>} />
            </Routes>
          </main>
        </BrowserRouter>
      </ConfirmProvider>
    </ToastProvider>
  );
}
