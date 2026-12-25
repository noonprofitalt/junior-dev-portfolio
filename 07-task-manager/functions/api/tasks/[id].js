import { getRepositoryFromEnv } from "../../_lib/db.js";
import {
  jsonResponse,
  parseTaskId,
  validateUpdateInput,
} from "../../_lib/validation.js";

export async function onRequestGet(context) {
  const id = parseTaskId(context.params.id);
  if (!id) return jsonResponse({ error: "Invalid task ID" }, 400);

  try {
    const repo = getRepositoryFromEnv(context.env);
    const task = await repo.getById(id);
    if (!task) return jsonResponse({ error: "Task not found" }, 404);
    return jsonResponse(task);
  } catch (err) {
    console.error("GET /api/tasks/:id failed:", err);
    const status = err?.message?.includes("DATABASE_URL") ? 503 : 500;
    return jsonResponse({ error: err?.message || "Failed to fetch task" }, status);
  }
}

export async function onRequestPatch(context) {
  const id = parseTaskId(context.params.id);
  if (!id) return jsonResponse({ error: "Invalid task ID" }, 400);

  let body;
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON request body" }, 400);
  }

  const parsed = validateUpdateInput(body);
  if (parsed.error) return jsonResponse({ error: parsed.error }, 400);

  try {
    const repo = getRepositoryFromEnv(context.env);
    const updated = await repo.update(id, parsed.data);
    if (!updated) return jsonResponse({ error: "Task not found" }, 404);
    return jsonResponse(updated);
  } catch (err) {
    console.error("PATCH /api/tasks/:id failed:", err);
    const status = err?.message?.includes("DATABASE_URL") ? 503 : 500;
    return jsonResponse({ error: err?.message || "Failed to update task" }, status);
  }
}

export async function onRequestDelete(context) {
  const id = parseTaskId(context.params.id);
  if (!id) return jsonResponse({ error: "Invalid task ID" }, 400);

  try {
    const repo = getRepositoryFromEnv(context.env);
    const deleted = await repo.remove(id);
    if (!deleted) return jsonResponse({ error: "Task not found" }, 404);
    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err) {
    console.error("DELETE /api/tasks/:id failed:", err);
    const status = err?.message?.includes("DATABASE_URL") ? 503 : 500;
    return jsonResponse({ error: err?.message || "Failed to delete task" }, status);
  }
}
