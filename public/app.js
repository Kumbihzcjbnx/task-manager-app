// ============================================================
//  Task Manager — Frontend
//  Communicates with Express backend at /api/tasks
// ============================================================

const API = "/api";

// ── DOM refs ──────────────────────────────────────────────────
const taskForm       = document.getElementById("taskForm");
const titleInput     = document.getElementById("title");
const descInput      = document.getElementById("description");
const categoryInput  = document.getElementById("category");
const priorityInput  = document.getElementById("priority");
const dueDateInput   = document.getElementById("dueDate");
const submitBtn      = document.getElementById("submitBtn");
const formError      = document.getElementById("formError");

const searchInput    = document.getElementById("searchInput");
const filterCategory = document.getElementById("filterCategory");
const filterStatus   = document.getElementById("filterStatus");

const taskList       = document.getElementById("taskList");
const emptyState     = document.getElementById("emptyState");

const statTotal      = document.getElementById("statTotal");
const statPending    = document.getElementById("statPending");
const statDone       = document.getElementById("statDone");
const statHigh       = document.getElementById("statHigh");

// Edit modal
const modalOverlay   = document.getElementById("modalOverlay");
const editForm       = document.getElementById("editForm");
const editId         = document.getElementById("editId");
const editTitle      = document.getElementById("editTitle");
const editDesc       = document.getElementById("editDescription");
const editCategory   = document.getElementById("editCategory");
const editPriority   = document.getElementById("editPriority");
const editDueDate    = document.getElementById("editDueDate");
const closeModal     = document.getElementById("closeModal");
const editError      = document.getElementById("editError");

// Delete modal
const deleteOverlay    = document.getElementById("deleteOverlay");
const deleteTaskTitle  = document.getElementById("deleteTaskTitle");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const cancelDeleteBtn  = document.getElementById("cancelDeleteBtn");

let pendingDeleteId = null;

// ── Init ──────────────────────────────────────────────────────
loadTasks();
loadStats();

// ── Event Listeners ───────────────────────────────────────────
taskForm.addEventListener("submit", handleAddTask);
editForm.addEventListener("submit", handleEditTask);
closeModal.addEventListener("click", () => modalOverlay.classList.remove("open"));
cancelDeleteBtn.addEventListener("click", () => deleteOverlay.classList.remove("open"));
confirmDeleteBtn.addEventListener("click", handleConfirmDelete);

let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadTasks, 300);
});
filterCategory.addEventListener("change", loadTasks);
filterStatus.addEventListener("change", loadTasks);

// Close modals on overlay click
modalOverlay.addEventListener("click", (e) => { if (e.target === modalOverlay) modalOverlay.classList.remove("open"); });
deleteOverlay.addEventListener("click", (e) => { if (e.target === deleteOverlay) deleteOverlay.classList.remove("open"); });

// ── Load Tasks ────────────────────────────────────────────────
async function loadTasks() {
  const params = new URLSearchParams();
  const search   = searchInput.value.trim();
  const category = filterCategory.value;
  const status   = filterStatus.value;
  if (search)   params.set("search",   search);
  if (category) params.set("category", category);
  if (status)   params.set("status",   status);

  try {
    const res  = await fetch(`${API}/tasks?${params}`);
    const data = await res.json();
    renderTasks(data.tasks || []);
  } catch {
    showToast("Failed to load tasks. Is the server running?", "error");
  }
}

// ── Load Stats ────────────────────────────────────────────────
async function loadStats() {
  try {
    const res  = await fetch(`${API}/stats`);
    const data = await res.json();
    const s    = data.stats;
    statTotal.textContent   = `Total: ${s.total}`;
    statPending.textContent = `Pending: ${s.pending}`;
    statDone.textContent    = `Done: ${s.completed}`;
    statHigh.textContent    = `High Priority: ${s.high}`;
  } catch { /* silent */ }
}

// ── Render Tasks ──────────────────────────────────────────────
function renderTasks(tasks) {
  // Remove old task cards (keep emptyState)
  taskList.querySelectorAll(".task-card").forEach(el => el.remove());

  if (tasks.length === 0) {
    emptyState.style.display = "block";
    return;
  }
  emptyState.style.display = "none";

  tasks.forEach(task => {
    const card = buildTaskCard(task);
    taskList.appendChild(card);
  });
}

