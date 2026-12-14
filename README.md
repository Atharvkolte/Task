# Todo App

```bash
npm install
npm run dev
```

## Structure
- `src/pages/` – one file per screen (Todo now; Calendar and Streak next)
- `src/components/layout/` – TopBar, Sidebar
- `src/components/tasks/` – TaskList, TaskItem, TaskDetails, QuickAddTask, CreateTaskPanel
- `src/context/TaskContext.jsx` – all task/list state and actions
- `src/hooks/` – useLocalStorage, useReminders
- `src/utils/date.js` – date + repeat helpers
- `src/styles/index.css` – theme variables and styles
