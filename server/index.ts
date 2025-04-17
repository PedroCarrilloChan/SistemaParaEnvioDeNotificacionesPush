import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import session from "express-session";
import passport from "passport";
import { configureAuthRoutes } from "./auth";
import { configureSaaSRoutes } from "./saas";
import { db, pool } from "./db";
import pgSession from 'connect-pg-simple';
import { storage } from "./storage";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Configurar sesiones con PostgreSQL para persistencia
const PgStore = pgSession(session);
app.use(session({
  store: new PgStore({
    pool,
    createTableIfMissing: true, // Crear tabla de sesiones si no existe
    tableName: 'session' // Nombre de la tabla para sesiones
  }),
  secret: process.env.SESSION_SECRET || 'secret-key-for-iMexico-notifications',
  resave: false,
  saveUninitialized: false,
  cookie: {
    // En producción, solo requerimos secure: true si es https
    secure: false, // Permitir cookies en conexiones no seguras para facilitar el despliegue
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 días
    sameSite: 'lax' // Esto permite que las cookies funcionen en navegación normal
  }
}));

// Inicializar Passport
app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    // Inicializar esquema de base de datos
    console.log("Inicializando esquema de base de datos...");
    await storage.initializeSchema();
    console.log("Esquema de base de datos inicializado correctamente");
  } catch (error) {
    console.error("Error al inicializar esquema de base de datos:", error);
  }

  // Configurar rutas de autenticación
  configureAuthRoutes(app);
  
  // Configurar rutas de SaaS
  configureSaaSRoutes(app);
  
  // Configurar el resto de rutas
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
