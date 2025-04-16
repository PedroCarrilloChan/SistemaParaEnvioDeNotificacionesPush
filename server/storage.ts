import { 
  users, 
  notifications, 
  tenants, 
  tenantBranding,
  superAdmins,
  type User, 
  type InsertUser, 
  type Notification, 
  type InsertNotification,
  type Tenant,
  type InsertTenant,
  type TenantBranding,
  type InsertTenantBranding,
  type SuperAdmin,
  type InsertSuperAdmin
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, lte, isNull } from "drizzle-orm";

// Interfaz para gestionar tenants (clientes) del sistema SaaS
export interface ISaaSStorage {
  // Métodos para superadministradores
  getSuperAdmin(id: number): Promise<SuperAdmin | undefined>;
  getSuperAdminByUsername(username: string): Promise<SuperAdmin | undefined>;
  createSuperAdmin(admin: InsertSuperAdmin): Promise<SuperAdmin>;
  
  // Métodos para tenants
  createTenant(tenant: InsertTenant): Promise<Tenant>;
  updateTenant(id: number, tenant: Partial<InsertTenant>): Promise<Tenant | undefined>;
  getTenant(id: number): Promise<Tenant | undefined>;
  getTenantBySlug(slug: string): Promise<Tenant | undefined>;
  getAllTenants(): Promise<Tenant[]>;
  getActiveTenants(): Promise<Tenant[]>;
  deactivateTenant(id: number): Promise<Tenant | undefined>;
  activateTenant(id: number): Promise<Tenant | undefined>;
  
  // Métodos para branding
  createTenantBranding(branding: InsertTenantBranding): Promise<TenantBranding>;
  updateTenantBranding(tenantId: number, branding: Partial<InsertTenantBranding>): Promise<TenantBranding | undefined>;
  getTenantBranding(tenantId: number): Promise<TenantBranding | undefined>;
}

// Interfaz para operaciones específicas de tenant
export interface ITenantStorage {
  getUser(tenantId: number, id: number): Promise<User | undefined>;
  getUserByUsername(tenantId: number, username: string): Promise<User | undefined>;
  getAllUsers(tenantId: number): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  
  createNotification(notification: InsertNotification): Promise<Notification>;
  getNotifications(tenantId: number): Promise<Notification[]>;
  getScheduledNotifications(tenantId: number): Promise<Notification[]>;
  getPendingScheduledNotifications(tenantId: number): Promise<Notification[]>;
  markNotificationAsSent(tenantId: number, id: number): Promise<Notification | undefined>;
}

// Implementación conjunta que maneja tanto la administración SaaS como la operación por tenant
export class DatabaseStorage implements ISaaSStorage, ITenantStorage {
  // Métodos para superadministradores
  async getSuperAdmin(id: number): Promise<SuperAdmin | undefined> {
    const result = await db.select().from(superAdmins).where(eq(superAdmins.id, id));
    return result[0];
  }
  
  async getSuperAdminByUsername(username: string): Promise<SuperAdmin | undefined> {
    const result = await db.select().from(superAdmins).where(eq(superAdmins.username, username));
    return result[0];
  }
  
  async createSuperAdmin(admin: InsertSuperAdmin): Promise<SuperAdmin> {
    const [superAdmin] = await db.insert(superAdmins).values(admin).returning();
    return superAdmin;
  }
  
  // Métodos para tenants
  async createTenant(tenant: InsertTenant): Promise<Tenant> {
    const [newTenant] = await db.insert(tenants).values(tenant).returning();
    return newTenant;
  }
  
  async updateTenant(id: number, tenant: Partial<InsertTenant>): Promise<Tenant | undefined> {
    const [updatedTenant] = await db
      .update(tenants)
      .set(tenant)
      .where(eq(tenants.id, id))
      .returning();
    return updatedTenant;
  }
  
  async getTenant(id: number): Promise<Tenant | undefined> {
    const result = await db.select().from(tenants).where(eq(tenants.id, id));
    return result[0];
  }
  
  async getTenantBySlug(slug: string): Promise<Tenant | undefined> {
    const result = await db.select().from(tenants).where(eq(tenants.slug, slug));
    return result[0];
  }
  
  async getAllTenants(): Promise<Tenant[]> {
    return db.select().from(tenants).orderBy(asc(tenants.name));
  }
  
  async getActiveTenants(): Promise<Tenant[]> {
    return db
      .select()
      .from(tenants)
      .where(eq(tenants.active, true))
      .orderBy(asc(tenants.name));
  }
  
