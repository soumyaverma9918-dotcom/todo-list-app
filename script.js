const STORAGE_KEY = "todo_app_items_v1";
const THEME_KEY = "todo_app_theme_v1";

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const priorityInput = document.getElementById("priority-input");
const dueInput = document.getElementById("due-input");
const errorMsg = document.getElementById("error-msg");
const list = document.getElementById("todo-list");
const emptyState = document.getElementById("empty-state");
const emptyText = document.getElementById("empty-text");
const counter = document.getElementById("task-counter");
const clearCompletedBtn = document.getElementById("clear-completed");
const filterBtns = document.querySelectorAll(".filter-btn");
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");

let todos = loadTodos();
let currentFilter = "all";
let editingId = null;

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch {
    saved = null;
  }
  const prefersDark =
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved === "dark" || saved === "light" ? saved : prefersDark ? "dark" : "light";
  applyTheme(theme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeIcon.textContent = theme === "dark" ? "Light" : "Dark";
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
  );
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // ignore storage errors for theme preference
  }
}

function normalizeTodo(item) {
  return {
    id: item.id,
    text: String(item.text || ""),
    completed: Boolean(item.completed),
    priority: ["low", "medium", "high"].includes(item.priority) ? item.priority : "medium",
    dueDate: typeof item.dueDate === "string" ? item.dueDate : "",
    createdAt: item.createdAt || Date.now(),
  };
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeTodo) : [];
  } catch {
    return [];
  }
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch {
    showError("Could not save tasks to local storage.");
  }
}

function generateId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function showError(message) {
  errorMsg.textContent = message;
}

function clearError() {
  errorMsg.textContent = "";
}

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDueDate(isoDate, completed) {
  if (!isoDate) return null;
  const today = getTodayIso();
  const [y, m, d] = isoDate.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);
  const formatted = dateObj.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  if (!completed && isoDate < today) {
    return { label: `Overdue · ${formatted}`, status: "overdue" };
  }
  if (!completed && isoDate === today) {
    return { label: "Due today", status: "today" };
  }
  return { label: `Due ${formatted}`, status: "upcoming" };
}

function addTodo(text, priority, dueDate) {
  const trimmed = text.trim();
  if (!trimmed) {
    showError("Please enter a task before adding.");
    input.focus();
    return;
  }

  clearError();
  todos.unshift(
    normalizeTodo({
      id: generateId(),
      text: trimmed,
      completed: false,
      priority,
      dueDate,
      createdAt: Date.now(),
    })
  );
  saveTodos();
  input.value = "";
  dueInput.value = "";
  priorityInput.value = "medium";
  render();
}

function toggleTodo(id) {
  todos = todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo
  );
  saveTodos();
  render();
}

function deleteTodo(id) {
  if (editingId === id) editingId = null;
  todos = todos.filter((todo) => todo.id !== id);
  saveTodos();
  render();
}

function startEdit(id) {
  clearError();
  editingId = id;
  render();
  const editInput = list.querySelector(".edit-input");
  if (editInput) {
    editInput.focus();
    editInput.setSelectionRange(editInput.value.length, editInput.value.length);
  }
}

function saveEdit(id, newText, newPriority, newDueDate) {
  const trimmed = newText.trim();
  if (!trimmed) {
    showError("Task text cannot be empty.");
    const editInput = list.querySelector(".edit-input");
    if (editInput) editInput.focus();
    return;
  }

  clearError();
  todos = todos.map((todo) =>
    todo.id === id
      ? { ...todo, text: trimmed, priority: newPriority, dueDate: newDueDate }
      : todo
  );
  editingId = null;
  saveTodos();
  render();
}

function cancelEdit() {
  clearError();
  editingId = null;
  render();
}

function getFilteredTodos() {
  if (currentFilter === "active") {
    return todos.filter((t) => !t.completed);
  }
  if (currentFilter === "completed") {
    return todos.filter((t) => t.completed);
  }
  return todos;
}

function createActionButton(label, className, onClick, ariaLabel) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `icon-btn ${className}`.trim();
  btn.textContent = label;
  btn.setAttribute("aria-label", ariaLabel);
  btn.addEventListener("click", onClick);
  return btn;
}

function createPrioritySelect(selectedValue) {
  const select = document.createElement("select");
  select.setAttribute("aria-label", "Edit task priority");
  ["low", "medium", "high"].forEach((level) => {
    const opt = document.createElement("option");
    opt.value = level;
    opt.textContent = `${level.charAt(0).toUpperCase()}${level.slice(1)} priority`;
    if (level === selectedValue) opt.selected = true;
    select.appendChild(opt);
  });
  return select;
}

