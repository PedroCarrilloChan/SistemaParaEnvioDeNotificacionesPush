import { users, notifications, type User, type InsertUser, type Notification, type InsertNotification } from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, lte } from "drizzle-orm";

// Mantenemos la misma interfaz para asegurar compatibilidad
export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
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

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const isScheduled = !!insertNotification.isScheduled;
    
    const [notification] = await db.insert(notifications).values({
      message: insertNotification.message,
      isScheduled,
      scheduledFor: insertNotification.scheduledFor || null,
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
    
    // Notificaciones programadas que no han sido enviadas y cuya fecha programada ya pasó
    return db.select().from(notifications)
      .where(
        and(
          eq(notifications.isScheduled, true),
          eq(notifications.sent, false),
          lte(notifications.scheduledFor, now)
        )
      );
  }
  
  async markNotificationAsSent(id: number): Promise<Notification | undefined> {
    // Actualizar el estado de 'sent' a true para la notificación con el id dado
    const [notification] = await db
      .update(notifications)
      .set({ sent: true })
      .where(eq(notifications.id, id))
      .returning();
    
    return notification;
  }
}

// Usamos la implementación de base de datos en lugar de la memoria
export const storage = new DatabaseStorage();
