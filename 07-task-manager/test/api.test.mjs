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

function createFakeQueryExecutor() {
  const rows = [];
  let nextId = 1;
  let queryCount = 0;

  async function query(text, params = []) {
    queryCount++;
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
        const needle = params[0].replaceAll("%", "").toLowerCase();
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

      // Parse dynamic SET clauses like "title = $1, completed = $2"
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

  return { query, getQueryCount: () => queryCount };
}

describe("Task Manager validation helpers", () => {
  it("parses valid positive integer IDs and rejects invalid ones", () => {
    assert.equal(parseTaskId("42"), 42);
    assert.equal(parseTaskId("0"), null);
    assert.equal(parseTaskId("-1"), null);
    assert.equal(parseTaskId("abc"), null);
    assert.equal(parseTaskId("1.5"), null);
  });

  it("validates create, update, calendar dates, and list query payloads", () => {
    assert.equal(validateCreateInput({ title: "   " }).error, "Title is required");
    assert.equal(
      validateCreateInput({ title: "Bad date", dueDate: "25-12-2026" }).error,
      "Due date must be a valid YYYY-MM-DD date"
    );
    assert.equal(
      validateCreateInput({ title: "Impossible date", dueDate: "2026-02-31" }).error,
      "Due date must be a valid YYYY-MM-DD date"
    );
    assert.deepEqual(validateCreateInput({ title: "  Learn SQL  ", dueDate: "2026-12-25" }).data, {
      title: "Learn SQL",
      description: "",
      priority: "medium",
      dueDate: "2026-12-25",
    });

    assert.equal(validateUpdateInput({}).error, "At least one field must be provided to update");
    assert.equal(validateUpdateInput({ completed: "yes" }).error, "Completed must be a boolean");
    assert.deepEqual(validateUpdateInput({ completed: true }).data, { completed: true });

    assert.equal(
      validateListQuery(new URLSearchParams("status=unknown")).error,
      "Status filter must be all, active, or completed"
    );
    assert.deepEqual(validateListQuery(new URLSearchParams("status=active&search=api")).data, {
      status: "active",
      search: "api",
    });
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

    // Verify update executes exactly ONE atomic SQL query (no redundant SELECT)
    const beforeCount = fake.getQueryCount();
    const updated = await repo.update(first.id, { title: "Verify Neon schema", completed: true });
    assert.equal(fake.getQueryCount() - beforeCount, 1);
    assert.equal(updated.title, "Verify Neon schema");
    assert.equal(updated.completed, true);
    assert.equal(updated.description, "Neon PostgreSQL table");

    assert.equal((await repo.list({ status: "completed" })).length, 1);
    assert.equal((await repo.list({ status: "active" })).length, 1);

    assert.equal(await repo.remove(first.id), true);
    assert.equal(await repo.getById(first.id), null);
    assert.equal(await repo.remove(first.id), false);
  });
});
