import { jsonResponse } from "../_lib/validation.js";

export async function onRequestGet(context) {
  return jsonResponse({
    status: "ok",
    databaseConfigured: Boolean(context.env?.DATABASE_URL),
    provider: "neon-postgresql",
  });
}
