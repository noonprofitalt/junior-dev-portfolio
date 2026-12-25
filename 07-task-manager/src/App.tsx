import { FormEvent, useCallback, useEffect, useState } from "react";
import { createTask, deleteTask, listTasks, updateTask } from "./api";
import type { Task, TaskFilter, TaskPriority } from "./types";

const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];
const FILTERS: { value: TaskFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState<TaskPriority>("medium");
  const [editDueDate, setEditDueDate] = useState("");

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listTasks(filter, search);
      setTasks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTasks();
    }, search ? 200 : 0);
    return () => clearTimeout(timer);
  }, [loadTasks, search]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter a task title.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await createTask({
        title: title.trim(),
        description: description.trim(),
        priority,
        dueDate: dueDate || null,
      });
      setTitle("");
      setDescription("");
      setPriority("medium");
      setDueDate("");
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleComplete(task: Task) {
    setError(null);
    try {
      await updateTask(task.id, { completed: !task.completed });
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update task");
    }
  }

  function startEdit(task: Task) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditPriority(task.priority);
    setEditDueDate(task.dueDate ?? "");
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit(e: FormEvent, id: number) {
    e.preventDefault();
    if (!editTitle.trim()) {
      setError("Task title cannot be empty.");
      return;
    }

    setError(null);
    try {
      await updateTask(id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        priority: editPriority,
        dueDate: editDueDate || null,
      });
      setEditingId(null);
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    }
  }

  async function handleDelete(task: Task) {
    const confirmed = window.confirm(`Delete "${task.title}"?`);
    if (!confirmed) return;

    setError(null);
    try {
      await deleteTask(task.id);
      if (editingId === task.id) setEditingId(null);
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete task");
    }
  }

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="page">
      <header className="header">
        <div>
          <h1>Task Manager</h1>
          <p className="subtitle">Create, organize, and track your tasks — backed by Neon PostgreSQL.</p>
        </div>
        <div className="stats" aria-label="Task summary">
          <span>{tasks.length} shown</span>
          <span className="dot" aria-hidden="true">·</span>
          <span>{completedCount} completed</span>
        </div>
      </header>

      {error && (
        <div className="alert" role="alert">
          <span>{error}</span>
          <button type="button" className="icon-btn" onClick={() => setError(null)} aria-label="Dismiss error">
            ×
          </button>
        </div>
      )}

      <section className="card" aria-labelledby="new-task-heading">
        <h2 id="new-task-heading" className="section-title">New Task</h2>
        <form onSubmit={handleCreate} className="create-form">
          <div className="field field-wide">
            <label htmlFor="task-title">Title *</label>
            <input
              id="task-title"
              type="text"
              placeholder="e.g., Prepare API documentation"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="task-priority">Priority</label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="task-due">Due date</label>
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <div className="field field-full">
            <label htmlFor="task-desc">Description</label>
            <textarea
              id="task-desc"
              rows={2}
              placeholder="Optional details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
            />
          </div>

          <div className="form-actions field-full">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Adding..." : "Add Task"}
            </button>
          </div>
        </form>
      </section>

      <section className="toolbar" aria-label="Filter and search tasks">
        <div className="filter-group" role="tablist" aria-label="Task status filter">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              role="tab"
              aria-selected={filter === f.value}
              className={`tab-btn ${filter === f.value ? "active" : ""}`}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="search-input"
          placeholder="Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search tasks"
        />
      </section>

      <section className="task-list" aria-live="polite">
        {loading ? (
          <p className="empty-state">Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <p className="empty-state">
            {search.trim()
              ? "No tasks match your search."
              : filter === "completed"
                ? "No completed tasks yet."
                : filter === "active"
                  ? "All caught up — no active tasks."
                  : "No tasks yet. Add your first task above."}
          </p>
        ) : (
          tasks.map((task) => {
            const isEditing = editingId === task.id;
            return (
              <article key={task.id} className={`task-card ${task.completed ? "completed" : ""}`}>
                {isEditing ? (
                  <form onSubmit={(e) => handleSaveEdit(e, task.id)} className="edit-form">
                    <div className="field field-wide">
                      <label htmlFor={`edit-title-${task.id}`}>Title *</label>
                      <input
                        id={`edit-title-${task.id}`}
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        maxLength={120}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor={`edit-priority-${task.id}`}>Priority</label>
                      <select
                        id={`edit-priority-${task.id}`}
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p.charAt(0).toUpperCase() + p.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor={`edit-due-${task.id}`}>Due date</label>
                      <input
                        id={`edit-due-${task.id}`}
                        type="date"
                        value={editDueDate}
                        onChange={(e) => setEditDueDate(e.target.value)}
                      />
                    </div>
                    <div className="field field-full">
                      <label htmlFor={`edit-desc-${task.id}`}>Description</label>
                      <textarea
                        id={`edit-desc-${task.id}`}
                        rows={2}
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        maxLength={1000}
                      />
                    </div>
                    <div className="edit-actions field-full">
                      <button type="submit" className="btn btn-primary btn-sm">
                        Save
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={cancelEdit}>
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <label className="checkbox-wrap">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => void handleToggleComplete(task)}
                        aria-label={`Mark "${task.title}" as ${task.completed ? "active" : "completed"}`}
                      />
                    </label>
                    <div className="task-body">
                      <div className="task-title-row">
                        <h3 className="task-title">{task.title}</h3>
                        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                        {task.dueDate && <span className="due-date">Due {task.dueDate}</span>}
                      </div>
                      {task.description && <p className="task-desc">{task.description}</p>}
                    </div>
                    <div className="task-actions">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(task)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => void handleDelete(task)}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
