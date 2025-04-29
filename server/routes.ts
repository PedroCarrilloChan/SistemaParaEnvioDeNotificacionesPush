import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { notificationSchema } from "@shared/schema";
import { z } from "zod";
import { registerUser } from "./auth";

// Helper function to check scheduler every minute
// URL base para la API de SmartPasses
const SMARTPASS_API_BASE_URL = "https://pass.smartpasses.io/api/v1/loyalty/programs/";

// Valores por defecto para compatibilidad (serán reemplazados por los del tenant)
const DEFAULT_PROGRAM_ID = "5141195649187840";
const DEFAULT_API_TOKEN = process.env.SMARTPASSES_API_KEY || "qfoeaDWFgFJIAHhJYNIWSrqBsFefrLSOaOmVfOdXvKFZYTgNBvaYvnaCymVhSmvM";

// Función para enviar una notificación a la API de SmartPass
async function sendPushNotification(message: string, tenantId?: number): Promise<any> {
  try {
    // Si se proporciona un tenantId, buscar la configuración de la API en el tenant
    let apiToken = DEFAULT_API_TOKEN;
    let programId = DEFAULT_PROGRAM_ID;
    let apiUrl = SMARTPASS_API_BASE_URL + programId + "/broadcast";
    
    if (tenantId) {
      try {
        // Obtener el tenant con manejo de errores más robusto
        const tenant = await storage.getTenant(tenantId)
          .catch(err => {
            console.error(`Error al consultar información del tenant ${tenantId}:`, err);
            return null;
          });
          
        if (!tenant) {
          const error = { success: false, message: `No se pudo encontrar información del proyecto (ID: ${tenantId})` };
          console.error(error.message);
          return error;
        }
        
        // Verificar si el tenant tiene la configuración necesaria de SmartPasses
        if (!tenant.smartPassesApiKey || !tenant.smartPassesProgramId) {
          const error = { 
            success: false, 
            message: "Este proyecto no tiene configurada la API de SmartPasses. Por favor, configure la API Key y el ID de Programa en la configuración del proyecto."
          };
          console.error(`${error.message} (Tenant ID: ${tenantId})`);
          return error;
        }
        
        // Usar la configuración del tenant
        apiToken = tenant.smartPassesApiKey;
        programId = tenant.smartPassesProgramId;
        apiUrl = SMARTPASS_API_BASE_URL + programId + "/broadcast";
        
        // Log con información parcial para evitar exponer datos sensibles
        const maskedToken = apiToken.substring(0, 4) + "..." + apiToken.slice(-4);
        console.log(`Usando configuración para tenant ${tenant.name} (ID: ${tenant.id}), Token: ${maskedToken}, Programa: ${programId}`);
      } catch (error) {
        console.error(`Error al obtener configuración de SmartPasses para tenant ${tenantId}:`, error);
        // No propagar el error, devolver respuesta estructurada
        return { success: false, message: "Error al obtener configuración del proyecto" };
      }
    }
    
    console.log(`Enviando notificación a SmartPasses: ${apiUrl}`);
    
    // Usar un timeout para la solicitud HTTP
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 segundos de timeout
    
    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": apiToken
        },
        body: JSON.stringify({
          message: message
        }),
        signal: controller.signal
      });
      
      // Limpiamos el timeout ya que la solicitud completó
      clearTimeout(timeoutId);
      
      // Capturar el texto de la respuesta primero
      const text = await response.text();
      
      // Verificar el código de estado
      if (!response.ok) {
        // Intentar parsear el JSON si hay texto
        if (text && text.trim() !== '') {
          try {
            const errorData = JSON.parse(text);
            const errorMessage = `Error enviando notificación: ${response.status} ${errorData.message || response.statusText}`;
            console.error(errorMessage);
            return { success: false, message: errorMessage };
          } catch (jsonError) {
            // Si falla el parseo, usar el texto tal cual
            console.error("Error al parsear respuesta de error:", jsonError);
            const errorMessage = `Error enviando notificación: ${response.status} ${text || response.statusText}`;
            return { success: false, message: errorMessage };
          }
        } else {
          // No hay texto, solo usar el código de estado
          const errorMessage = `Error enviando notificación: ${response.status} ${response.statusText || 'Error desconocido'}`;
          console.error(errorMessage);
          return { success: false, message: errorMessage };
        }
      }
      
      // Para respuestas exitosas
      if (!text || text.trim() === '') {
        console.warn("API devolvió respuesta vacía pero exitosa");
        return { success: true, message: "Notificación enviada" };
      }
      
      // Intentar parsear la respuesta como JSON
      try {
        const result = JSON.parse(text);
        return { success: true, ...result };
      } catch (jsonError) {
        console.warn("Respuesta de API no es JSON válido:", text);
        // Si la respuesta es OK pero no es JSON válido, asumir éxito
        return { success: true, message: "Notificación enviada" };
      }
    } catch (error) {
      clearTimeout(timeoutId);
      
      // Manejar errores específicos de fetch
      const fetchError = error as { name?: string };
      if (fetchError && fetchError.name === 'AbortError') {
        console.error("Timeout al conectar con API de SmartPasses");
        return { success: false, message: "Tiempo de espera agotado al conectar con el servicio de notificaciones" };
      }
      
      console.error("Error de red al enviar notificación:", fetchError);
      return { success: false, message: "Error de conexión con el servicio de notificaciones" };
    }
  } catch (error) {
    // Capturar cualquier error inesperado
    console.error("Error inesperado al enviar notificación:", error);
    return { 
      success: false, 
      message: "Error inesperado al procesar la notificación",
      error: process.env.NODE_ENV === 'development' ? String(error) : undefined
    };
  }
}

