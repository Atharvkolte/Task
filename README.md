# ✅ Todo App

A clean, responsive task management app built with React and Vite. Create tasks, organize them into lists, set due dates and repeats, and get reminders. The frontend currently stores app state in the browser; the backend now includes the per-user todo and habit data foundation for a later API integration.

> Calendar and Streak screens are planned next.

## ✨ Features

- **Quick add**: add tasks instantly from the top of the list
- **Detailed task creation**: use the create panel to set details, due dates, and more
- **Task details view**: view and edit a task in a side panel
- **Multiple lists**: organize tasks with the sidebar
- **Repeating tasks**: date and repeat helpers handle recurring tasks
- **Reminders**: get notified when a task is due
- **Persistent storage**: tasks are saved in `localStorage` and survive page reloads
- **Themeable UI**: colors and styles are controlled through CSS variables

## 🛠️ Tech Stack

- [React](https://react.dev/): UI library
- [Vite](https://vitejs.dev/): build tool and dev server
- React Context API: state management
- Plain CSS with theme variables: styling

## 🚀 Getting Started

### Backend database setup

The backend uses PostgreSQL and Alembic. From `backend/`, configure `DATABASE_URL` in `.env` using the format shown in `.env.example`, then apply migrations:

```bash
alembic upgrade head
```

The migration creates UUID-backed task lists, tasks, subtasks, habits, and dated habit entries. The backend currently exposes per-user todo, habit, and calendar endpoints; deleting a user cascades through that user's data. Registration seeds the default **My Tasks** and **computer** lists. The frontend is not yet connected to these endpoints; it continues to use browser storage until the later integration and testing phase.

Install backend dependencies with `uv sync` (or `pip install -r requirements.txt`) before running Alembic.

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- npm (comes with Node.js)

### Installation

```bash
# Clone the repository
git clone https://github.com/Atharvkolte/Task.git

# Go into the project folder
cd Task

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will be available at `http://localhost:5173` (Vite's default port).

The Vite development server proxies `/api` requests to `http://127.0.0.1:8000`. Start the backend before signing in. Set `VITE_API_BASE_URL` when the frontend needs to call a separately hosted API.

On the first successful sign-in in a browser with legacy localStorage data, Taskly imports the saved lists, tasks, subtasks, habits, logs, and notes into that account, then clears the legacy data keys. This is a one-time browser migration; the old data has no user ownership, so it is assigned to the first account that completes the import.

### Production Build

```bash
npm run build     # creates an optimized build in /dist
npm run preview   # preview the production build locally
```

## 📁 Project Structure

```
Task/
├── index.html
├── vite.config.js
├── package.json
└── src/
    ├── pages/                  # One file per screen (Todo now; Calendar and Streak next)
    ├── components/
    │   ├── layout/             # TopBar, Sidebar
    │   └── tasks/              # TaskList, TaskItem, TaskDetails,
    │                           # QuickAddTask, CreateTaskPanel
    ├── context/
    │   └── TaskContext.jsx     # All task/list state and actions
    ├── hooks/
    │   ├── useLocalStorage.js  # Persist state in localStorage
    │   └── useReminders.js     # Task reminder logic
    ├── utils/
    │   └── date.js             # Date and repeat helpers
    └── styles/
        └── index.css           # Theme variables and styles
```

## 🗺️ Roadmap

- [x] Todo screen with lists, quick add, and task details
- [x] Reminders and repeating tasks
- [ ] Calendar view
- [ ] Streak tracking
- [ ] Dark / light theme toggle
- [ ] Drag-and-drop task reordering

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

## 📄 License

This project currently has no license. Consider adding one (e.g. [MIT](https://choosealicense.com/licenses/mit/)).

## 👤 Author

**Atharv Kolte**
GitHub: [@Atharvkolte](https://github.com/Atharvkolte)
