import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

const { Pool } = pg;

// Determinar qué URL de base de datos usar (Supabase o local)
const databaseUrl = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "Una URL de base de datos debe estar configurada. Verifica DATABASE_URL o SUPABASE_DATABASE_URL.",
  );
}

console.log("Conectando a la base de datos PostgreSQL...");
export const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false } // Necesario para conexiones seguras a Supabase
});

// Verificar la conexión inmediatamente
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('Error al conectar a PostgreSQL:', err);
  } else {
    console.log('Conexión PostgreSQL establecida correctamente:', res.rows[0]);
  }
});

// Solo pasamos las tablas, no todo el módulo
export const db = drizzle(pool);
