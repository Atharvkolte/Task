// App = top bar (tabs + profile) + routed page (/todo, /calendar, /streak).
import { useState } from "react";
import TopBar from "./components/layout/TopBar.jsx";
import TodoPage from "./pages/TodoPage.jsx";
import CalendarPage from "./pages/CalendarPage.jsx";
import StreakPage from "./pages/StreakPage.jsx";
import useReminders from "./hooks/useReminders.js";
import { useRouter } from "./router/Router.jsx";

export default function App() {
  const { tab } = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  useReminders();

  return (
    <div className="app">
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