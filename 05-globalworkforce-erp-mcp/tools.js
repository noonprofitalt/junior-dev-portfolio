const { z } = require("zod");

const jobSchema = {
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().min(1),
  country: z.string().min(1),
  industry: z.string().min(1),
  vacancies: z.number().int().positive(),
  status: z.string().min(1).describe("e.g. 'Published', 'Draft'")
};

const updateLeadSchema = {
  leadId: z.string().min(1).describe("The document ID of the lead"),
  status: z.string().min(1).describe("The new status (e.g., 'New', 'Shortlisted', 'Interviewed')")
};

/**
 * Registers all ERP tools on an McpServer using an injected Firestore instance.
 * Dependency injection makes the handlers unit-testable without live credentials.
 */
function registerTools(server, db) {
  // 1. Fetch all leads ordered by created_at descending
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

  // 2. Update the status of a specific lead
  server.tool(
    "update_lead_status",
    "Update the status of a specific lead",
    updateLeadSchema,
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

  // 3. Fetch all jobs ordered by created_at descending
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

  // 4. Create a new job posting
  server.tool(
    "create_job",
    "Create a new job posting",
    jobSchema,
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
}

module.exports = { registerTools, jobSchema, updateLeadSchema };
