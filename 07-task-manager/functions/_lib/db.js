import { neon } from "@neondatabase/serverless";

function mapRow(row) {
  if (!row) return null;
  let dueDate = null;
  if (row.due_date) {
    dueDate =
      typeof row.due_date === "string"
        ? row.due_date.slice(0, 10)
        : new Date(row.due_date).toISOString().slice(0, 10);
  }
  return {
    id: Number(row.id),
    title: row.title,
    description: row.description ?? "",
    priority: row.priority,
    dueDate,
    completed: Boolean(row.completed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Creates a task repository backed by any async parameterized Postgres query function
 * `(text, params) => Promise<rows[]>`.
 */
export function createTaskRepository(query) {
  return {
    async list({ status = "all", search = "" } = {}) {
      const conditions = [];
      const params = [];

      if (status === "active") {
        conditions.push("completed = FALSE");
      } else if (status === "completed") {
        conditions.push("completed = TRUE");
      }

      if (search) {
        params.push(`%${search.toLowerCase()}%`);
        const idx = params.length;
        conditions.push(`(LOWER(title) LIKE $${idx} OR LOWER(description) LIKE $${idx})`);
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const rows = await query(
        `SELECT id, title, description, priority, due_date, completed, created_at, updated_at
         FROM tasks
         ${where}
         ORDER BY completed ASC, id DESC`,
        params
      );
      return rows.map(mapRow);
    },

    async getById(id) {
      const rows = await query(
        `SELECT id, title, description, priority, due_date, completed, created_at, updated_at
         FROM tasks
         WHERE id = $1`,
        [id]
      );
      return mapRow(rows[0]);
    },

    async create({ title, description = "", priority = "medium", dueDate = null }) {
      const rows = await query(
        `INSERT INTO tasks (title, description, priority, due_date)
         VALUES ($1, $2, $3, $4)
         RETURNING id, title, description, priority, due_date, completed, created_at, updated_at`,
        [title, description, priority, dueDate || null]
      );
      return mapRow(rows[0]);
    },

    async update(id, updates) {
      const setClauses = [];
      const params = [];

      if (updates.title !== undefined) {
        params.push(updates.title);
        setClauses.push(`title = $${params.length}`);
      }
      if (updates.description !== undefined) {
        params.push(updates.description);
        setClauses.push(`description = $${params.length}`);
      }
      if (updates.priority !== undefined) {
        params.push(updates.priority);
        setClauses.push(`priority = $${params.length}`);
      }
      if (updates.dueDate !== undefined) {
        params.push(updates.dueDate || null);
        setClauses.push(`due_date = $${params.length}`);
      }
      if (updates.completed !== undefined) {
        params.push(Boolean(updates.completed));
        setClauses.push(`completed = $${params.length}`);
      }

      if (setClauses.length === 0) {
        return this.getById(id);
      }

      params.push(id);
      const idIdx = params.length;
      const rows = await query(
        `UPDATE tasks
         SET ${setClauses.join(", ")},
             updated_at = NOW()
         WHERE id = $${idIdx}
         RETURNING id, title, description, priority, due_date, completed, created_at, updated_at`,
        params
      );
      return mapRow(rows[0]);
    },

    async remove(id) {
      const rows = await query(`DELETE FROM tasks WHERE id = $1 RETURNING id`, [id]);
      return rows.length > 0;
    },
  };
}

export function getRepositoryFromEnv(env) {
  if (!env?.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }
  const sql = neon(env.DATABASE_URL);
  return createTaskRepository((text, params = []) => sql.query(text, params));
}
