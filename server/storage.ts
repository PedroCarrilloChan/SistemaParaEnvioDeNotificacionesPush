import { users, notifications, type User, type InsertUser, type Notification, type InsertNotification } from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, lte } from "drizzle-orm";

// Mantenemos la misma interfaz para asegurar compatibilidad
export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;  // Nuevo método para obtener todos los usuarios
  createUser(user: InsertUser): Promise<User>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  getNotifications(): Promise<Notification[]>;
  getScheduledNotifications(): Promise<Notification[]>;
  getPendingScheduledNotifications(): Promise<Notification[]>;
  markNotificationAsSent(id: number): Promise<Notification | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username));
    return result[0];
  }
  
  async getAllUsers(): Promise<User[]> {
    // Ordenados por ID ascendente
    return db.select().from(users).orderBy(asc(users.id));
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const isScheduled = !!insertNotification.isScheduled;
    
    // Log para depuración
    console.log("Creando notificación con datos:", {
      message: insertNotification.message,
      isScheduled,
      scheduledFor: insertNotification.scheduledFor,
      timeZone: insertNotification.timeZone
    });
    
    const [notification] = await db.insert(notifications).values({
      message: insertNotification.message,
      isScheduled,
      scheduledFor: insertNotification.scheduledFor || null,
      timeZone: insertNotification.timeZone || null,
      // Si no está programada, se marca como enviada inmediatamente
      sent: !isScheduled
    }).returning();
    
    return notification;
  }

  async getNotifications(): Promise<Notification[]> {
    // Ordenados por fecha de creación descendente (más reciente primero)
    return db.select().from(notifications).orderBy(desc(notifications.createdAt));
  }
  
  async getScheduledNotifications(): Promise<Notification[]> {
    // Solo notificaciones programadas, ordenadas por fecha programada ascendente
    return db.select().from(notifications)
      .where(eq(notifications.isScheduled, true))
      .orderBy(asc(notifications.scheduledFor));
  }
  
  async getPendingScheduledNotifications(): Promise<Notification[]> {
    const now = new Date();
    
    // Obtenemos todas las notificaciones programadas que no han sido enviadas
    const pendingNotifications = await db.select().from(notifications)
      .where(
        and(
          eq(notifications.isScheduled, true),
          eq(notifications.sent, false)
        )
      );
    
    // Filtramos para considerar la zona horaria de cada notificación
    return pendingNotifications.filter(notification => {
      if (!notification.scheduledFor) return false;
      
      // Si hay zona horaria, necesitamos convertir la fecha programada
      // a la zona horaria del servidor para compararla adecuadamente
      try {
        // La fecha UTC de la notificación programada
        const scheduledTime = new Date(notification.scheduledFor);
        
        console.log(`Verificando notificación ${notification.id}: programada para ${scheduledTime.toISOString()} (Zona: ${notification.timeZone || 'No especificada'})`);
        
        return scheduledTime <= now;
      } catch (error) {
        console.error(`Error procesando fecha programada para notificación ${notification.id}:`, error);
        return false;
      }
    });
  }
  
  async markNotificationAsSent(id: number): Promise<Notification | undefined> {
    // Actualizar el estado de 'sent' a true y guardar la fecha de envío
    const now = new Date();
    
    const [notification] = await db
      .update(notifications)
      .set({ 
        sent: true,
        sentAt: now
      })
      .where(eq(notifications.id, id))
      .returning();
    
    return notification;
  }
}

// Usamos la implementación de base de datos en lugar de la memoria
export const storage = new DatabaseStorage();
