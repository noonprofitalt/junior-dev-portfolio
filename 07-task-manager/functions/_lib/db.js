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
      const existing = await this.getById(id);
      if (!existing) return null;

      const next = {
        title: updates.title ?? existing.title,
        description: updates.description ?? existing.description,
        priority: updates.priority ?? existing.priority,
        dueDate: updates.dueDate !== undefined ? updates.dueDate : existing.dueDate,
        completed: updates.completed !== undefined ? updates.completed : existing.completed,
      };

      const rows = await query(
        `UPDATE tasks
         SET title = $1,
             description = $2,
             priority = $3,
             due_date = $4,
             completed = $5,
             updated_at = NOW()
         WHERE id = $6
         RETURNING id, title, description, priority, due_date, completed, created_at, updated_at`,
        [next.title, next.description, next.priority, next.dueDate || null, next.completed, id]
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
