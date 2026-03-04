import { defineConfig } from "drizzle-kit";

export default defineConfig({
  // Point to your schema file
  schema: "./shared/schema.ts",
  // Directory where migrations will be stored
  out: "./drizzle",
  // Specify the sqlite driver
  dialect: "sqlite",
  dbCredentials: {
    // This is the local file where your data will live
    url: "sqlite.db",
  },
});