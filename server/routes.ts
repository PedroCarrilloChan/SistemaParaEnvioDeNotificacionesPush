import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { notificationSchema } from "@shared/schema";
import { z } from "zod";

// Helper function to check scheduler every minute
// URL y token para el API de iMexico
const SMARTPASS_API_URL = "https://pass.smartpasses.io/api/v1/loyalty/programs/5141195649187840/broadcast";
const SMARTPASS_API_TOKEN = "qfoeaDWFgFJIAHhJYNIWSrqBsFefrLSOaOmVfOdXvKFZYTgNBvaYvnaCymVhSmvM";

// Función para enviar una notificación a la API de SmartPass
async function sendPushNotification(message: string): Promise<any> {
  try {
    const response = await fetch(SMARTPASS_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": SMARTPASS_API_TOKEN
      },
      body: JSON.stringify({
        message: message
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`Error enviando notificación: ${response.status} ${errorData.message || response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error("Error al enviar notificación:", error);
    throw error;
  }
}

function setupScheduler() {
  setInterval(async () => {
    try {
      // Obtener todas las notificaciones programadas pendientes
      const pendingNotifications = await storage.getPendingScheduledNotifications();
      
      for (const notification of pendingNotifications) {
        try {
          // Enviar la notificación usando la API de SmartPass
          await sendPushNotification(notification.message);
          
          // Marcar la notificación como enviada
          await storage.markNotificationAsSent(notification.id);
          console.log(`Notificación programada enviada: ${notification.id}`);
        } catch (sendError) {
          console.error(`Error al enviar notificación programada ${notification.id}:`, sendError);
        }
      }
    } catch (error) {
      console.error("Error procesando notificaciones programadas:", error);
    }
  }, 60000); // Verificar cada minuto
}

export async function registerRoutes(app: Express): Promise<Server> {
  // API endpoint for sending or scheduling notifications
  app.post("/api/notifications", async (req, res) => {
    try {
      const { message, isScheduled, scheduledFor, timeZone } = req.body;
      
      // Log para depuración
      console.log("Recibiendo notificación:", { 
        message, 
        isScheduled, 
        scheduledFor,
        timeZone 
      });
      
      // Validate input
      const result = notificationSchema.safeParse({
        message,
        isScheduled: isScheduled || false,
        scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
        timeZone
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
        try {
          await sendPushNotification(result.data.message);
          // Marcar como enviada
          await storage.markNotificationAsSent(notification.id);
        } catch (sendError) {
          console.error("Error al enviar notificación inmediata:", sendError);
          // No fallamos la operación completa, ya tenemos la notificación guardada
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
  
  // API endpoint para obtener notificaciones programadas
  app.get("/api/notifications/scheduled", async (req, res) => {
    try {
      const notifications = await storage.getScheduledNotifications();
      return res.status(200).json(notifications);
    } catch (error) {
      console.error("Error al obtener notificaciones programadas:", error);
      return res.status(500).json({ 
        message: "Error al obtener notificaciones programadas" 
      });
    }
  });

  const httpServer = createServer(app);
  
  // Set up scheduler for scheduled notifications
  setupScheduler();
  
  return httpServer;
}
