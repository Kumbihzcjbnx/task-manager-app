# ✅ Task Manager App
A full-stack Personal Task Manager built with Node.js, Express, and vanilla JavaScript.

## Project Structure
```
TaskManager-App/
├── server.js          ← Backend (Node.js + Express)
├── package.json       ← Dependencies
├── data/
│   └── tasks.json     ← Database (JSON file)
└── public/
    ├── index.html     ← Frontend UI
    ├── style.css      ← Styles
    └── app.js         ← Frontend logic
```

## Features
- ✅ Add, edit, delete tasks
- ✅ Mark tasks as complete / pending
- ✅ Filter by category, status, search keyword
- ✅ Priority levels (High / Medium / Low)
- ✅ Due date with overdue detection
- ✅ Stats bar (total, pending, done, high priority)
- ✅ Data saved permanently in tasks.json
- ✅ Delete confirmation modal

## How to Run

### 1. Install Node.js
Download from https://nodejs.org (choose LTS version)

### 2. Install dependencies
Open terminal in this folder and run:
```
npm install
```

### 3. Start the server
```
npm start
```

### 4. Open in browser
Go to: http://localhost:3000

## API Endpoints
| Method | Endpoint                  | Description        |
|--------|---------------------------|--------------------|
| GET    | /api/tasks                | Get all tasks      |
| GET    | /api/tasks/:id            | Get one task       |
| POST   | /api/tasks                | Create task        |
| PUT    | /api/tasks/:id            | Update task        |
| PATCH  | /api/tasks/:id/toggle     | Toggle complete    |
| DELETE | /api/tasks/:id            | Delete task        |
| GET    | /api/stats                | Get summary stats  |
