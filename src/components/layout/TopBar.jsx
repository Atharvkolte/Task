import { useEffect, useState } from "react";
import { UserIcon, MenuIcon } from "../common/Icons.jsx";
import "./TopBar.css";

const TABS = [
  { id: "todo", label: "Todo" },
  { id: "calendar", label: "Calendar" },
  { id: "streak", label: "Streak" },
];

function getISTParts() {
  const now = new Date();
  const timeParts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).formatToParts(now);

  const dateStr = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(now);

  const get = (type) => timeParts.find((p) => p.type === type)?.value || "";

  return {
    hours: get("hour"),
    minutes: get("minute"),
    seconds: get("second"),
    dayPeriod: get("dayPeriod").toUpperCase(),
    dateStr,
  };
}

export default function TopBar({ tab, onTabChange, onToggleSidebar }) {
  const currentLabel = TABS.find((t) => t.id === tab)?.label || "";
  const [ist, setIst] = useState(getISTParts);

  useEffect(() => {
    const interval = setInterval(() => {
      setIst(getISTParts());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-left">
        {tab === "todo" && (
          <button className="icon-btn" onClick={onToggleSidebar} aria-label="Toggle sidebar">
            <MenuIcon />
          </button>
        )}
        <span className="section-title">{currentLabel}</span>
      </div>

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? "active" : ""}`}
            onClick={() => onTabChange(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="topbar-right">
        <div className="ist-clock" title="Indian Standard Time (Asia/Kolkata)">
          <span className="ist-dot" aria-hidden="true" />
          <span className="ist-date">{ist.dateStr}</span>
          <span className="ist-divider" aria-hidden="true" />
          <span className="ist-time">
            <span>{ist.hours}</span>
            <span className="ist-colon">:</span>
            <span>{ist.minutes}</span>
            <span className="ist-colon">:</span>
            <span key={ist.seconds} className="ist-sec">
              {ist.seconds}
            </span>
            <span className="ist-ampm">{ist.dayPeriod}</span>
          </span>
          <span className="ist-badge">IST</span>
        </div>

        <button className="profile" aria-label="Profile">
          <UserIcon />
        </button>
      </div>
    </header>
  );
}