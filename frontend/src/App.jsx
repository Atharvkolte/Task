import { useEffect, useState } from "react";
import TopBar from "./components/layout/TopBar.jsx";
import TodoPage from "./pages/TodoPage.jsx";
import CalendarPage from "./pages/CalendarPage.jsx";
import StreakPage from "./pages/StreakPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import useReminders from "./hooks/useReminders.js";
import { useRouter } from "./router/Router.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { useTasks } from "./context/TaskContext.jsx";
import { useHabits } from "./context/HabitContext.jsx";

export default function App() {
  const { tab, isProtected, navigate } = useRouter();
  const { isAuthenticated, loading } = useAuth();
  const { loading: tasksLoading, error: tasksError } = useTasks();
  const { loading: habitsLoading, error: habitsError } = useHabits();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  useReminders();

  useEffect(() => {
    if (loading) return;

    if (isProtected && !isAuthenticated) {
      navigate("/login", { replace: true });
    } else if (tab === "login" && isAuthenticated) {
      navigate("/todo", { replace: true });
    }
  }, [loading, isProtected, isAuthenticated, tab, navigate]);

  if (loading) {
    return <div>Checking authentication...</div>;
  }

  if (isProtected && isAuthenticated && (tasksLoading || habitsLoading)) {
    return <div>Loading your workspace...</div>;
  }

  if (tab === "home") {
    return <HomePage />;
  }

  if (tab === "login") {
    if (isAuthenticated) return null;
    return <LoginPage />;
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="app">
      {(tasksError || habitsError) && (
        <div role="alert" className="data-error-banner">
          {tasksError || habitsError}
        </div>
      )}
      <TopBar
        tab={tab}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />
      {tab === "todo" ? (
        <TodoPage sidebarOpen={sidebarOpen} />
      ) : tab === "calendar" ? (
        <CalendarPage sidebarOpen={sidebarOpen} />
      ) : (
        <StreakPage />
      )}
    </div>
  );
}
