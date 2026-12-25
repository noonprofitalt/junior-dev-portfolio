const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z } = require("zod");
const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

// Firebase Admin setup
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});
const db = admin.firestore();

// MCP Server Setup
const server = new McpServer({
  name: "globalworkforce-erp",
  version: "1.0.0"
});

// 1. Tool to list leads
server.tool(
  "list_leads",
  "Fetch all leads from the ERP database",
  {},
  async () => {
    try {
      const snapshot = await db.collection("lead_submissions").orderBy("created_at", "desc").get();
      const leads = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      return {
        content: [{ type: "text", text: JSON.stringify(leads, null, 2) }]
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: "Error fetching leads: " + err.message }],
        isError: true
      };
    }
  }
);

// 2. Tool to update lead status
server.tool(
  "update_lead_status",
  "Update the status of a specific lead",
  {
    leadId: z.string().describe("The document ID of the lead"),
    status: z.string().describe("The new status (e.g., 'New', 'Shortlisted', 'Interviewed')")
  },
  async ({ leadId, status }) => {
    try {
      await db.collection("lead_submissions").doc(leadId).update({ 
        status,
        updated_at: new Date().toISOString()
      });
      return {
        content: [{ type: "text", text: `Successfully updated lead ${leadId} status to ${status}` }]
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: "Error updating lead: " + err.message }],
        isError: true
      };
    }
  }
);

// 3. Tool to fetch jobs
server.tool(
  "list_jobs",
  "Fetch all jobs from the ERP database",
  {},
  async () => {
    try {
      const snapshot = await db.collection("jobs").orderBy("created_at", "desc").get();
      const jobs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      return {
        content: [{ type: "text", text: JSON.stringify(jobs, null, 2) }]
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: "Error fetching jobs: " + err.message }],
        isError: true
      };
    }
  }
);

// 4. Tool to create a job
server.tool(
  "create_job",
  "Create a new job posting",
  {
    title: z.string(),
    company: z.string(),
    location: z.string(),
    country: z.string(),
    industry: z.string(),
    vacancies: z.number(),
    status: z.string().describe("e.g. 'Published', 'Draft'")
  },
  async (jobData) => {
    try {
      const docRef = await db.collection("jobs").add({
        ...jobData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      return {
        content: [{ type: "text", text: `Job created with ID: ${docRef.id}` }]
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: "Error creating job: " + err.message }],
        isError: true
      };
    }
  }
);

// Start Server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Firebase ERP MCP Server running on stdio");
}
main().catch(console.error);
