// Full "Create task" dialog (like Google Tasks), opened from the sidebar.
import { useState } from "react";
import { useTasks } from "../../context/TaskContext.jsx";
import { CloseIcon, CalendarIcon } from "../common/Icons.jsx";
import { todayISO } from "../../utils/date.js";
import CalendarPopover from "./CalendarPopover.jsx";
import "./CreateTaskPanel.css";

export default function CreateTaskPanel({ onClose, defaultList }) {
  const { lists, addTask } = useTasks();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    dueDate: todayISO(),
    reminder: "",
    repeat: "none",
    listId: defaultList,
  });

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = () => {
    if (!form.title.trim()) return;
    addTask({ ...form, title: form.title.trim() });
    onClose();
  };

  const hasSchedule = Boolean(form.dueDate || form.reminder || form.repeat !== "none");

  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>
        <input
          className="panel-title"
          autoFocus
          placeholder="Add title"
          value={form.title}
          onChange={set("title")}
        />

        <div className="field">
          <label>Schedule</label>
          <button
            type="button"
            className={`icon-btn ${hasSchedule ? "set" : ""} ${calendarOpen ? "active" : ""}`}
            onClick={() => setCalendarOpen((prev) => !prev)}
            title="Schedule date, time, or repeat"
            aria-label="Schedule"
          >
            <CalendarIcon />
          </button>
          <span className="muted" style={{ fontSize: "13px" }}>
            {form.dueDate || "No date"}
            {form.repeat !== "none" ? ` · ${form.repeat}` : ""}
          </span>
        </div>

        {calendarOpen && (
          <div style={{ margin: "8px 0 12px" }}>
            <CalendarPopover
              dueDate={form.dueDate}
              reminder={form.reminder}
              repeat={form.repeat}
              onChangeDueDate={(val) => setForm((f) => ({ ...f, dueDate: val }))}
              onChangeReminder={(val) => setForm((f) => ({ ...f, reminder: val }))}
              onChangeRepeat={(val) => setForm((f) => ({ ...f, repeat: val }))}
              onClose={() => setCalendarOpen(false)}
            />
          </div>
        )}

        <textarea
          placeholder="Add description"
          rows={3}
          value={form.description}
          onChange={set("description")}
        />

        <div className="field">
          <label>List</label>
          <select value={form.listId} onChange={set("listId")}>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        <div className="panel-actions">
          <button className="primary-btn" disabled={!form.title.trim()} onClick={save}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}