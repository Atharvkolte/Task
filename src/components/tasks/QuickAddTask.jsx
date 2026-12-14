// Todoist-style inline add: title + single Calendar icon opening the calendar popover.
import { useState } from "react";
import { useTasks } from "../../context/TaskContext.jsx";
import { PlusCircleIcon, CalendarIcon } from "../common/Icons.jsx";
import CalendarPopover from "./CalendarPopover.jsx";
import "./QuickAddTask.css";

export default function QuickAddTask({ listId }) {
  const { addTask } = useTasks();
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [reminder, setReminder] = useState("");
  const [repeat, setRepeat] = useState("none");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const hasSchedule = Boolean(dueDate || reminder || repeat !== "none");

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    addTask({
      title: title.trim(),
      listId,
      dueDate,
      reminder,
      reminded: false,
      repeat,
    });

    setTitle("");
    setDueDate("");
    setReminder("");
    setRepeat("none");
    setCalendarOpen(false);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 260);
  };

  return (
    <form
      className={`quick-add ${focused || calendarOpen || hasSchedule ? "focused" : ""} ${justAdded ? "added" : ""}`}
      onSubmit={submit}
    >
      <div className="quick-add-main">
        <span className="quick-add-icon" aria-hidden="true">
          <PlusCircleIcon />
        </span>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Add task"
          aria-label="Add task"
        />

        <div className="quick-add-actions">
          <button
            type="button"
            className={`icon-btn ${hasSchedule ? "set" : ""} ${calendarOpen ? "active" : ""}`}
            onClick={() => setCalendarOpen((prev) => !prev)}
            title="Schedule date, time, or repeat"
            aria-label="Schedule"
          >
            <CalendarIcon />
          </button>
        </div>
      </div>

      {calendarOpen && (
        <div className="quick-add-popover-wrap">
          <CalendarPopover
            dueDate={dueDate}
            reminder={reminder}
            repeat={repeat}
            onChangeDueDate={setDueDate}
            onChangeReminder={setReminder}
            onChangeRepeat={setRepeat}
            onClose={() => setCalendarOpen(false)}
          />
        </div>
      )}

      {(title.trim() || calendarOpen || hasSchedule) && (
        <div className="quick-add-footer">
          <button
            type="submit"
            className="primary-btn quick-add-submit"
            disabled={!title.trim()}
          >
            Add task
          </button>
        </div>
      )}
    </form>
  );
}