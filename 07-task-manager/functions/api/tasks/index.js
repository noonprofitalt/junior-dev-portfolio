import { getRepositoryFromEnv } from "../../_lib/db.js";
import {
  jsonResponse,
  validateCreateInput,
  validateListQuery,
} from "../../_lib/validation.js";

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const parsed = validateListQuery(url.searchParams);
  if (parsed.error) return jsonResponse({ error: parsed.error }, 400);

  try {
    const repo = getRepositoryFromEnv(context.env);
    const items = await repo.list(parsed.data);
    return jsonResponse(items);
  } catch (err) {
    console.error("GET /api/tasks failed:", err);
    const status = err?.message?.includes("DATABASE_URL") ? 503 : 500;
    return jsonResponse({ error: err?.message || "Failed to fetch tasks" }, status);
  }
}

export async function onRequestPost(context) {
  let body;
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON request body" }, 400);
  }

  const parsed = validateCreateInput(body);
  if (parsed.error) return jsonResponse({ error: parsed.error }, 400);

  try {
    const repo = getRepositoryFromEnv(context.env);
    const created = await repo.create(parsed.data);
    return jsonResponse(created, 201);
  } catch (err) {
    console.error("POST /api/tasks failed:", err);
    const status = err?.message?.includes("DATABASE_URL") ? 503 : 500;
    return jsonResponse({ error: err?.message || "Failed to create task" }, status);
  }
}
