import { useEffect, useRef, useState } from "react";
import TickRing from "../components/common/TickRing.jsx";
import { useScrollFx } from "../hooks/useScrollFx.js";
import { useAuth } from "../context/AuthContext.jsx";
import { RouteLink } from "../router/Router.jsx";
import {
  CheckCircleIcon,
  CalendarIcon,
  RepeatIcon,
  StarIcon,
  BellIcon,
  CheckIcon,
} from "../components/common/Icons.jsx";
import "./HomePage.css";

const PILLARS = [
  {
    icon: <CheckCircleIcon />,
    badge: "Todo Workspace",
    title: "Multi-list tasks with drag-and-drop triage",
    description:
      "Organize work across custom lists, view multiple lists side-by-side in a grid, star high-priority items, and drag tasks directly between lists.",
    bullets: ["Side-by-side multi-list boards", "Quick-add & starred focus view", "Custom due dates & reminders"],
  },
  {
    icon: <CalendarIcon />,
    badge: "Time-Blocking Calendar",
    title: "Turn your to-do list into a visual schedule",
    description:
      "Drag unscheduled tasks straight onto hourly slots, resize event blocks in 15-minute increments, and switch between Day, Week, Month, and Schedule views.",
    bullets: ["Drag-down to create timed blocks", "Bottom-edge duration resizing", "Live IST current-time indicator"],
  },
  {
    icon: <RepeatIcon />,
    badge: "Habit Streaks",
    title: "Build consistency with contribution grids & timers",
    description:
      "Track daily check-ins, numeric targets, or built-in focus timers. Watch your heatmap progress fill up and keep your longest streak alive.",
    bullets: ["GitHub-style contribution grids", "Built-in focus timer & step counters", "7-day rolling matrix & Today view"],
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Capture everything fast",
    detail: "Dump tasks into custom lists with priorities, notes, and due dates without breaking focus.",
  },
  {
    step: "02",
    title: "Block time on your calendar",
    detail: "Drag tasks onto your weekly grid so your ambitions actually have space on your schedule.",
  },
  {
    step: "03",
    title: "Protect your daily streaks",
    detail: "Check off habits or run timed focus sessions every day and watch your consistency compound.",
  },
];

const DEMO_TASKS = [
  { text: "Ship Taskly landing & auth flow", icon: null },
  { text: "Review weekly sprint calendar blocks", icon: <span className="preview-star"><StarIcon /></span> },
  { text: "Prepare backend API schema", icon: <span className="preview-bell"><BellIcon /></span> },
];

// Ticks the demo tasks one by one, then restarts. Users can also click them.
function DemoTasks() {
  const [done, setDone] = useState([false, false, false]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDone((d) => {
        const next = d.indexOf(false);
        return next === -1 ? [false, false, false] : d.map((v, i) => v || i === next);
      });
    }, done.every(Boolean) ? 2600 : 1500);
    return () => clearTimeout(timer);
  }, [done]);

  const left = done.filter((v) => !v).length;

  return (
    <div className="preview-card">
      <div className="preview-card-head">
        <span>Today&apos;s Priorities</span>
        <span className="preview-badge accent">{left ? `${left} due` : "All done 🎉"}</span>
      </div>
      {DEMO_TASKS.map((t, i) => (
        <button
          type="button"
          key={t.text}
          aria-pressed={done[i]}
          className={`preview-task-row ${done[i] ? "done" : ""}`}
          onClick={() => setDone((d) => d.map((v, k) => (k === i ? !v : v)))}
        >
          <TickRing on={done[i]} animate size={18} />
          <span className="preview-task-text">{t.text}</span>
          {t.icon}
        </button>
      ))}
    </div>
  );
}

