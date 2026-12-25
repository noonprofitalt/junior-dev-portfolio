# GlobalWorkforce ERP MCP Server

[![CI](https://github.com/noonprofitalt/globalworkforce-erp-mcp/actions/workflows/test.yml/badge.svg)](https://github.com/noonprofitalt/globalworkforce-erp-mcp/actions/workflows/test.yml)

A **Model Context Protocol (MCP)** server built with Node.js that connects AI agents (Claude, Antigravity, MCP clients) to a **Firebase Firestore** recruitment ERP database over `stdio`.

## Tools Exposed

| Tool | Description | Parameters |
| :--- | :--- | :--- |
| `list_leads` | Fetches all lead submissions ordered by `created_at` descending | None |
| `update_lead_status` | Updates the pipeline status of a specific lead and stamps `updated_at` | `leadId: string`, `status: string` |
| `list_jobs` | Fetches all job postings ordered by `created_at` descending | None |
| `create_job` | Creates a new job posting document with timestamps | `title`, `company`, `location`, `country`, `industry`, `vacancies: number`, `status` |

## Tech Stack

- **Runtime:** Node.js (CommonJS)
- **MCP SDK:** `@modelcontextprotocol/sdk` (`StdioServerTransport`)
- **Database:** Firebase Admin SDK (Cloud Firestore)
- **Validation:** Zod v4
- **Testing:** Node.js built-in test runner (`node --test`) + GitHub Actions CI
- **Security Rules:** Included (`firestore.rules`, `storage.rules`)

## Architecture & Testing

Tool registration is isolated in [`tools.js`](./tools.js) via dependency injection (`registerTools(server, db)`), keeping Firebase Admin initialization inside [`index.js`](./index.js). This lets unit tests exercise all tool handlers and error paths against a mock Firestore client with zero live credentials:

```bash
npm test
```

## Security Rules Summary

- **Firestore (`firestore.rules`):** Allows public lead creation (`lead_submissions`), while restricting read/update/delete and all other collections to authenticated users (`request.auth != null`).
- **Storage (`storage.rules`):** Allows public uploads (`create`), while restricting read/update/delete to authenticated users.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Place your Firebase Admin service account JSON at `./serviceAccountKey.json` (**never commit this file** — it is excluded in `.gitignore`).
3. Run the server:
   ```bash
   node index.js
   ```

## Example MCP Client Configuration

```json
{
  "mcpServers": {
    "globalworkforce-erp": {
      "command": "node",
      "args": ["/path/to/globalworkforce-erp-mcp/index.js"]
    }
  }
}
```
