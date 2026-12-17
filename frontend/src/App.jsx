import { useEffect, useState } from "react";
import TopBar from "./components/layout/TopBar.jsx";
import TodoPage from "./pages/TodoPage.jsx";
import CalendarPage from "./pages/CalendarPage.jsx";
import StreakPage from "./pages/StreakPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import useReminders from "./hooks/useReminders.js";
import { APP_ROUTES, RouteLink, useRouter } from "./router/Router.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { useTasks } from "./context/TaskContext.jsx";
import { useHabits } from "./context/HabitContext.jsx";

const MOBILE_MEDIA_QUERY = "(max-width: 720px)";

export default function App() {
  const { tab, isProtected, navigate } = useRouter();
  const { isAuthenticated, loading } = useAuth();
  const { loading: tasksLoading, error: tasksError } = useTasks();
  const { loading: habitsLoading, error: habitsError } = useHabits();
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 721px)").matches : true
  );
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia(MOBILE_MEDIA_QUERY).matches : false
  );
  useReminders();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const updateMatch = () => {
      setIsMobile(mq.matches);
      setSidebarOpen(!mq.matches);
    };
    updateMatch();
    mq.addEventListener("change", updateMatch);
    return () => mq.removeEventListener("change", updateMatch);
  }, []);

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

  const closeSidebarOnMobile = () => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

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
      <nav className="mobile-primary-nav" aria-label="Primary sections">
        {APP_ROUTES.map((t) => (
          <RouteLink
            key={t.id}
            to={t.path}
            className={`mobile-primary-tab ${tab === t.id ? "active" : ""}`}
            aria-current={tab === t.id ? "page" : undefined}
          >
            {t.label}
          </RouteLink>
        ))}
      </nav>
      <div className="app-body">
        {tab === "todo" ? (
          <TodoPage
            sidebarOpen={sidebarOpen}
            isMobile={isMobile}
            onCloseSidebar={() => setSidebarOpen(false)}
            onMobileNavigate={closeSidebarOnMobile}
          />
        ) : tab === "calendar" ? (
          <CalendarPage
            sidebarOpen={sidebarOpen}
            isMobile={isMobile}
            onCloseSidebar={() => setSidebarOpen(false)}
          />
        ) : (
          <StreakPage />
        )}
      </div>

    </div>
  );
}
