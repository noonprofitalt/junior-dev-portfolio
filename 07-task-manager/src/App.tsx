import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createTask, deleteTask, listTasks, updateTask } from "./api";
import type { Task, TaskFilter, TaskPriority } from "./types";

const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];
const FILTERS: { value: TaskFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

function sortTasks(items: Task[]): Task[] {
  return [...items].sort((a, b) => Number(a.completed) - Number(b.completed) || b.id - a.id);
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [search, setSearch] = useState("");
  const [initialLoading, setInitialLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Per-task busy guard to prevent duplicate clicks / racing mutations
  const [busyIds, setBusyIds] = useState<Set<number>>(() => new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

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

  // Request cancellation + sequence guard so stale GET responses never overwrite newer state
  const fetchAbortRef = useRef<AbortController | null>(null);
  const fetchSeqRef = useRef(0);

  const setTaskBusy = useCallback((id: number, busy: boolean) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const loadTasks = useCallback(async (isInitial = false) => {
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;
    const seq = ++fetchSeqRef.current;

    if (isInitial) setInitialLoading(true);
    else setSyncing(true);
    setError(null);

    try {
      const data = await listTasks(controller.signal);
      if (seq === fetchSeqRef.current) {
        setTasks(sortTasks(data));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (seq === fetchSeqRef.current) {
        setError(err instanceof Error ? err.message : "Failed to load tasks");
      }
    } finally {
      if (seq === fetchSeqRef.current) {
        setInitialLoading(false);
        setSyncing(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadTasks(true);
    return () => {
      fetchAbortRef.current?.abort();
    };
  }, [loadTasks]);

  // Client-side instant filtering & search (zero lag, zero flicker)
  const visibleTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (filter === "active" && task.completed) return false;
      if (filter === "completed" && !task.completed) return false;
      if (query) {
        const hayTitle = task.title.toLowerCase();
        const hayDesc = task.description.toLowerCase();
        return hayTitle.includes(query) || hayDesc.includes(query);
      }
      return true;
    });
  }, [tasks, filter, search]);

  const counts = useMemo(() => {
    const completed = tasks.filter((t) => t.completed).length;
    return { total: tasks.length, active: tasks.length - completed, completed };
  }, [tasks]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Please enter a task title.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await createTask({
        title: trimmedTitle,
        description: description.trim(),
        priority,
        dueDate: dueDate || null,
      });
      setTasks((prev) => sortTasks([created, ...prev.filter((t) => t.id !== created.id)]));
      setTitle("");
      setDescription("");
      setPriority("medium");
      setDueDate("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleComplete(task: Task) {
    if (busyIds.has(task.id)) return;
    const nextCompleted = !task.completed;

    setError(null);
    setTaskBusy(task.id, true);
    // Optimistic update for instant response
    setTasks((prev) =>
      sortTasks(prev.map((t) => (t.id === task.id ? { ...t, completed: nextCompleted } : t)))
    );

    try {
      const updated = await updateTask(task.id, { completed: nextCompleted });
      setTasks((prev) => sortTasks(prev.map((t) => (t.id === task.id ? updated : t))));
    } catch (err) {
      // Roll back on failure
      setTasks((prev) =>
        sortTasks(prev.map((t) => (t.id === task.id ? { ...t, completed: task.completed } : t)))
      );
      setError(err instanceof Error ? err.message : "Failed to update task");
    } finally {
      setTaskBusy(task.id, false);
    }
  }

  function startEdit(task: Task) {
    setConfirmDeleteId(null);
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

  async function handleSaveEdit(e: FormEvent, task: Task) {
    e.preventDefault();
    if (busyIds.has(task.id)) return;

    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setError("Task title cannot be empty.");
      return;
    }

    const patch = {
      title: trimmedTitle,
      description: editDescription.trim(),
      priority: editPriority,
      dueDate: editDueDate || null,
    };

    const previous = task;
    setError(null);
    setTaskBusy(task.id, true);
    setEditingId(null);
    // Optimistic update
    setTasks((prev) => sortTasks(prev.map((t) => (t.id === task.id ? { ...t, ...patch } : t))));

    try {
      const updated = await updateTask(task.id, patch);
      setTasks((prev) => sortTasks(prev.map((t) => (t.id === task.id ? updated : t))));
    } catch (err) {
      // Roll back & reopen editor so user doesn't lose edits
      setTasks((prev) => sortTasks(prev.map((t) => (t.id === task.id ? previous : t))));
      setEditingId(task.id);
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setTaskBusy(task.id, false);
    }
  }

  async function handleConfirmDelete(task: Task) {
    if (busyIds.has(task.id)) return;

    setConfirmDeleteId(null);
    if (editingId === task.id) setEditingId(null);
    setError(null);
    setTaskBusy(task.id, true);

    const snapshot = tasks;
    // Optimistic remove
    setTasks((prev) => prev.filter((t) => t.id !== task.id));

    try {
      await deleteTask(task.id);
    } catch (err) {
      // Restore on failure
      setTasks(snapshot);
      setError(err instanceof Error ? err.message : "Failed to delete task");
    } finally {
      setTaskBusy(task.id, false);
    }
  }

  return (
    <div className="page">
      <header className="header">
        <div>
          <h1>Task Manager</h1>
          <p className="subtitle">Create, organize, and track your tasks — backed by Neon PostgreSQL.</p>
        </div>
        <div className="header-right">
          <div className="stats" aria-label="Task summary">
            <span>{counts.total} total</span>
            <span className="dot" aria-hidden="true">·</span>
            <span>{counts.active} active</span>
            <span className="dot" aria-hidden="true">·</span>
            <span>{counts.completed} done</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void loadTasks(false)}
            disabled={syncing || initialLoading}
          >
            {syncing ? "Syncing..." : "Refresh"}
          </button>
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
        <form onSubmit={(e) => void handleCreate(e)} className="create-form">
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
        {initialLoading ? (
          <p className="empty-state">Loading tasks...</p>
        ) : visibleTasks.length === 0 ? (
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
          visibleTasks.map((task) => {
            const isEditing = editingId === task.id;
            const isBusy = busyIds.has(task.id);
            const isConfirmingDelete = confirmDeleteId === task.id;

            return (
              <article
                key={task.id}
                className={`task-card ${task.completed ? "completed" : ""} ${isBusy ? "is-busy" : ""}`}
              >
                {isEditing ? (
                  <form onSubmit={(e) => void handleSaveEdit(e, task)} className="edit-form">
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
                      <button type="submit" className="btn btn-primary btn-sm" disabled={isBusy}>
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
                        disabled={isBusy}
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
                      {isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-danger-solid btn-sm"
                            disabled={isBusy}
                            onClick={() => void handleConfirmDelete(task)}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isBusy}
                            onClick={() => startEdit(task)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(task.id)}
                          >
                            Delete
                          </button>
                        </>
                      )}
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
