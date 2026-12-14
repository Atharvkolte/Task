export const REPEAT_OPTIONS = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Daily" },
  { value: "weekdays", label: "Weekdays" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

const iso = (d) => {
  if (Number.isNaN(d.getTime())) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const todayISO = () => iso(new Date());

export const isOverdue = (task) => !task.completed && task.dueDate && task.dueDate < todayISO();

export const formatDate = (s) => {
  if (!s) return "";
  const d = new Date(s + "T00:00");
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

// Next due date for a repeating task (starts from today if the old date is empty/past).
export function nextDueDate(current, repeat) {
  const today = todayISO();
  let base = new Date((current || today) + "T00:00");
  if (Number.isNaN(base.getTime())) {
    base = new Date(today + "T00:00");
  }

  const step = {
    daily: () => base.setDate(base.getDate() + 1),
    weekdays: () => {
      do base.setDate(base.getDate() + 1);
      while ([0, 6].includes(base.getDay()));
    },
    weekly: () => base.setDate(base.getDate() + 7),
    monthly: () => base.setMonth(base.getMonth() + 1),
    yearly: () => base.setFullYear(base.getFullYear() + 1),
  }[repeat];

  if (!step) return current || today;

  step();
  while (iso(base) <= today && repeat === "daily") {
    base.setDate(base.getDate() + 1);
  }
  return iso(base);
}