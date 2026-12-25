const VALID_PRIORITIES = new Set(["low", "medium", "high"]);
const VALID_FILTERS = new Set(["all", "active", "completed"]);
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseTaskId(raw) {
  if (!/^\d+$/.test(String(raw))) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function validateCreateInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object" };
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) return { error: "Title is required" };
  if (title.length > 120) return { error: "Title must be 120 characters or less" };

  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (description.length > 1000) return { error: "Description must be 1000 characters or less" };

  const priority = body.priority ?? "medium";
  if (!VALID_PRIORITIES.has(priority)) {
    return { error: "Priority must be low, medium, or high" };
  }

  let dueDate = null;
  if (body.dueDate !== undefined && body.dueDate !== null && body.dueDate !== "") {
    if (!isValidIsoDate(body.dueDate)) {
      return { error: "Due date must be a valid YYYY-MM-DD date" };
    }
    dueDate = body.dueDate;
  }

  return { data: { title, description, priority, dueDate } };
}

export function validateUpdateInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object" };
  }

  const data = {};

  if ("title" in body) {
    if (typeof body.title !== "string" || !body.title.trim()) {
      return { error: "Title cannot be empty" };
    }
    const title = body.title.trim();
    if (title.length > 120) return { error: "Title must be 120 characters or less" };
    data.title = title;
  }

  if ("description" in body) {
    if (typeof body.description !== "string") {
      return { error: "Description must be a string" };
    }
    const description = body.description.trim();
    if (description.length > 1000) return { error: "Description must be 1000 characters or less" };
    data.description = description;
  }

  if ("priority" in body) {
    if (!VALID_PRIORITIES.has(body.priority)) {
      return { error: "Priority must be low, medium, or high" };
    }
    data.priority = body.priority;
  }

  if ("dueDate" in body) {
    if (body.dueDate === null || body.dueDate === "") {
      data.dueDate = null;
    } else if (isValidIsoDate(body.dueDate)) {
      data.dueDate = body.dueDate;
    } else {
      return { error: "Due date must be a valid YYYY-MM-DD date" };
    }
  }

  if ("completed" in body) {
    if (typeof body.completed !== "boolean") {
      return { error: "Completed must be a boolean" };
    }
    data.completed = body.completed;
  }

  if (Object.keys(data).length === 0) {
    return { error: "At least one field must be provided to update" };
  }

  return { data };
}

export function validateListQuery(searchParams) {
  const status = searchParams.get("status") || "all";
  if (!VALID_FILTERS.has(status)) {
    return { error: "Status filter must be all, active, or completed" };
  }
  const search = (searchParams.get("search") || "").trim().slice(0, 120);
  return { data: { status, search } };
}

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
