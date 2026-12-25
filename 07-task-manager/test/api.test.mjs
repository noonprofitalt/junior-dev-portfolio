import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createTaskRepository } from "../functions/_lib/db.js";
import {
  jsonResponse,
  parseTaskId,
  validateCreateInput,
  validateListQuery,
  validateUpdateInput,
} from "../functions/_lib/validation.js";
import { onRequestGet as healthGet } from "../functions/api/health.js";
import {
  onRequestGet as listTasksGet,
  onRequestPost as createTaskPost,
} from "../functions/api/tasks/index.js";
import {
  onRequestDelete as deleteTaskById,
  onRequestGet as getTaskById,
  onRequestPatch as patchTaskById,
} from "../functions/api/tasks/[id].js";

function createFakeQueryExecutor() {
  const rows = [];
  let nextId = 1;
  let queryCount = 0;
  let lastParams = null;

  async function query(text, params = []) {
    queryCount++;
    lastParams = params;
    const sql = text.trim();

    if (sql.startsWith("INSERT INTO tasks")) {
      const [title, description, priority, due_date] = params;
      const now = new Date().toISOString();
      const row = {
        id: nextId++,
        title,
        description,
        priority,
        due_date,
        completed: false,
        created_at: now,
        updated_at: now,
      };
      rows.push(row);
      return [row];
    }

    if (sql.startsWith("SELECT") && sql.includes("WHERE id = $1")) {
      return rows.filter((r) => r.id === params[0]);
    }

    if (sql.startsWith("SELECT")) {
      let result = [...rows];
      if (sql.includes("completed = FALSE")) result = result.filter((r) => !r.completed);
      if (sql.includes("completed = TRUE")) result = result.filter((r) => r.completed);
      if (sql.includes("LIKE $1")) {
        const needle = params[0].slice(1, -1).toLowerCase();
        result = result.filter(
          (r) => r.title.toLowerCase().includes(needle) || r.description.toLowerCase().includes(needle)
        );
      }
      result.sort((a, b) => Number(a.completed) - Number(b.completed) || b.id - a.id);
      return result;
    }

    if (sql.startsWith("UPDATE tasks")) {
      const id = params[params.length - 1];
      const target = rows.find((r) => r.id === id);
      if (!target) return [];

      const setSection = sql.match(/SET\s+([\s\S]+?)\s+WHERE/i)?.[1] || "";
      const assignments = setSection
        .split(",")
        .map((s) => s.trim())
        .filter((s) => !s.startsWith("updated_at"));

      for (const assignment of assignments) {
        const m = assignment.match(/^([a-z_]+)\s*=\s*\$(\d+)$/i);
        if (m) {
          target[m[1]] = params[Number(m[2]) - 1];
        }
      }
      target.updated_at = new Date().toISOString();
      return [target];
    }

    if (sql.startsWith("DELETE FROM tasks")) {
      const idx = rows.findIndex((r) => r.id === params[0]);
      if (idx === -1) return [];
      const [removed] = rows.splice(idx, 1);
      return [{ id: removed.id }];
    }

    throw new Error(`Unexpected query in test: ${sql}`);
  }

  return { query, getQueryCount: () => queryCount, getLastParams: () => lastParams };
}

