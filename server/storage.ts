import { users, type User, type InsertUser, type Notification, type InsertNotification } from "@shared/schema";

// modify the interface with any CRUD methods
// you might need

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

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private notifications: Map<number, Notification>;
  currentUserId: number;
  currentNotificationId: number;

  constructor() {
    this.users = new Map();
    this.notifications = new Map();
    this.currentUserId = 1;
    this.currentNotificationId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const id = this.currentNotificationId++;
    const isScheduled = !!insertNotification.isScheduled;
    
    const notification: Notification = { 
      ...insertNotification, 
      id, 
      createdAt: new Date(),
      isScheduled,
      scheduledFor: insertNotification.scheduledFor || null,
      // If it's not scheduled, it's sent right away
      sent: !isScheduled
    };
    
    this.notifications.set(id, notification);
    return notification;
  }

  async getNotifications(): Promise<Notification[]> {
    return Array.from(this.notifications.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  
  async getScheduledNotifications(): Promise<Notification[]> {
    return Array.from(this.notifications.values())
      .filter(notification => notification.isScheduled)
      .sort((a, b) => {
        // Sort by scheduledFor date
        if (a.scheduledFor && b.scheduledFor) {
          return a.scheduledFor.getTime() - b.scheduledFor.getTime();
        }
        return 0;
      });
  }
  
  async getPendingScheduledNotifications(): Promise<Notification[]> {
    const now = new Date();
    return Array.from(this.notifications.values())
      .filter(notification => 
        notification.isScheduled && 
        !notification.sent && 
        notification.scheduledFor && 
        notification.scheduledFor <= now
      );
  }
  
  async markNotificationAsSent(id: number): Promise<Notification | undefined> {
    const notification = this.notifications.get(id);
    if (notification) {
      notification.sent = true;
      this.notifications.set(id, notification);
    }
    return notification;
  }
}

export const storage = new MemStorage();