  async deactivateTenant(id: number): Promise<Tenant | undefined> {
    const [updatedTenant] = await db
      .update(tenants)
      .set({ active: false })
      .where(eq(tenants.id, id))
      .returning();
    return updatedTenant;
  }
  
  async activateTenant(id: number): Promise<Tenant | undefined> {
    const [updatedTenant] = await db
      .update(tenants)
      .set({ active: true })
      .where(eq(tenants.id, id))
      .returning();
    return updatedTenant;
  }
  
  // Métodos para branding
  async createTenantBranding(branding: InsertTenantBranding): Promise<TenantBranding> {
    const [newBranding] = await db.insert(tenantBranding).values(branding).returning();
    return newBranding;
  }
  
  async updateTenantBranding(tenantId: number, branding: Partial<InsertTenantBranding>): Promise<TenantBranding | undefined> {
    // Primero verificamos si existe
    const existing = await this.getTenantBranding(tenantId);
    
    if (existing) {
      // Actualizar si existe
      const [updated] = await db
        .update(tenantBranding)
        .set({
          ...branding,
          updatedAt: new Date()
        })
        .where(eq(tenantBranding.tenantId, tenantId))
        .returning();
      return updated;
    } else {
      // Crear si no existe
      const [created] = await db
        .insert(tenantBranding)
        .values({
          tenantId,
          ...(branding as any), // Typescript hack para parciales
        })
        .returning();
      return created;
    }
  }
  
  async getTenantBranding(tenantId: number): Promise<TenantBranding | undefined> {
    const result = await db
      .select()
      .from(tenantBranding)
      .where(eq(tenantBranding.tenantId, tenantId));
    return result[0];
  }
  
