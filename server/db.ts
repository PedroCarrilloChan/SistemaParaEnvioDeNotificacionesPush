import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { superAdmins, tenants, tenantBranding, users, notifications } from "@shared/schema";

const { Pool } = pg;

// Usando la URL de base de datos
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "Una URL de base de datos debe estar configurada. Verifica DATABASE_URL o SUPABASE_DATABASE_URL.",
  );
}

console.log("Conectando a la base de datos PostgreSQL...");
export const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false }, // Necesario para conexiones seguras a Supabase
  max: 10,                           // Limitar el número máximo de conexiones
  idleTimeoutMillis: 30000,          // Cerrar conexiones inactivas después de 30s
  connectionTimeoutMillis: 10000,    // Timeout de conexión de 10s
  statement_timeout: 10000           // Timeout para consultas SQL de 10s
});

// Verificar la conexión inmediatamente
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('Error al conectar a PostgreSQL:', err);
    
    // Intentar determinar el tipo de error
    const errorMessage = err.message || String(err);
    if (errorMessage.includes('timeout') || errorMessage.includes('etimedout')) {
      console.error('Error de tiempo de espera en la conexión a la base de datos. Verifique la conectividad de red.');
    } else if (errorMessage.includes('connection refused')) {
      console.error('Conexión rechazada por el servidor de base de datos. Verifique que el servicio esté activo.');
    } else if (errorMessage.includes('too many clients')) {
      console.error('Demasiadas conexiones a la base de datos. Considere aumentar los límites de conexión o optimizar las conexiones existentes.');
    } else if (errorMessage.includes('no pg_hba.conf entry')) {
      console.error('Problema de autenticación con la base de datos. Verifique las credenciales y permisos.');
    }
    
    // No detenemos la aplicación, pero registramos que la base de datos puede no estar disponible
    console.warn('La aplicación continuará ejecutándose, pero algunas funciones pueden no estar disponibles.');
  } else {
    console.log('Conexión PostgreSQL establecida correctamente:', res.rows[0]);
  }
});

// Crear un esquema de drizzle con las tablas explícitamente importadas
export const db = drizzle(pool, {
  schema: {
    superAdmins,
    tenants,
    tenantBranding,
    users,
    notifications
  }
});
