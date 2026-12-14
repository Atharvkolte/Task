// App = top bar (tabs + profile) + current page.
// Calendar and Streak are placeholders for the next steps.
import { useState } from "react";
import TopBar from "./components/layout/TopBar.jsx";
import TodoPage from "./pages/TodoPage.jsx";
import ComingSoonPage from "./pages/ComingSoonPage.jsx";
import useReminders from "./hooks/useReminders.js";

export default function App() {
  const [tab, setTab] = useState("todo");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  useReminders();

  return (
    <div className="app">
      <TopBar
        tab={tab}
        onTabChange={setTab}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />
      {tab === "todo" ? (
        <TodoPage sidebarOpen={sidebarOpen} />
      ) : (
        <ComingSoonPage name={tab} />
      )}
    </div>
  );
}