  // Métodos para usuarios específicos de un tenant
  async getUser(tenantId: number, id: number): Promise<User | undefined> {
    const result = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.tenantId, tenantId),
          eq(users.id, id)
        )
      );
    return result[0];
  }

  async getUserByUsername(tenantId: number, username: string): Promise<User | undefined> {
    const result = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.tenantId, tenantId),
          eq(users.username, username)
        )
      );
    return result[0];
  }
  
  async getAllUsers(tenantId: number): Promise<User[]> {
    return db
      .select()
      .from(users)
      .where(eq(users.tenantId, tenantId))
      .orderBy(asc(users.id));
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const isScheduled = !!insertNotification.isScheduled;
    
    // Log para depuración
    console.log("Creando notificación con datos:", {
      tenantId: insertNotification.tenantId,
      message: insertNotification.message,
      isScheduled,
      scheduledFor: insertNotification.scheduledFor,
      timeZone: insertNotification.timeZone
    });
    
    const [notification] = await db.insert(notifications).values({
      tenantId: insertNotification.tenantId,
      message: insertNotification.message,
      isScheduled,
      scheduledFor: insertNotification.scheduledFor || null,
      timeZone: insertNotification.timeZone || null,
      // Si no está programada, se marca como enviada inmediatamente
      sent: !isScheduled
    }).returning();
    
    return notification;
  }

  async getNotifications(tenantId: number): Promise<Notification[]> {
    // Ordenados por fecha de creación descendente (más reciente primero)
    return db
      .select()
      .from(notifications)
      .where(eq(notifications.tenantId, tenantId))
      .orderBy(desc(notifications.createdAt));
  }
  
  async getScheduledNotifications(tenantId: number): Promise<Notification[]> {
    // Solo notificaciones programadas, ordenadas por fecha programada ascendente
    return db
      .select()
      .from(notifications)
      .where(
        and(
          eq(notifications.tenantId, tenantId),
          eq(notifications.isScheduled, true)
        )
      )
      .orderBy(asc(notifications.scheduledFor));
  }
  
  async getPendingScheduledNotifications(tenantId: number): Promise<Notification[]> {
    const now = new Date();
    
    // Obtenemos todas las notificaciones programadas que no han sido enviadas
    const pendingNotifications = await db
      .select()
      .from(notifications)
      .where(
        and(
          eq(notifications.tenantId, tenantId),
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
  
  async markNotificationAsSent(tenantId: number, id: number): Promise<Notification | undefined> {
    // Actualizar el estado de 'sent' a true y guardar la fecha de envío
    const now = new Date();
    
    const [notification] = await db
      .update(notifications)
      .set({ 
        sent: true,
        sentAt: now
      })
      .where(
        and(
          eq(notifications.tenantId, tenantId),
          eq(notifications.id, id)
        )
      )
      .returning();
    
    return notification;
  }
  
  // Métodos para compatibilidad con la versión anterior (sin multi-tenant)
  // Estos métodos son temporales y deberían ser actualizados/eliminados
  // una vez que todas las partes del código estén adaptadas para multi-tenant
  
  // NOTA: Estos métodos de compatibilidad solo funcionarán si existe al menos un tenant activo
  async getUser(id: number): Promise<User | undefined>;
  async getUser(tenantId: number, id: number): Promise<User | undefined>;
  async getUser(tenantIdOrId: number, id?: number): Promise<User | undefined> {
    if (id !== undefined) {
      // Si se proporcionan ambos parámetros, usar la versión multi-tenant
      return this.getUser(tenantIdOrId, id);
    } else {
      // Obtener el primer tenant activo (temporal, solo para compatibilidad)
      const activeTenants = await this.getActiveTenants();
      if (activeTenants.length === 0) {
        console.error("No hay tenants activos para buscar usuarios");
        return undefined;
      }
      
      const firstTenantId = activeTenants[0].id;
      // Usar tenantId del primer tenant y el id proporcionado
      const result = await db
        .select()
        .from(users)
        .where(
          and(
            eq(users.tenantId, firstTenantId),
            eq(users.id, tenantIdOrId)
          )
        );
      return result[0];
    }
  }
  
  async getUserByUsername(username: string): Promise<User | undefined>;
  async getUserByUsername(tenantId: number, username: string): Promise<User | undefined>;
  async getUserByUsername(tenantIdOrUsername: number | string, username?: string): Promise<User | undefined> {
    if (typeof tenantIdOrUsername === 'number' && username) {
      // Si tenantId es un número y se proporciona username, usar la versión multi-tenant
      return this.getUserByUsername(tenantIdOrUsername, username);
    } else if (typeof tenantIdOrUsername === 'string') {
      // Obtener el primer tenant activo (temporal, solo para compatibilidad)
      const activeTenants = await this.getActiveTenants();
      if (activeTenants.length === 0) {
        console.error("No hay tenants activos para buscar usuarios");
        return undefined;
      }
      
      const firstTenantId = activeTenants[0].id;
      // Usar tenantId del primer tenant y el username proporcionado
      const result = await db
        .select()
        .from(users)
        .where(
          and(
            eq(users.tenantId, firstTenantId),
            eq(users.username, tenantIdOrUsername)
          )
        );
      return result[0];
    }
    
    return undefined;
  }
  
  async getAllUsers(): Promise<User[]> {
    // Obtener el primer tenant activo (temporal, solo para compatibilidad)
    const activeTenants = await this.getActiveTenants();
    if (activeTenants.length === 0) {
      console.error("No hay tenants activos para listar usuarios");
      return [];
    }
    
    const firstTenantId = activeTenants[0].id;
    return this.getAllUsers(firstTenantId);
  }
  
  async getNotifications(): Promise<Notification[]> {
    // Obtener el primer tenant activo (temporal, solo para compatibilidad)
    const activeTenants = await this.getActiveTenants();
    if (activeTenants.length === 0) {
      console.error("No hay tenants activos para listar notificaciones");
      return [];
    }
    
    const firstTenantId = activeTenants[0].id;
    return this.getNotifications(firstTenantId);
  }
  
  async getScheduledNotifications(): Promise<Notification[]> {
    // Obtener el primer tenant activo (temporal, solo para compatibilidad)
    const activeTenants = await this.getActiveTenants();
    if (activeTenants.length === 0) {
      console.error("No hay tenants activos para listar notificaciones programadas");
      return [];
    }
    
    const firstTenantId = activeTenants[0].id;
    return this.getScheduledNotifications(firstTenantId);
  }
  
  async getPendingScheduledNotifications(): Promise<Notification[]> {
    // Obtener el primer tenant activo (temporal, solo para compatibilidad)
    const activeTenants = await this.getActiveTenants();
    if (activeTenants.length === 0) {
      console.error("No hay tenants activos para listar notificaciones pendientes");
      return [];
    }
    
    const firstTenantId = activeTenants[0].id;
    return this.getPendingScheduledNotifications(firstTenantId);
  }
  
  async markNotificationAsSent(id: number): Promise<Notification | undefined> {
    // Obtener el primer tenant activo (temporal, solo para compatibilidad)
    const activeTenants = await this.getActiveTenants();
    if (activeTenants.length === 0) {
      console.error("No hay tenants activos para marcar notificaciones como enviadas");
      return undefined;
    }
    
    const firstTenantId = activeTenants[0].id;
    return this.markNotificationAsSent(firstTenantId, id);
  }
}

// Usamos la implementación de base de datos
export const storage = new DatabaseStorage();
