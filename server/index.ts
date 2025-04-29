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

// Middleware para manejar sesiones corruptas
app.use((req, res, next) => {
  // Función original para limpiar la sesión
  const cleanupSession = () => {
    if (req.session) {
      // Destruir la sesión actual
      req.session.destroy((err) => {
        if (err) {
          console.error("Error al limpiar sesión:", err);
        }
      });
    }
    // Limpiar cookie de sesión
    res.clearCookie('connect.sid');
  };

  // Verificar si hay un error de deserialización (indicado por una flag en la solicitud)
  const deserializeError = (req as any)._passport?.instance?._deserializeError;
  if (deserializeError) {
    console.warn("Detectada sesión corrupta, limpiando...");
    cleanupSession();
    // Ya que estamos limpiando, no necesitamos hacer más verificaciones
    return next();
  }

  // Si detectamos errores de sesión al solicitar recursos estáticos, limpiar la sesión
  if (req.path.endsWith('.ico') || req.path.endsWith('.png') || req.path.endsWith('.js') || req.path.endsWith('.css')) {
    if (!req.isAuthenticated() && req.session) {
      // Si hay una sesión pero no autenticación, probablemente está corrupta
      cleanupSession();
    }
  }

  next();
});

// Middleware para logging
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

// Función para realizar intentos de operaciones de base de datos con reintentos
async function withRetry<T>(operation: () => Promise<T>, maxRetries = 3, delay = 2000): Promise<T> {
  let lastError;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      console.error(`Intento ${attempt + 1}/${maxRetries} falló:`, error);
      if (attempt < maxRetries - 1) {
        console.log(`Reintentando en ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        // Aumentar el tiempo de espera exponencialmente para cada reintento
        delay = delay * 2;
      }
    }
  }
  throw lastError;
}

// Manejo de errores no capturados para evitar que la aplicación se detenga
process.on('uncaughtException', (err) => {
  console.error('Excepción no capturada:', err);
  // No terminamos el proceso para que la aplicación siga funcionando
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Promesa rechazada no manejada:', reason);
  // No terminamos el proceso para que la aplicación siga funcionando
});

(async () => {
  try {
    // Inicializar esquema de base de datos con reintentos
    console.log("Inicializando esquema de base de datos...");
    await withRetry(async () => {
      await storage.initializeSchema();
      console.log("Esquema de base de datos inicializado correctamente");
    });
  } catch (error) {
    console.error("Error al inicializar esquema de base de datos después de múltiples intentos:", error);
    // Continuamos a pesar del error para que la aplicación siga funcionando
    console.warn("La aplicación continuará, pero algunas funcionalidades relacionadas con la base de datos pueden no estar disponibles.");
  }

  // Manejador especial para favicon.ico para evitar errores
  app.get('/favicon.ico', (req, res) => {
    // Enviamos un favicon vacío con cache de larga duración
    res.set('Cache-Control', 'public, max-age=86400');
    res.status(204).end(); // No Content
  });

  // Configurar rutas de autenticación
  configureAuthRoutes(app);
  
  // Configurar rutas de SaaS
  configureSaaSRoutes(app);
  
  // Configurar el resto de rutas
  const server = await registerRoutes(app);

  // Middleware para manejar errores de forma robusta
  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    // Registrar el error con detalles para debugging
    console.error(`Error en ruta ${req.method} ${req.path}:`, err);
    
    // Determinar el código de estado apropiado
    const status = err.status || err.statusCode || 500;
    
    // Formatear y sanitizar el mensaje de error
    let message = err.message || "Error interno del servidor";
    
    // En producción, ocultar detalles técnicos para errores del servidor
    if (status >= 500 && process.env.NODE_ENV === 'production') {
      message = "Error interno del servidor. Por favor, inténtelo más tarde.";
    }
    
    // Detectar errores específicos de base de datos
    if (err.code && ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND'].includes(err.code)) {
      message = "Error de conexión a la base de datos. Por favor, inténtelo más tarde.";
    }
    
    // Enviar respuesta al cliente
    res.status(status).json({ 
      success: false,
      message,
      errorId: Date.now().toString(36) // Identificador único para ayudar en debugging
    });
    
    // No lanzamos la excepción de nuevo para evitar que la aplicación se detenga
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