describe("Task Manager validation helpers (deep cases)", () => {
  it("parses valid positive safe integer IDs and rejects edge-case bad IDs", () => {
    assert.equal(parseTaskId("1"), 1);
    assert.equal(parseTaskId("42"), 42);
    assert.equal(parseTaskId("0"), null);
    assert.equal(parseTaskId("-1"), null);
    assert.equal(parseTaskId("abc"), null);
    assert.equal(parseTaskId("1.5"), null);
    assert.equal(parseTaskId("1e3"), null);
    assert.equal(parseTaskId("1abc"), null);
    assert.equal(parseTaskId(" 1 "), null);
    assert.equal(parseTaskId(""), null);
    assert.equal(parseTaskId("9007199254740992"), null); // Number.MAX_SAFE_INTEGER + 1
  });

  it("enforces create payload types, bounds, enums, and calendar dates", () => {
    assert.equal(validateCreateInput(null).error, "Request body must be a JSON object");
    assert.equal(validateCreateInput([]).error, "Request body must be a JSON object");
    assert.equal(validateCreateInput({ title: "   " }).error, "Title is required");
    assert.equal(
      validateCreateInput({ title: "a".repeat(121) }).error,
      "Title must be 120 characters or less"
    );
    assert.ok(validateCreateInput({ title: "a".repeat(120) }).data);
    assert.equal(
      validateCreateInput({ title: "Valid", description: "d".repeat(1001) }).error,
      "Description must be 1000 characters or less"
    );
    assert.ok(validateCreateInput({ title: "Valid", description: "d".repeat(1000) }).data);
    assert.equal(
      validateCreateInput({ title: "Valid", priority: "urgent" }).error,
      "Priority must be low, medium, or high"
    );

    // Calendar date validation including leap years
    assert.equal(validateCreateInput({ title: "Leap", dueDate: "2024-02-29" }).data.dueDate, "2024-02-29");
    assert.equal(validateCreateInput({ title: "Non-leap", dueDate: "2025-02-29" }).error, "Due date must be a valid YYYY-MM-DD date");
    assert.equal(validateCreateInput({ title: "Impossible", dueDate: "2026-02-31" }).error, "Due date must be a valid YYYY-MM-DD date");
    assert.equal(validateCreateInput({ title: "Month 13", dueDate: "2026-13-01" }).error, "Due date must be a valid YYYY-MM-DD date");
    assert.equal(validateCreateInput({ title: "Bad fmt", dueDate: "25-12-2026" }).error, "Due date must be a valid YYYY-MM-DD date");
    assert.equal(validateCreateInput({ title: "Empty date", dueDate: "" }).data.dueDate, null);

    assert.deepEqual(validateCreateInput({ title: "  Learn SQL  ", dueDate: "2026-12-25" }).data, {
      title: "Learn SQL",
      description: "",
      priority: "medium",
      dueDate: "2026-12-25",
    });
  });

  it("enforces update payload rules including partial clearing and strict types", () => {
    assert.equal(validateUpdateInput(null).error, "Request body must be a JSON object");
    assert.equal(validateUpdateInput([]).error, "Request body must be a JSON object");
    assert.equal(validateUpdateInput({}).error, "At least one field must be provided to update");
    assert.equal(validateUpdateInput({ title: "   " }).error, "Title cannot be empty");
    assert.equal(validateUpdateInput({ description: 123 }).error, "Description must be a string");
    assert.equal(validateUpdateInput({ priority: "critical" }).error, "Priority must be low, medium, or high");
    assert.equal(validateUpdateInput({ completed: "true" }).error, "Completed must be a boolean");
    assert.equal(validateUpdateInput({ completed: 1 }).error, "Completed must be a boolean");
    assert.equal(validateUpdateInput({ dueDate: "2026-02-30" }).error, "Due date must be a valid YYYY-MM-DD date");
    assert.deepEqual(validateUpdateInput({ dueDate: "" }).data, { dueDate: null });
    assert.deepEqual(validateUpdateInput({ dueDate: null }).data, { dueDate: null });
    assert.deepEqual(validateUpdateInput({ completed: true }).data, { completed: true });
  });

  it("validates and bounds list query parameters", () => {
    assert.equal(
      validateListQuery(new URLSearchParams("status=unknown")).error,
      "Status filter must be all, active, or completed"
    );
    assert.deepEqual(validateListQuery(new URLSearchParams("status=active&search=api")).data, {
      status: "active",
      search: "api",
    });
    const longSearch = validateListQuery(new URLSearchParams(`search=${"x".repeat(200)}`));
    assert.equal(longSearch.data.search.length, 120);
  });

  it("sets Cache-Control: no-store on API responses", () => {
    const res = jsonResponse({ ok: true }, 200);
    assert.equal(res.headers.get("cache-control"), "no-store, max-age=0");
    assert.equal(res.headers.get("content-type"), "application/json");
  });
});