export default function HomePage() {
  const rootRef = useRef(null);
  useScrollFx(rootRef);
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="home-page" ref={rootRef}>
      <div className="home-progress" />
      {/* Public Navbar */}
      <header className="home-nav">
        <div className="home-nav-inner">
          <RouteLink to="/" className="home-brand">
            <span className="home-brand-mark">
              <CheckIcon size={14} />
            </span>
            <span className="home-brand-name">Taskly</span>
          </RouteLink>

          <nav className="home-nav-links" aria-label="Home navigation">
            <a href="#why-taskly" className="home-nav-link">
              Why Taskly
            </a>
            <a href="#workflow" className="home-nav-link">
              Workflow
            </a>
          </nav>

          <div className="home-nav-actions">
            {isAuthenticated ? (
              <RouteLink to="/todo" className="primary-btn home-cta-btn">
                Open Workspace ({user.name}) →
              </RouteLink>
            ) : (
              <>
                <RouteLink to="/login" className="text-btn home-login-link">
                  Log in
                </RouteLink>
                <RouteLink to="/login?mode=signup" className="primary-btn home-cta-btn">
                  Get Started
                </RouteLink>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="home-main">
        <section className="home-hero">
          <div className="home-hero-pill">
            <span className="home-pill-dot" />
            Tasks · Time-Blocking · Habit Streaks
          </div>

          <h1 className="home-hero-title">
            Stop juggling three apps just to finish <span>today&apos;s work.</span>
          </h1>

          <p className="home-hero-sub">
            Taskly brings your task lists, drag-and-drop time-blocking calendar, and daily
            habit streaks into one distraction-free dark workspace.
          </p>

          <div className="home-hero-actions">
            {isAuthenticated ? (
              <RouteLink to="/todo" className="primary-btn home-hero-primary">
                Go to My Tasks →
              </RouteLink>
            ) : (
              <>
                <RouteLink to="/login?mode=signup" className="primary-btn home-hero-primary">
                  Start Using Taskly Free
                </RouteLink>
                <RouteLink to="/login" className="home-hero-secondary">
                  Sign in to existing account
                </RouteLink>
              </>
            )}
          </div>

          {/* Interactive-style App Preview Bento */}
          <div className="home-preview-shell">
            <div className="home-preview-bar">
              <div className="home-preview-dots">
                <span />
                <span />
                <span />
              </div>
              <div className="home-preview-tabs">
                <span className="active">Todo</span>
                <span>Calendar</span>
                <span>Streak</span>
              </div>
              <span className="home-preview-ist">IST · Live Sync</span>
            </div>

            <div className="home-preview-grid">
              <DemoTasks />

              <div className="preview-card">
                <div className="preview-card-head">
                  <span>Time Block · 10:00 AM</span>
                  <span className="preview-badge blue">90m</span>
                </div>
                <div className="preview-cal-block">
                  <strong>Deep Work: System Architecture</strong>
                  <span>10:00 AM – 11:30 AM · Drag to resize</span>
                </div>
                <div className="preview-cal-block secondary">
                  <strong>Code Review &amp; Testing</strong>
                  <span>02:00 PM – 03:00 PM</span>
                </div>
              </div>

              <div className="preview-card">
                <div className="preview-card-head">
                  <span>🔥 Coding Streak</span>
                  <span className="preview-badge accent">14 days</span>
                </div>
                <div className="preview-heatmap">
                  {Array.from({ length: 28 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`heat-cell lvl-${(idx * 3 + 1) % 5}`}
                    />
                  ))}
                </div>
                <p className="preview-streak-note">45m / 60m logged today</p>
              </div>
            </div>
          </div>
        </section>

        {/* Why Taskly Section */}
        <section id="why-taskly" className="home-section">
          <div className="home-section-head" data-reveal>
            <span className="home-kicker">Why Taskly</span>
            <h2>Built for execution, not endless configuration</h2>
            <p>
              Most to-do lists become graveyards because tasks aren&apos;t connected to your
              calendar or daily habits. Taskly connects all three natively.
            </p>
          </div>

          <div className="home-pillars-grid">
            {PILLARS.map((item, i) => (
              <article key={item.title} className="home-pillar-card" data-reveal style={{ "--i": i }}>
                <div className="pillar-top">
                  <span className="pillar-icon">{item.icon}</span>
                  <span className="pillar-badge">{item.badge}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <ul className="pillar-list">
                  {item.bullets.map((b) => (
                    <li key={b}>
                      <CheckIcon size={12} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* Workflow Section */}
        <section id="workflow" className="home-section">
          <div className="home-section-head" data-reveal>
            <span className="home-kicker">How It Works</span>
            <h2>A simple daily loop that keeps you on track</h2>
          </div>

          <div className="home-timeline" data-timeline>
            {WORKFLOW_STEPS.map((s) => (
              <div key={s.step} className="home-step" data-step>
                <span className="step-tick">
                  <TickRing on animate size={32} />
                </span>
                <div className="home-step-card">
                  <span className="step-num">{s.step}</span>
                  <h3>{s.title}</h3>
                  <p>{s.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="home-bottom-cta" data-reveal>
          <h2>Ready to organize your tasks, time, and habits?</h2>
          <p>Create a local account in seconds—ready for seamless cloud sync.</p>
          <RouteLink
            to={isAuthenticated ? "/todo" : "/login?mode=signup"}
            className="primary-btn home-hero-primary"
          >
            {isAuthenticated ? "Launch Taskly Workspace" : "Create Free Account"}
          </RouteLink>
        </section>
      </main>

      <footer className="home-footer">
        <span>Taskly · Focused Todo, Calendar &amp; Habit Tracker</span>
        <span>Built for daily momentum</span>
      </footer>
    </div>
  );
}