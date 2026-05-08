// ============================================================
//  Task Manager — Backend Server
//  Stack : Node.js + Express
//  Data  : data/tasks.json  (no DB server needed)
//  Port  : 3000
//  Run   : node server.js
// ============================================================

const express = require("express");
const cors    = require("cors");
const fs      = require("fs");
const path    = require("path");

const app     = express();
const PORT    = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "data", "tasks.json");

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ── File helpers ──────────────────────────────────────────────
function readTasks() {
  if (!fs.existsSync(DB_FILE)) return [];
  const raw = fs.readFileSync(DB_FILE, "utf-8");
  try { return JSON.parse(raw || "[]"); }
  catch { return []; }
}

function writeTasks(tasks) {
  fs.writeFileSync(DB_FILE, JSON.stringify(tasks, null, 2));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ── API Routes ────────────────────────────────────────────────

// GET /api/tasks  — list all (supports ?category=&status=&search=)
app.get("/api/tasks", (req, res) => {
  let tasks = readTasks();
  const { category, status, search } = req.query;
  if (category && category !== "all")
    tasks = tasks.filter(t => t.category === category);
  if (status && status !== "all")
    tasks = tasks.filter(t => t.status === status);
  if (search) {
    const kw = search.toLowerCase();
    tasks = tasks.filter(t =>
      t.title.toLowerCase().includes(kw) ||
      t.description.toLowerCase().includes(kw)
    );
  }
  res.json({ success: true, tasks });
});

// GET /api/tasks/:id  — single task
app.get("/api/tasks/:id", (req, res) => {
  const task = readTasks().find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ success: false, message: "Task not found" });
  res.json({ success: true, task });
});

// POST /api/tasks  — create
app.post("/api/tasks", (req, res) => {
  const { title, description, category, priority, dueDate } = req.body;
  if (!title || !title.trim())
    return res.status(400).json({ success: false, message: "Title is required" });

  const tasks   = readTasks();
  const newTask = {
    id          : generateId(),
    title       : title.trim(),
    description : (description || "").trim(),
    category    : category || "general",
    priority    : priority || "medium",
    status      : "pending",
    dueDate     : dueDate  || "",
    createdAt   : new Date().toISOString(),
    updatedAt   : new Date().toISOString()
  };
  tasks.push(newTask);
  writeTasks(tasks);
  res.status(201).json({ success: true, task: newTask });
});

// PUT /api/tasks/:id  — update
app.put("/api/tasks/:id", (req, res) => {
  const tasks = readTasks();
  const idx   = tasks.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: "Task not found" });

  const { title, description, category, priority, status, dueDate } = req.body;
  if (title !== undefined && !title.trim())
    return res.status(400).json({ success: false, message: "Title cannot be empty" });

  tasks[idx] = {
    ...tasks[idx],
    ...(title       !== undefined && { title: title.trim() }),
    ...(description !== undefined && { description: description.trim() }),
    ...(category    !== undefined && { category }),
    ...(priority    !== undefined && { priority }),
    ...(status      !== undefined && { status }),
    ...(dueDate     !== undefined && { dueDate }),
    updatedAt: new Date().toISOString()
  };
  writeTasks(tasks);
  res.json({ success: true, task: tasks[idx] });
});

// PATCH /api/tasks/:id/toggle  — toggle pending <-> completed
app.patch("/api/tasks/:id/toggle", (req, res) => {
  const tasks = readTasks();
  const idx   = tasks.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: "Task not found" });

  tasks[idx].status    = tasks[idx].status === "completed" ? "pending" : "completed";
  tasks[idx].updatedAt = new Date().toISOString();
  writeTasks(tasks);
  res.json({ success: true, task: tasks[idx] });
});

// DELETE /api/tasks/:id  — delete
app.delete("/api/tasks/:id", (req, res) => {
  const tasks = readTasks();
  const idx   = tasks.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: "Task not found" });

  const [deleted] = tasks.splice(idx, 1);
  writeTasks(tasks);
  res.json({ success: true, task: deleted });
});

// GET /api/stats  — summary counts
app.get("/api/stats", (req, res) => {
  const tasks = readTasks();
  res.json({
    success: true,
    stats: {
      total     : tasks.length,
      completed : tasks.filter(t => t.status === "completed").length,
      pending   : tasks.filter(t => t.status === "pending").length,
      high      : tasks.filter(t => t.priority === "high" && t.status === "pending").length
    }
  });
});

// Fallback → serve frontend
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ── Start ─────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n  ✅  Task Manager running at http://localhost:${PORT}`);
  console.log("  Press Ctrl+C to stop\n");
});
