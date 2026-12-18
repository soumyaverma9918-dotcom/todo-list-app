# Tasks — Simple To-Do List

A clean, zero-dependency To-Do List web app built with plain HTML, CSS, and JavaScript.

## Features

- **Add** tasks (button click or `Enter`) with empty-input validation
- **Edit** tasks inline — update text, priority, and due date (`Enter` saves, `Escape` cancels)
- **Delete** tasks instantly
- **Complete** tasks with checkbox & strikethrough
- **Priority tags** — `Low`, `Medium`, and `High` color-coded badges
- **Due dates** — optional date picker with `Due today` and `Overdue` highlights for active tasks
- **Dark mode toggle** — respects OS preference and persists in `localStorage` (`todo_app_theme_v1`)
- **Filter** by All / Active / Completed, remaining counter, and Clear completed
- **Persistent storage** via browser `localStorage` (`todo_app_items_v1`)
- Safe DOM rendering (`textContent`, no raw `innerHTML` for user input)

## Usage

Open `index.html` directly in any browser — no build step required.
