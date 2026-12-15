import { habitAPI, todoAPI } from "./api.js";
import { habitToApi, taskToApi } from "./normalize.js";

const IMPORT_KEY = "taskly.apiImport.v1";
const LEGACY_KEYS = ["todo.tasks", "todo.lists", "streak.habits", "taskly.users"];
let importPromise;

function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveState(state) {
  localStorage.setItem(IMPORT_KEY, JSON.stringify(state));
}

function getImportState(userId) {
  const saved = readJson(IMPORT_KEY, null);
  if (saved?.status === "complete") return saved;
  if (saved?.source) {
    if (saved.ownerId && saved.ownerId !== userId) {
      throw new Error("The browser's pending data import belongs to a different account");
    }
    return saved;
  }

  const source = {
    tasks: readJson("todo.tasks", []),
    lists: readJson("todo.lists", []),
    habits: readJson("streak.habits", []),
  };
  const state = {
    status: "in_progress",
    ownerId: userId,
    source,
    lists: {},
    tasks: {},
    subtasks: {},
    habits: {},
    entries: {},
  };
  saveState(state);
  return state;
}

async function runImport(userId) {
  const state = getImportState(userId);
  if (state.status === "complete") return;

  const serverLists = await todoAPI.getLists();
  const listByName = new Map();
  for (const list of serverLists) {
    const name = list.name.toLowerCase();
    listByName.set(name, [...(listByName.get(name) || []), list]);
  }
  const usedListIds = new Set(Object.values(state.lists));
  for (const list of state.source.lists || []) {
    if (!list?.id || state.lists[list.id]) continue;
    const name = String(list.name || "").trim().toLowerCase();
    let imported = listByName.get(name)?.find((candidate) => !usedListIds.has(candidate.id));
    if (!imported) {
      imported = await todoAPI.createList({ name: String(list.name || "My Tasks").trim() || "My Tasks" });
      listByName.set(imported.name.toLowerCase(), [...(listByName.get(imported.name.toLowerCase()) || []), imported]);
    }
    state.lists[list.id] = imported.id;
    usedListIds.add(imported.id);
    saveState(state);
  }
  const fallbackListId = serverLists[0]?.id || [...listByName.values()][0]?.[0]?.id;

  for (const task of state.source.tasks || []) {
    if (!task?.id || state.tasks[task.id] || !String(task.title || "").trim()) continue;
    const apiTask = taskToApi({
      listId: state.lists[task.listId] || fallbackListId,
      title: String(task.title).trim(),
      description: task.description || null,
      completed: Boolean(task.completed),
      starred: Boolean(task.starred),
      dueDate: task.dueDate || null,
      reminder: task.reminder || null,
      duration: Number(task.duration) || null,
      reminded: Boolean(task.reminded),
      repeat: task.repeat && task.repeat !== "none" ? task.repeat : null,
    });
    if (!apiTask.list_id) continue;
    const imported = await todoAPI.createTask(apiTask);
    state.tasks[task.id] = imported.id;
    saveState(state);

    const subtasks = task.subtasks || [];
    const completedCount = state.subtasks[task.id] || 0;
    for (let i = completedCount; i < subtasks.length; i++) {
      const subtask = subtasks[i];
      if (subtask?.title?.trim()) {
        const created = await todoAPI.addSubtask(imported.id, { title: subtask.title.trim() });
        if (subtask.done) {
          await todoAPI.updateSubtask(imported.id, created.id, { done: true });
        }
      }
      state.subtasks[task.id] = i + 1;
      saveState(state);
    }
  }

  for (const habit of state.source.habits || []) {
    if (!habit?.id) continue;
    if (!state.habits[habit.id]) {
      const created = await habitAPI.createHabit(habitToApi({
        name: String(habit.name || "Habit").trim() || "Habit",
        emoji: habit.emoji || "✅",
        color: habit.color || "blue",
        type: ["check", "count", "timer"].includes(habit.type) ? habit.type : "check",
        target: Math.max(1, Number(habit.target) || 1),
        unit: habit.unit || null,
        schedule: habit.schedule || "daily",
      }));
      state.habits[habit.id] = created.id;
      saveState(state);
    }
    const habitId = state.habits[habit.id];
    const logs = habit.logs || {};
    const notes = habit.notes || {};
    const dates = new Set([...Object.keys(logs), ...Object.keys(notes)]);
    for (const entryDate of dates) {
      const valueKey = `${habit.id}:${entryDate}:value`;
      const noteKey = `${habit.id}:${entryDate}:note`;
      if (!state.entries[valueKey]) {
        await habitAPI.setEntry(habitId, entryDate, Math.max(0, Number(logs[entryDate]) || 0));
        state.entries[valueKey] = true;
        saveState(state);
      }
      if (Object.hasOwn(notes, entryDate) && !state.entries[noteKey]) {
        await habitAPI.setNote(habitId, entryDate, notes[entryDate] || null);
        state.entries[noteKey] = true;
        saveState(state);
      }
    }
  }

  state.status = "complete";
  delete state.source;
  saveState(state);
  LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
}

export function ensureLegacyDataImported(userId) {
  if (!importPromise) {
    importPromise = runImport(userId).catch((error) => {
      importPromise = null;
      throw error;
    });
  }
  return importPromise;
}