function setupScheduler() {
  setInterval(async () => {
    try {
      // Obtener todas las notificaciones programadas pendientes para compatibilidad
      const legacyPendingNotifications = await storage.getPendingScheduledNotificationsCompat();
      
      // Procesar notificaciones antiguas sin tenant
      for (const notification of legacyPendingNotifications) {
        // Enviar la notificación usando la API de SmartPass con valores por defecto
        const pushResult = await sendPushNotification(notification.message);
        
        if (pushResult.success) {
          // Marcar la notificación como enviada (método compatible)
          await storage.markNotificationAsSentCompat(notification.id);
          console.log(`Notificación programada (legacy) enviada: ${notification.id}`);
        } else {
          console.error(`Error al enviar notificación programada (legacy) ${notification.id}:`, pushResult.message);
        }
      }
      
      // Obtener una lista de tenants activos
      const activeTenants = await storage.getActiveTenants();
      
      // Para cada tenant activo, procesar sus notificaciones pendientes
      for (const tenant of activeTenants) {
        try {
          // Obtener notificaciones pendientes del tenant
          const tenantPendingNotifications = await storage.getPendingScheduledNotifications(tenant.id);
          
          for (const notification of tenantPendingNotifications) {
            // Enviar la notificación usando la API de SmartPass con nuevo formato de respuesta
            const pushResult = await sendPushNotification(notification.message, tenant.id);
            
            if (pushResult.success) {
              // Marcar la notificación como enviada
              await storage.markNotificationAsSent(tenant.id, notification.id);
              console.log(`Notificación programada enviada para tenant ${tenant.name} (ID: ${tenant.id}): ${notification.id}`);
            } else {
              console.error(`Error al enviar notificación programada ${notification.id} para tenant ${tenant.id}:`, pushResult.message);
            }
          }
        } catch (tenantError) {
          console.error(`Error procesando notificaciones para tenant ${tenant.id}:`, tenantError);
        }
      }
    } catch (error) {
      console.error("Error procesando notificaciones programadas:", error);
    }
  }, 60000); // Verificar cada minuto
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Las rutas de notificaciones para tenant están definidas más adelante
  
  // La ruta para verificar el estado de un tenant por su slug se define más adelante
  
  // API endpoint for sending or scheduling notifications
  app.post("/api/notifications", async (req, res) => {
    try {
      const { message, isScheduled, scheduledFor, timeZone, tenantId } = req.body;
      
      // Log para depuración
      console.log("Recibiendo notificación:", { 
        message, 
        isScheduled, 
        scheduledFor,
        timeZone,
        tenantId 
      });
      
      // Validate input
      const result = notificationSchema.safeParse({
        message,
        isScheduled: isScheduled || false,
        scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
        timeZone,
        tenantId: tenantId ? parseInt(tenantId) : undefined
      });
      
      if (!result.success) {
        return res.status(400).json({ 
          message: "Datos inválidos", 
          errors: result.error.errors 
        });
      }
      
      // Si es programada, validar que la fecha sea en el futuro
      if (result.data.isScheduled && result.data.scheduledFor) {
        const scheduledDate = result.data.scheduledFor;
        const now = new Date();
        
        if (scheduledDate <= now) {
          return res.status(400).json({ 
            message: "La fecha de programación debe ser en el futuro" 
          });
        }
        
        // Log de zona horaria
        console.log(`Programando notificación para ${scheduledDate.toISOString()} (Zona horaria: ${timeZone || 'No especificada'})`);
      }
      
      // Crear la notificación en el almacenamiento
      const notification = await storage.createNotification(result.data);
      
      // Si no es programada, enviar inmediatamente a través de la API de SmartPass
      if (!result.data.isScheduled) {
        // Manejar el nuevo formato de respuesta de sendPushNotification
        const pushResult = await sendPushNotification(result.data.message, result.data.tenantId);
        
        // Verificar si fue exitoso
        if (pushResult.success) {
          console.log("Notificación enviada exitosamente:", pushResult.message || "OK");
          
          // Marcar como enviada
          if (result.data.tenantId) {
            await storage.markNotificationAsSent(result.data.tenantId, notification.id);
          } else {
            await storage.markNotificationAsSentCompat(notification.id);
          }
        } else {
          // Hubo un error pero la función no lanzó excepción
          console.error("Error al enviar notificación inmediata:", pushResult.message);
          
          // Retornar respuesta al cliente con el error
          return res.status(200).json({
            success: false,
            message: pushResult.message || "Error al enviar la notificación",
            notification: notification, // Devolver la notificación de todos modos
            stored: true // Indicar que fue almacenada pero no enviada
          });
        }
      }
      
      const responseMessage = result.data.isScheduled 
        ? "Notificación programada correctamente" 
        : "Notificación enviada correctamente";
      
      return res.status(200).json({ 
        success: true, 
        notification,
        message: responseMessage
      });
    } catch (error) {
      console.error("Error con la notificación:", error);
      return res.status(500).json({ 
        message: "Error al procesar la notificación" 
      });
    }
  });
  
  // API endpoint para obtener todas las notificaciones
  app.get("/api/notifications", async (req, res) => {
    try {
      const notifications = await storage.getNotificationsCompat();
      return res.status(200).json(notifications);
    } catch (error) {
      console.error("Error al obtener notificaciones:", error);
      return res.status(500).json({ 
        message: "Error al obtener notificaciones" 
      });
    }
  });
  
  // API endpoint para obtener notificaciones programadas
  app.get("/api/notifications/scheduled", async (req, res) => {
    try {
      const notifications = await storage.getScheduledNotificationsCompat();
      return res.status(200).json(notifications);
    } catch (error) {
      console.error("Error al obtener notificaciones programadas:", error);
      return res.status(500).json({ 
        message: "Error al obtener notificaciones programadas" 
      });
    }
  });
  
  // API endpoint para obtener todas las notificaciones de un tenant
  app.get("/api/tenants/:id/notifications", async (req, res) => {
    try {
      const tenantId = parseInt(req.params.id);
      if (isNaN(tenantId)) {
        return res.status(400).json({
          message: "ID de tenant inválido"
        });
      }
      
      const notifications = await storage.getNotifications(tenantId);
      return res.status(200).json(notifications);
    } catch (error) {
      console.error(`Error al obtener notificaciones para tenant ${req.params.id}:`, error);
      return res.status(500).json({ 
        message: "Error al obtener notificaciones del tenant" 
      });
    }
  });
  
  // API endpoint para obtener notificaciones programadas de un tenant
  app.get("/api/tenants/:id/notifications/scheduled", async (req, res) => {
    try {
      const tenantId = parseInt(req.params.id);
      if (isNaN(tenantId)) {
        return res.status(400).json({
          message: "ID de tenant inválido"
        });
      }
      
      const notifications = await storage.getScheduledNotifications(tenantId);
      return res.status(200).json(notifications);
    } catch (error) {
      console.error(`Error al obtener notificaciones programadas para tenant ${req.params.id}:`, error);
      return res.status(500).json({ 
        message: "Error al obtener notificaciones programadas del tenant" 
      });
    }
  });
  
  // API endpoint para verificar el estado de un proyecto por slug
  app.get("/api/tenants/:slug/status", async (req, res) => {
    try {
      const slug = req.params.slug;
      const tenant = await storage.getTenantBySlug(slug);
      
      if (!tenant) {
        return res.status(404).json({
          success: false,
          message: "Proyecto no encontrado"
        });
      }
      
      if (!tenant.active) {
        return res.status(403).json({
          success: false,
          message: "Proyecto inactivo"
        });
      }
      
      // Obtener el branding si existe
      const branding = await storage.getTenantBranding(tenant.id);
      
      return res.status(200).json({
        success: true,
        tenant: {
          ...tenant,
          branding: branding || undefined
        }
      });
    } catch (error) {
      console.error(`Error al verificar estado del proyecto ${req.params.slug}:`, error);
      return res.status(500).json({
        success: false,
        message: "Error al verificar estado del proyecto"
      });
    }
  });
  
  // API endpoint para obtener usuarios de un tenant específico
  app.get("/api/tenants/:id/users", async (req, res) => {
    try {
      const tenantId = parseInt(req.params.id);
      if (isNaN(tenantId)) {
        return res.status(400).json({
          success: false,
          message: "ID de tenant inválido"
        });
      }
      
      const users = await storage.getAllUsers(tenantId);
      return res.status(200).json(users);
    } catch (error) {
      console.error(`Error al obtener usuarios para tenant ${req.params.id}:`, error);
      return res.status(500).json({
        success: false,
        message: "Error al obtener usuarios del tenant"
      });
    }
  });
  
  // API endpoint para obtener usuarios de un tenant por slug
  app.get("/api/tenants/:slug/users-by-slug", async (req, res) => {
    try {
      const slug = req.params.slug;
      
      // Obtener el tenant por slug
      const tenant = await storage.getTenantBySlug(slug);
      if (!tenant) {
        return res.status(404).json({
          success: false,
          message: "Tenant no encontrado"
        });
      }
      
      // Verificar si el tenant está activo
      if (!tenant.active) {
        return res.status(403).json({
          success: false,
          message: "Tenant inactivo"
        });
      }
      
      const users = await storage.getAllUsers(tenant.id);
      return res.status(200).json(users);
    } catch (error) {
      console.error(`Error al obtener usuarios para tenant slug ${req.params.slug}:`, error);
      return res.status(500).json({
        success: false,
        message: "Error al obtener usuarios del tenant"
      });
    }
  });
  
  // API endpoint para crear un usuario en un tenant específico - IMPLEMENTACIÓN ROBUSTA
  app.post("/api/tenants/:id/users", async (req, res) => {
    try {
      // Extraer y validar el ID del tenant desde los parámetros de la URL
      const tenantId = parseInt(req.params.id);
      if (isNaN(tenantId)) {
        console.error("ID de tenant inválido en la URL:", req.params.id);
        return res.status(400).json({
          success: false,
          message: "ID de tenant inválido en la URL"
        });
      }
      
      console.log("URL del endpoint:", req.originalUrl);
      console.log("Params de la URL:", req.params);
      console.log("Datos recibidos para crear usuario:", { 
        ...req.body, 
        password: req.body.password ? '[REDACTED]' : undefined 
      });
      
      // Extraer datos del cuerpo de la petición
      const { username, name, password, role } = req.body;
      
      // Validar datos de entrada
      if (!username || !name || !password || !role) {
        console.error("Faltan datos requeridos:", { 
          username: !!username, 
          name: !!name, 
          password: !!password, 
          role: !!role 
        });
        return res.status(400).json({
          success: false,
          message: "Faltan datos requeridos para crear el usuario"
        });
      }
      
      // Verificar si el tenant existe
      const tenant = await storage.getTenant(tenantId);
      if (!tenant) {
        console.error("Tenant no encontrado:", tenantId);
        return res.status(404).json({
          success: false,
          message: `No se encontró el proyecto con ID ${tenantId}`
        });
      }
      
      // Verificar si ya existe un usuario con ese username en el tenant
      const existingUser = await storage.getUserByTenantIdAndUsername(tenantId, username);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Ya existe un usuario con ese nombre de usuario en este proyecto"
        });
      }
      
      console.log(`Creando usuario ${username} en proyecto ${tenantId} (${tenant.name})`);
      
      // Crear el usuario con el tenantId de la URL (ignoramos el del body si existe)
      const user = await registerUser({
        username,
        name,
        role,
        tenantId, // Usamos el tenantId de la URL siempre
        password
      });
      
      return res.status(201).json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
          tenantId: user.tenantId,
          createdAt: user.createdAt
        }
      });
    } catch (error) {
      console.error(`Error al crear usuario para tenant ${req.params.id}:`, error);
      return res.status(500).json({
        success: false,
        message: "Error al crear usuario en el tenant"
      });
    }
  });
  
  // API endpoint para editar un usuario en un tenant específico
  app.put("/api/tenants/:tenantId/users/:userId", async (req, res) => {
    try {
      const tenantId = parseInt(req.params.tenantId);
      const userId = parseInt(req.params.userId);
      
      if (isNaN(tenantId) || isNaN(userId)) {
        return res.status(400).json({
          success: false,
          message: "ID de tenant o usuario inválido"
        });
      }
      
      // Verificar si el tenant existe
      const tenant = await storage.getTenant(tenantId);
      if (!tenant) {
        return res.status(404).json({
          success: false,
          message: "Tenant no encontrado"
        });
      }
      
      // Verificar si el tenant está activo
      if (!tenant.active) {
        return res.status(403).json({
          success: false,
          message: "No se pueden editar usuarios en un tenant inactivo"
        });
      }
      
      // Verificar si el usuario existe
      const user = await storage.getUserByTenantIdAndId(tenantId, userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Usuario no encontrado en este tenant"
        });
      }
      
      const { username, name, password, role } = req.body;
      
      // Preparar datos para actualización
      const updateData: any = {};
      
      if (name) updateData.name = name;
      if (role) updateData.role = role;
      
      // Si se incluye username, verificar que no exista ya
      if (username && username !== user.username) {
        const existingUser = await storage.getUserByTenantIdAndUsername(tenantId, username);
        if (existingUser && existingUser.id !== userId) {
          return res.status(409).json({
            success: false,
            message: "Ya existe otro usuario con ese nombre de usuario en este tenant"
          });
        }
        updateData.username = username;
      }
      
      // Si se incluye password, hashearla
      if (password) {
        const bcrypt = await import("bcryptjs");
        updateData.password = await bcrypt.hash(password, 10);
      }
      
      // Actualizar el usuario
      const updatedUser = await storage.updateUser(tenantId, userId, updateData);
      
      // Remover contraseña de la respuesta
      const userResponse = { ...updatedUser };
      delete userResponse.password;
      
      return res.status(200).json({
        success: true,
        user: userResponse
      });
    } catch (error) {
      console.error(`Error al editar usuario en tenant ${req.params.tenantId}:`, error);
      return res.status(500).json({
        success: false,
        message: "Error al actualizar el usuario"
      });
    }
  });
  
  // API endpoint para eliminar un usuario en un tenant específico
  app.delete("/api/tenants/:tenantId/users/:userId", async (req, res) => {
    try {
      const tenantId = parseInt(req.params.tenantId);
      const userId = parseInt(req.params.userId);
      
      if (isNaN(tenantId) || isNaN(userId)) {
        return res.status(400).json({
          success: false,
          message: "ID de tenant o usuario inválido"
        });
      }
      
      // Verificar si el tenant existe
      const tenant = await storage.getTenant(tenantId);
      if (!tenant) {
        return res.status(404).json({
          success: false,
          message: "Tenant no encontrado"
        });
      }
      
      // Verificar si el usuario existe
      const user = await storage.getUserByTenantIdAndId(tenantId, userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Usuario no encontrado en este tenant"
        });
      }
      
      // No permitir eliminar al único administrador del tenant
      if (user.role === "admin") {
        const admins = await storage.getAllUsers(tenantId).then(users => 
          users.filter(user => user.role === "admin")
        );
        
        if (admins.length === 1 && admins[0].id === userId) {
          return res.status(403).json({
            success: false,
            message: "No se puede eliminar al único administrador del tenant"
          });
        }
      }
      
      // Eliminar el usuario
      await storage.deleteUser(tenantId, userId);
      
      return res.status(200).json({
        success: true,
        message: "Usuario eliminado correctamente"
      });
    } catch (error) {
      console.error(`Error al eliminar usuario en tenant ${req.params.tenantId}:`, error);
      return res.status(500).json({
        success: false,
        message: "Error al eliminar el usuario"
      });
    }
  });

  const httpServer = createServer(app);
  
  // Set up scheduler for scheduled notifications
  setupScheduler();
  
  return httpServer;
}
