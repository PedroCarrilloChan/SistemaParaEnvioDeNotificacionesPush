import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

// Determinar qué URL de base de datos usar (Supabase o local)
const databaseUrl = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "Una URL de base de datos debe estar configurada. Verifica DATABASE_URL o SUPABASE_DATABASE_URL.",
  );
}

console.log("Conectando a la base de datos...");
export const pool = new Pool({ connectionString: databaseUrl });
export const db = drizzle({ client: pool, schema });