function buildTaskCard(task) {
  const card = document.createElement("div");
  card.className = `task-card priority-${task.priority} ${task.status === "completed" ? "completed" : ""}`;
  card.dataset.id = task.id;

  const isOverdue = task.dueDate && task.status !== "completed" && new Date(task.dueDate) < new Date();
  const dueTxt    = task.dueDate
    ? `<span class="task-due ${isOverdue ? "overdue" : ""}">📅 ${formatDate(task.dueDate)}${isOverdue ? " (overdue)" : ""}</span>`
    : "";

  card.innerHTML = `
    <div class="task-check ${task.status === "completed" ? "checked" : ""}" data-id="${task.id}" title="Toggle complete">
      ${task.status === "completed" ? "✓" : ""}
    </div>
    <div class="task-body">
      <div class="task-title">${escHtml(task.title)}</div>
      ${task.description ? `<div class="task-desc">${escHtml(task.description)}</div>` : ""}
      <div class="task-meta">
        <span class="badge badge-category">${escHtml(task.category)}</span>
        <span class="badge badge-${task.priority}">${task.priority}</span>
        <span class="badge badge-${task.status}">${task.status}</span>
        ${dueTxt}
      </div>
    </div>
    <div class="task-actions">
      <button class="btn-icon edit-btn"   data-id="${task.id}" title="Edit">✏️</button>
      <button class="btn-icon delete-btn" data-id="${task.id}" title="Delete">🗑️</button>
    </div>
  `;

  card.querySelector(".task-check").addEventListener("click", () => toggleTask(task.id));
  card.querySelector(".edit-btn").addEventListener("click",   () => openEditModal(task));
  card.querySelector(".delete-btn").addEventListener("click", () => openDeleteModal(task));

  return card;
}

// ── Add Task ──────────────────────────────────────────────────
async function handleAddTask(e) {
  e.preventDefault();
  formError.textContent = "";

  const body = {
    title       : titleInput.value.trim(),
    description : descInput.value.trim(),
    category    : categoryInput.value,
    priority    : priorityInput.value,
    dueDate     : dueDateInput.value
  };

  if (!body.title) { formError.textContent = "Title is required."; return; }

  try {
    const res  = await fetch(`${API}/tasks`, {
      method  : "POST",
      headers : { "Content-Type": "application/json" },
      body    : JSON.stringify(body)
    });
    const data = await res.json();
    if (!data.success) { formError.textContent = data.message; return; }

    taskForm.reset();
    showToast("Task added!");
    loadTasks();
    loadStats();
  } catch {
    formError.textContent = "Server error. Please try again.";
  }
}

// ── Toggle Complete ───────────────────────────────────────────
async function toggleTask(id) {
  try {
    await fetch(`${API}/tasks/${id}/toggle`, { method: "PATCH" });
    loadTasks();
    loadStats();
  } catch {
    showToast("Failed to update task.", "error");
  }
}

// ── Edit Modal ────────────────────────────────────────────────
function openEditModal(task) {
  editId.value          = task.id;
  editTitle.value       = task.title;
  editDesc.value        = task.description;
  editCategory.value    = task.category;
  editPriority.value    = task.priority;
  editDueDate.value     = task.dueDate || "";
  editError.textContent = "";
  modalOverlay.classList.add("open");
  editTitle.focus();
}

async function handleEditTask(e) {
  e.preventDefault();
  editError.textContent = "";

  const id   = editId.value;
  const body = {
    title       : editTitle.value.trim(),
    description : editDesc.value.trim(),
    category    : editCategory.value,
    priority    : editPriority.value,
    dueDate     : editDueDate.value
  };

  if (!body.title) { editError.textContent = "Title is required."; return; }

  try {
    const res  = await fetch(`${API}/tasks/${id}`, {
      method  : "PUT",
      headers : { "Content-Type": "application/json" },
      body    : JSON.stringify(body)
    });
    const data = await res.json();
    if (!data.success) { editError.textContent = data.message; return; }

    modalOverlay.classList.remove("open");
    showToast("Task updated!");
    loadTasks();
    loadStats();
  } catch {
    editError.textContent = "Server error. Please try again.";
  }
}

// ── Delete Modal ──────────────────────────────────────────────
function openDeleteModal(task) {
  pendingDeleteId             = task.id;
  deleteTaskTitle.textContent = `"${task.title}"`;
  deleteOverlay.classList.add("open");
}

async function handleConfirmDelete() {
  if (!pendingDeleteId) return;
  try {
    await fetch(`${API}/tasks/${pendingDeleteId}`, { method: "DELETE" });
    deleteOverlay.classList.remove("open");
    pendingDeleteId = null;
    showToast("Task deleted.");
    loadTasks();
    loadStats();
  } catch {
    showToast("Failed to delete task.", "error");
  }
}

// ── Helpers ───────────────────────────────────────────────────
function escHtml(str) {
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function formatDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// Simple toast notification
function showToast(msg, type = "success") {
  const t = document.createElement("div");
  t.textContent = msg;
  t.style.cssText = `
    position:fixed; bottom:24px; right:24px; z-index:999;
    background:${type === "error" ? "#e74c3c" : "#27ae60"};
    color:#fff; padding:12px 22px; border-radius:10px;
    font-size:.9rem; font-weight:600;
    box-shadow:0 4px 16px rgba(0,0,0,.2);
    animation: fadeIn .3s ease;
  `;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}
