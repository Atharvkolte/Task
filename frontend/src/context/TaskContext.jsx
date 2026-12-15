// All task + list state lives here. Components only call these functions.
import { createContext, useContext } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";
import { nextDueDate } from "../utils/date.js";

const TaskContext = createContext(null);
export const useTasks = () => useContext(TaskContext);

const uid = () => Math.random().toString(36).slice(2, 10);

export function TaskProvider({ children }) {
  const [tasks, setTasks] = useLocalStorage("todo.tasks", []);
  const [lists, setLists] = useLocalStorage("todo.lists", [
    { id: "my-tasks", name: "My Tasks" },
    { id: "computer", name: "computer" },
  ]);

  const patch = (id, fn) => setTasks((all) => all.map((t) => (t.id === id ? fn(t) : t)));

  const addTask = (data = {}) => {
    const fallbackListId = lists[0]?.id || "my-tasks";
    const resolvedListId =
      data.listId && lists.some((l) => l.id === data.listId)
        ? data.listId
        : fallbackListId;

    setTasks((all) => [
      ...all,
      {
        id: uid(),
        title: "",
        description: "",
        completed: false,
        starred: false,
        dueDate: "",
        reminder: "",
        duration: 60,
        reminded: false,
        repeat: "none",
        subtasks: [],
        createdAt: Date.now(),
        ...data,
        listId: resolvedListId,
      },
    ]);
  };

  const updateTask = (id, changes) => patch(id, (t) => ({ ...t, ...changes }));
  const deleteTask = (id) => setTasks((all) => all.filter((t) => t.id !== id));

  const deleteCompletedTasks = (taskIds) => {
    const idSet = new Set(taskIds);
    setTasks((all) => all.filter((t) => !(t.completed && idSet.has(t.id))));
  };

  // Repeating tasks move to their next date instead of being completed.
  const toggleTask = (id) =>
    patch(id, (t) => {
      if (!t.completed && t.repeat && t.repeat !== "none") {
        return { ...t, dueDate: nextDueDate(t.dueDate, t.repeat), reminder: "", reminded: false };
      }
      return { ...t, completed: !t.completed };
    });

  const addSubtask = (id, title) =>
    patch(id, (t) => ({ ...t, subtasks: [...t.subtasks, { id: uid(), title, done: false }] }));

  const toggleSubtask = (id, subId) =>
    patch(id, (t) => ({
      ...t,
      subtasks: t.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)),
    }));

  const addList = (name) => {
    const id = uid();
    setLists((l) => [...l, { id, name }]);
    return id;
  };

  const deleteList = (id) => {
    setLists((all) => all.filter((l) => l.id !== id));
    setTasks((all) => all.filter((t) => t.listId !== id));
  };

  // Toggle all tasks in a list
  const toggleListCompletion = (listId) => {
    const listTasks = tasks.filter((t) => t.listId === listId);
    const allCompleted = listTasks.every((t) => t.completed);

    setTasks((all) =>
      all.map((t) =>
        t.listId === listId ? { ...t, completed: !allCompleted } : t
      )
    );
  };

  const value = {
    tasks,
    lists,
    addTask,
    updateTask,
    deleteTask,
    deleteCompletedTasks,
    toggleTask,
    addSubtask,
    toggleSubtask,
    addList,
    deleteList,
    toggleListCompletion,
  };

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}