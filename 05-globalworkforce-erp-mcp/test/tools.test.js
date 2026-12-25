const test = require("node:test");
const assert = require("node:assert/strict");
const { registerTools } = require("../tools");

function createMockServer() {
  const tools = new Map();
  return {
    tools,
    tool(name, description, schema, handler) {
      tools.set(name, { description, schema, handler });
    }
  };
}

function createMockDb({ leads = [], jobs = [], shouldFail = false } = {}) {
  const updates = [];
  const added = [];
  return {
    updates,
    added,
    collection(colName) {
      return {
        orderBy() {
          return {
            async get() {
              if (shouldFail) throw new Error("Simulated Firestore error");
              const items = colName === "lead_submissions" ? leads : jobs;
              return {
                docs: items.map(({ id, ...data }) => ({ id, data: () => data }))
              };
            }
          };
        },
        doc(id) {
          return {
            async update(payload) {
              if (shouldFail) throw new Error("Simulated update failure");
              updates.push({ colName, id, payload });
            }
          };
        },
        async add(payload) {
          if (shouldFail) throw new Error("Simulated write failure");
          added.push({ colName, payload });
          return { id: "job-mock-001" };
        }
      };
    }
  };
}

test("registers all 4 expected MCP tools", () => {
  const server = createMockServer();
  registerTools(server, createMockDb());
  assert.deepEqual(
    [...server.tools.keys()].sort(),
    ["create_job", "list_jobs", "list_leads", "update_lead_status"]
  );
});

test("list_leads returns formatted JSON records", async () => {
  const server = createMockServer();
  const db = createMockDb({
    leads: [{ id: "lead-1", full_name: "Sample Candidate", status: "New" }]
  });
  registerTools(server, db);

  const res = await server.tools.get("list_leads").handler();
  assert.equal(res.isError, undefined);
  const parsed = JSON.parse(res.content[0].text);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, "lead-1");
});

test("update_lead_status writes status and updated_at timestamp", async () => {
  const server = createMockServer();
  const db = createMockDb();
  registerTools(server, db);

  const res = await server.tools.get("update_lead_status").handler({
    leadId: "lead-42",
    status: "Shortlisted"
  });
  assert.match(res.content[0].text, /lead-42/);
  assert.equal(db.updates.length, 1);
  assert.equal(db.updates[0].payload.status, "Shortlisted");
  assert.ok(db.updates[0].payload.updated_at);
});

test("create_job creates a document with timestamps and returns its ID", async () => {
  const server = createMockServer();
  const db = createMockDb();
  registerTools(server, db);

  const res = await server.tools.get("create_job").handler({
    title: "Junior Software Developer",
    company: "Example Corp",
    location: "Colombo",
    country: "Sri Lanka",
    industry: "Software",
    vacancies: 2,
    status: "Published"
  });
  assert.match(res.content[0].text, /job-mock-001/);
  assert.equal(db.added.length, 1);
  assert.ok(db.added[0].payload.created_at);
});

test("handlers return isError: true on Firestore failures", async () => {
  const server = createMockServer();
  registerTools(server, createMockDb({ shouldFail: true }));

  const listRes = await server.tools.get("list_leads").handler();
  const jobsRes = await server.tools.get("list_jobs").handler();
  assert.equal(listRes.isError, true);
  assert.equal(jobsRes.isError, true);
  assert.match(listRes.content[0].text, /Simulated Firestore error/);
});