describe("Task repository (atomic parameterized Postgres contract)", () => {
  it("performs create, list, filter, search, single-query update, and delete", async () => {
    const fake = createFakeQueryExecutor();
    const repo = createTaskRepository(fake.query);

    const first = await repo.create({
      title: "Write schema",
      description: "Neon PostgreSQL table",
      priority: "high",
      dueDate: "2026-12-30",
    });
    assert.equal(first.id, 1);
    assert.equal(first.completed, false);
    assert.equal(first.dueDate, "2026-12-30");

    await repo.create({ title: "Test UI", description: "Check inline edit", priority: "low" });

    const searched = await repo.list({ search: "neon" });
    assert.equal(searched.length, 1);
    assert.equal(searched[0].title, "Write schema");

    // SQL-injection-like string is strictly passed as a bound parameter
    const sqliAttempt = "' OR 1=1 --";
    const sqliRes = await repo.list({ search: sqliAttempt });
    assert.equal(sqliRes.length, 0);
    assert.deepEqual(fake.getLastParams(), [`%${sqliAttempt.toLowerCase()}%`]);

    // Verify update executes exactly ONE atomic SQL query (no redundant SELECT)
    const beforeCount = fake.getQueryCount();
    const updated = await repo.update(first.id, { title: "Verify Neon schema", completed: true });
    assert.equal(fake.getQueryCount() - beforeCount, 1);
    assert.equal(updated.title, "Verify Neon schema");
    assert.equal(updated.completed, true);
    assert.equal(updated.description, "Neon PostgreSQL table");

    // Updating/deleting nonexistent task returns null/false cleanly
    assert.equal(await repo.update(999, { completed: true }), null);
    assert.equal(await repo.remove(999), false);

    assert.equal((await repo.list({ status: "completed" })).length, 1);
    assert.equal((await repo.list({ status: "active" })).length, 1);

    assert.equal(await repo.remove(first.id), true);
    assert.equal(await repo.getById(first.id), null);
    assert.equal(await repo.remove(first.id), false);
  });

  it("handles concurrent creates and empty-patch fallback safely", async () => {
    const fake = createFakeQueryExecutor();
    const repo = createTaskRepository(fake.query);

    const created = await Promise.all(
      Array.from({ length: 10 }, (_, i) => repo.create({ title: `Concurrent ${i + 1}` }))
    );
    const ids = new Set(created.map((t) => t.id));
    assert.equal(ids.size, 10);

    const untouched = await repo.update(created[0].id, {});
    assert.equal(untouched.title, "Concurrent 1");
  });
});

describe("Cloudflare Pages Function handlers (error & config boundaries)", () => {
  it("reports health status accurately with and without DATABASE_URL", async () => {
    const unconfigured = await healthGet({ env: {} });
    assert.equal(unconfigured.status, 200);
    assert.deepEqual(await unconfigured.json(), {
      status: "ok",
      databaseConfigured: false,
      provider: "neon-postgresql",
    });

    const configured = await healthGet({ env: { DATABASE_URL: "postgresql://example" } });
    assert.equal(configured.status, 200);
    assert.equal((await configured.json()).databaseConfigured, true);
  });

  it("fails closed with 503 when DATABASE_URL is missing", async () => {
    const res = await listTasksGet({
      request: new Request("https://demo.local/api/tasks"),
      env: {},
    });
    assert.equal(res.status, 503);
    assert.equal(res.headers.get("cache-control"), "no-store, max-age=0");
  });

  it("returns 400 on malformed JSON and invalid route IDs", async () => {
    const badPost = await createTaskPost({
      request: new Request("https://demo.local/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{not-json",
      }),
      env: {},
    });
    assert.equal(badPost.status, 400);
    assert.equal((await badPost.json()).error, "Invalid JSON request body");

    const badPatchJson = await patchTaskById({
      params: { id: "1" },
      request: new Request("https://demo.local/api/tasks/1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: "{bad",
      }),
      env: {},
    });
    assert.equal(badPatchJson.status, 400);

    for (const handler of [getTaskById, patchTaskById, deleteTaskById]) {
      const badIdRes = await handler({
        params: { id: "abc" },
        request: new Request("https://demo.local/api/tasks/abc"),
        env: {},
      });
      assert.equal(badIdRes.status, 400);
      assert.equal((await badIdRes.json()).error, "Invalid task ID");
    }
  });
});
