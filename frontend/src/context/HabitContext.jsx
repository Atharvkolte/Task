import { createContext, useContext } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";
import { createStarterHabits } from "../utils/habits.js";
import { todayISO } from "../utils/date.js";

const HabitContext = createContext(null);
export const useHabits = () => useContext(HabitContext);

const uid = () => `hab-${Math.random().toString(36).slice(2, 10)}`;

export function HabitProvider({ children }) {
  const [habits, setHabits] = useLocalStorage("streak.habits", createStarterHabits);

  const addHabit = (data) => {
    setHabits((prev) => [
      ...prev,
      {
        id: uid(),
        name: data.name.trim(),
        emoji: data.emoji || "🔥",
        color: data.color || "blue",
        type: data.type || "check",
        target: data.type === "check" ? 1 : Math.max(1, Number(data.target) || 1),
        unit: data.unit || (data.type === "timer" ? "min" : ""),
        schedule: data.schedule || "daily",
        logs: {},
        notes: {},
        createdAt: Date.now(),
      },
    ]);
  };

  const updateHabit = (id, changes) => {
    setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, ...changes } : h)));
  };

  const deleteHabit = (id) => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
  };

  const setHabitLog = (id, dateISO = todayISO(), value = 0) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;
        const nextLogs = { ...(h.logs || {}) };
        if (value <= 0) {
          delete nextLogs[dateISO];
        } else {
          nextLogs[dateISO] = value;
        }
        return { ...h, logs: nextLogs };
      })
    );
  };

  const toggleHabitDay = (id, dateISO = todayISO()) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;
        const nextLogs = { ...(h.logs || {}) };
        const target = h.type === "check" ? 1 : Math.max(1, Number(h.target) || 1);
        const cur = nextLogs[dateISO] || 0;

        if (h.type === "check") {
          if (cur >= 1) delete nextLogs[dateISO];
          else nextLogs[dateISO] = 1;
        } else {
          // Clicking a grid cell cycles: empty -> partial -> complete -> empty
          if (cur === 0) nextLogs[dateISO] = target;
          else if (cur < target) nextLogs[dateISO] = target;
          else delete nextLogs[dateISO];
        }

        return { ...h, logs: nextLogs };
      })
    );
  };

  const stepHabitCount = (id, delta, dateISO = todayISO()) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;
        const nextLogs = { ...(h.logs || {}) };
        const nextVal = Math.max(0, Number(((nextLogs[dateISO] || 0) + delta).toFixed(2)));
        if (nextVal <= 0) delete nextLogs[dateISO];
        else nextLogs[dateISO] = nextVal;
        return { ...h, logs: nextLogs };
      })
    );
  };

  const addTimerSeconds = (id, seconds, dateISO = todayISO()) => {
    const mins = Number((Math.max(0, seconds) / 60).toFixed(2));
    if (mins <= 0) return 0;
    stepHabitCount(id, mins, dateISO);
    return mins;
  };

  const setHabitNote = (id, dateISO, text) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;
        const nextNotes = { ...(h.notes || {}) };
        if (!text.trim()) delete nextNotes[dateISO];
        else nextNotes[dateISO] = text;
        return { ...h, notes: nextNotes };
      })
    );
  };

  return (
    <HabitContext.Provider
      value={{
        habits,
        addHabit,
        updateHabit,
        deleteHabit,
        setHabitLog,
        toggleHabitDay,
        stepHabitCount,
        addTimerSeconds,
        setHabitNote,
      }}
    >
      {children}
    </HabitContext.Provider>
  );
}
