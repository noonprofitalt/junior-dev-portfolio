import type { CreateTaskInput, Task, TaskFilter, UpdateTaskInput } from "./types";

const BASE_URL = "/api/tasks";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // keep default status message
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function listTasks(filter: TaskFilter, search: string): Promise<Task[]> {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("status", filter);
  if (search.trim()) params.set("search", search.trim());
  const qs = params.toString();
  return request<Task[]>(qs ? `${BASE_URL}?${qs}` : BASE_URL);
}

export function createTask(input: CreateTaskInput): Promise<Task> {
  return request<Task>(BASE_URL, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateTask(id: number, input: UpdateTaskInput): Promise<Task> {
  return request<Task>(`${BASE_URL}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteTask(id: number): Promise<void> {
  return request<void>(`${BASE_URL}/${id}`, {
    method: "DELETE",
  });
}
