import { config } from "dotenv";
import { fileURLToPath } from "node:url";

// src/config and dist/config sit at the same depth below nexus/.env.
// Exported environment variables take precedence; API-local .env is a fallback.
config({ path: fileURLToPath(new URL("../../../../.env", import.meta.url)) });
config({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });
