const STORAGE_KEY = "todo_app_items_v1";

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const errorMsg = document.getElementById("error-msg");
const list = document.getElementById("todo-list");
const emptyState = document.getElementById("empty-state");
const emptyText = document.getElementById("empty-text");
const counter = document.getElementById("task-counter");
const clearCompletedBtn = document.getElementById("clear-completed");
const filterBtns = document.querySelectorAll(".filter-btn");

let todos = loadTodos();
let currentFilter = "all";
let editingId = null;

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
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

function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    showError("Please enter a task before adding.");
    input.focus();
    return;
  }

  clearError();
  todos.unshift({
    id: generateId(),
    text: trimmed,
    completed: false,
    createdAt: Date.now(),
  });
  saveTodos();
  input.value = "";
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

function saveEdit(id, newText) {
  const trimmed = newText.trim();
  if (!trimmed) {
    showError("Task text cannot be empty.");
    const editInput = list.querySelector(".edit-input");
    if (editInput) editInput.focus();
    return;
  }

  clearError();
  todos = todos.map((todo) =>
    todo.id === id ? { ...todo, text: trimmed } : todo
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
    checkbox.setAttribute("aria-label", `Mark "${todo.text}" as ${todo.completed ? "active" : "completed"}`);
    checkbox.addEventListener("change", () => toggleTodo(todo.id));
    li.appendChild(checkbox);

    const actions = document.createElement("div");
    actions.className = "todo-actions";

    if (editingId === todo.id) {
      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "edit-input";
      editInput.value = todo.text;
      editInput.maxLength = 200;
      editInput.setAttribute("aria-label", "Edit task text");

      editInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          saveEdit(todo.id, editInput.value);
        } else if (e.key === "Escape") {
          cancelEdit();
        }
      });

      li.appendChild(editInput);
      actions.appendChild(
        createActionButton("Save", "save", () => saveEdit(todo.id, editInput.value), "Save task")
      );
      actions.appendChild(
        createActionButton("Cancel", "", cancelEdit, "Cancel editing")
      );
    } else {
      const span = document.createElement("span");
      span.className = "todo-text";
      span.textContent = todo.text;
      span.title = "Double-click to edit";
      span.addEventListener("dblclick", () => startEdit(todo.id));
      li.appendChild(span);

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
  addTodo(input.value);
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

render();