function render() {
  list.innerHTML = "";
  const visibleTodos = getFilteredTodos();

  const remainingCount = todos.filter((t) => !t.completed).length;
  const completedCount = todos.length - remainingCount;
  counter.textContent = `${remainingCount} remaining`;
  clearCompletedBtn.disabled = completedCount === 0;

  if (visibleTodos.length === 0) {
    emptyState.hidden = false;
    if (todos.length === 0) {
      emptyText.textContent = "No tasks yet. Add one above to get started.";
    } else if (currentFilter === "active") {
      emptyText.textContent = "All caught up — no active tasks.";
    } else {
      emptyText.textContent = "No completed tasks yet.";
    }
  } else {
    emptyState.hidden = true;
  }

  visibleTodos.forEach((todo) => {
    const li = document.createElement("li");
    li.className = `todo-item${todo.completed ? " completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.checked = todo.completed;
    checkbox.setAttribute(
      "aria-label",
      `Mark "${todo.text}" as ${todo.completed ? "active" : "completed"}`
    );
    checkbox.addEventListener("change", () => toggleTodo(todo.id));
    li.appendChild(checkbox);

    const actions = document.createElement("div");
    actions.className = "todo-actions";

    if (editingId === todo.id) {
      const editFields = document.createElement("div");
      editFields.className = "edit-fields";

      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "edit-input";
      editInput.value = todo.text;
      editInput.maxLength = 200;
      editInput.setAttribute("aria-label", "Edit task text");

      const editMeta = document.createElement("div");
      editMeta.className = "edit-meta";
      const editPriority = createPrioritySelect(todo.priority);
      const editDue = document.createElement("input");
      editDue.type = "date";
      editDue.value = todo.dueDate;
      editDue.setAttribute("aria-label", "Edit task due date");
      editMeta.appendChild(editPriority);
      editMeta.appendChild(editDue);

      editInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          saveEdit(todo.id, editInput.value, editPriority.value, editDue.value);
        } else if (e.key === "Escape") {
          cancelEdit();
        }
      });

      editFields.appendChild(editInput);
      editFields.appendChild(editMeta);
      li.appendChild(editFields);

      actions.appendChild(
        createActionButton(
          "Save",
          "save",
          () => saveEdit(todo.id, editInput.value, editPriority.value, editDue.value),
          "Save task"
        )
      );
      actions.appendChild(
        createActionButton("Cancel", "", cancelEdit, "Cancel editing")
      );
    } else {
      const content = document.createElement("div");
      content.className = "todo-content";

      const span = document.createElement("span");
      span.className = "todo-text";
      span.textContent = todo.text;
      span.title = "Double-click to edit";
      span.addEventListener("dblclick", () => startEdit(todo.id));
      content.appendChild(span);

      const badges = document.createElement("div");
      badges.className = "todo-badges";

      const priorityBadge = document.createElement("span");
      priorityBadge.className = `badge priority-${todo.priority}`;
      priorityBadge.textContent = todo.priority;
      badges.appendChild(priorityBadge);

      const dueInfo = formatDueDate(todo.dueDate, todo.completed);
      if (dueInfo) {
        const dueBadge = document.createElement("span");
        dueBadge.className = `badge due ${dueInfo.status}`;
        dueBadge.textContent = dueInfo.label;
        badges.appendChild(dueBadge);
      }

      content.appendChild(badges);
      li.appendChild(content);

      actions.appendChild(
        createActionButton("Edit", "", () => startEdit(todo.id), `Edit "${todo.text}"`)
      );
      actions.appendChild(
        createActionButton("Delete", "delete", () => deleteTodo(todo.id), `Delete "${todo.text}"`)
      );
    }

    li.appendChild(actions);
    list.appendChild(li);
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  addTodo(input.value, priorityInput.value, dueInput.value);
});

input.addEventListener("input", () => {
  if (errorMsg.textContent) clearError();
});

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    editingId = null;
    clearError();
    filterBtns.forEach((b) => {
      const isActive = b === btn;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-selected", String(isActive));
    });
    render();
  });
});

clearCompletedBtn.addEventListener("click", () => {
  todos = todos.filter((t) => !t.completed);
  saveTodos();
  render();
});

themeToggle.addEventListener("click", toggleTheme);

initTheme();
render();
