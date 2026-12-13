import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// The database URL stays out of git: it is read from .env.local or .env (both ignored).
config({ path: [".env.local", ".env"] });

export default defineConfig({
  dialect: "postgresql",
  schema: "./configs/schema.ts",
  dbCredentials:{
    url: process.env.DATABASE_URL || process.env.VITE_DRIZZLE_DATABASE_URL,
  }
});
