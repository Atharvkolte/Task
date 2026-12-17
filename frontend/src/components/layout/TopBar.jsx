import { useEffect, useRef, useState } from "react";
import { UserIcon, MenuIcon } from "../common/Icons.jsx";
import { APP_ROUTES, RouteLink, useRouter } from "../../router/Router.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import "./TopBar.css";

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

export default function TopBar({ tab, onToggleSidebar }) {
  const currentLabel = APP_ROUTES.find((t) => t.id === tab)?.label || "";
  const hasSidebar = tab === "todo" || tab === "calendar";
  const [ist, setIst] = useState(getISTParts);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const { user, logout } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    const interval = setInterval(() => {
      setIst(getISTParts());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutsideClick);
    return () => document.removeEventListener("pointerdown", handleOutsideClick);
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);

    const result = await logout();

    if (!result.ok) {
      alert("Logout failed: " + result.error);
      return;
    }

    navigate("/", { replace: true });
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        {hasSidebar && (
          <button
            className="icon-btn"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
          >
            <MenuIcon />
          </button>
        )}
        <span className="section-title">{currentLabel}</span>
      </div>

      <nav className="tabs" aria-label="Main navigation">
        {APP_ROUTES.map((t) => (
          <RouteLink
            key={t.id}
            to={t.path}
            className={`tab ${tab === t.id ? "active" : ""}`}
            aria-current={tab === t.id ? "page" : undefined}
          >
            {t.label}
          </RouteLink>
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

        <div ref={menuRef} style={{ position: "relative" }}>
          <button
            className="profile"
            aria-label="Profile"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            title={user?.email || "Account"}
          >
            <UserIcon />
          </button>

          {menuOpen && (
            <div
              style={{
                position: "absolute",
                right: 0,
                top: "calc(100% + 8px)",
                width: "220px",
                background: "var(--surface)",
                border: "1px solid var(--line)",
                borderRadius: "10px",
                padding: "8px",
                boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
                zIndex: 50,
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <div
                style={{
                  padding: "6px 10px 8px",
                  borderBottom: "1px solid var(--line)",
                  marginBottom: "4px",
                }}
              >
                <div style={{ fontWeight: 600, fontSize: "14px" }}>
                  {user?.name || "User"}
                </div>
                <div
                  style={{
                    fontSize: "12px",
                    color: "var(--muted)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {user?.email}
                </div>
              </div>

              <RouteLink
                to="/"
                className="text-btn"
                style={{ textAlign: "left", textDecoration: "none", fontSize: "13px" }}
                onClick={() => setMenuOpen(false)}
              >
                Home page
              </RouteLink>

              <button
                type="button"
                className="text-btn danger"
                style={{ textAlign: "left", fontSize: "13px" }}
                onClick={handleLogout}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
