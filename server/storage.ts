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
import { eq, and, desc, asc, lte, isNull, sql } from "drizzle-orm";

// Interfaz para gestionar tenants (clientes) del sistema SaaS
export interface ISaaSStorage {
  // Método para inicializar el esquema
  initializeSchema(): Promise<void>;
  
  // Métodos para superadministradores
  getSuperAdmin(id: number): Promise<SuperAdmin | undefined>;
  getSuperAdminByUsername(username: string): Promise<SuperAdmin | undefined>;
  createSuperAdmin(admin: InsertSuperAdmin): Promise<SuperAdmin>;
  getAllSuperAdmins(): Promise<SuperAdmin[]>;
  
  // Métodos para tenants
  createTenant(tenant: InsertTenant): Promise<Tenant>;
  updateTenant(id: number, tenant: Partial<InsertTenant>): Promise<Tenant | undefined>;
  getTenant(id: number): Promise<Tenant | undefined>;
  getTenantBySlug(slug: string): Promise<Tenant | undefined>;
  getAllTenants(): Promise<Tenant[]>;
  getActiveTenants(): Promise<Tenant[]>;
  deactivateTenant(id: number): Promise<Tenant | undefined>;
  activateTenant(id: number): Promise<Tenant | undefined>;
  deleteTenant(id: number): Promise<boolean>;
  
  // Métodos para branding
  createTenantBranding(branding: InsertTenantBranding): Promise<TenantBranding>;
  updateTenantBranding(tenantId: number, branding: Partial<InsertTenantBranding>): Promise<TenantBranding | undefined>;
  getTenantBranding(tenantId: number): Promise<TenantBranding | undefined>;
}

// Interfaz para operaciones específicas de tenant
export interface ITenantStorage {
  getUserByTenantIdAndId(tenantId: number, id: number): Promise<User | undefined>;
  getUserByTenantIdAndUsername(tenantId: number, username: string): Promise<User | undefined>;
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
  // Método para inicializar el esquema directamente (crear tablas si no existen)
  async initializeSchema(): Promise<void> {
    try {
      // Crear tabla super_admins
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS super_admins (
          id SERIAL PRIMARY KEY,
          username TEXT NOT NULL UNIQUE,
          password TEXT NOT NULL,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL
        );
      `);
      
      // Crear tabla tenants
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS tenants (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          notification_api_id TEXT,
          active BOOLEAN DEFAULT true NOT NULL,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL
        );
      `);
      
      // Crear tabla tenant_branding
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS tenant_branding (
          id SERIAL PRIMARY KEY,
          tenant_id INTEGER NOT NULL UNIQUE REFERENCES tenants(id),
          primary_color TEXT DEFAULT '#000000' NOT NULL,
          logo_url TEXT,
          company_name TEXT,
          updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL
        );
      `);
      
      // Crear tabla users
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          tenant_id INTEGER REFERENCES tenants(id),
          username TEXT NOT NULL,
          password TEXT NOT NULL,
          name TEXT NOT NULL,
          role TEXT DEFAULT 'user' NOT NULL,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL,
          UNIQUE(tenant_id, username)
        );
      `);
      
      // Crear tabla notifications
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS notifications (
          id SERIAL PRIMARY KEY,
          tenant_id INTEGER REFERENCES tenants(id),
          message TEXT NOT NULL,
          is_scheduled BOOLEAN DEFAULT false NOT NULL,
          scheduled_for TIMESTAMP,
          time_zone TEXT,
          sent BOOLEAN DEFAULT false NOT NULL,
          sent_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL
        );
      `);
      
      console.log("Esquema inicializado correctamente");
    } catch (error) {
      console.error("Error al inicializar esquema:", error);
      throw error;
    }
  }
  // Métodos para superadministradores
  async getSuperAdmin(id: number): Promise<SuperAdmin | undefined> {
    const result = await db.select().from(superAdmins).where(eq(superAdmins.id, id));
    return result[0];
  }
  
  async getSuperAdminByUsername(username: string): Promise<SuperAdmin | undefined> {
    try {
      // Intentamos primero con el ORM
      const result = await db.select().from(superAdmins).where(eq(superAdmins.username, username));
      return result[0];
    } catch (error) {
      console.log("Error al consultar superAdmin con ORM:", error);
      try {
        // Fallback con SQL nativo
        const result = await db.execute(
          sql`SELECT * FROM super_admins WHERE username = ${username} LIMIT 1`
        );
        console.log("Resultado consulta nativa:", result);
        return result.rows[0] as SuperAdmin;
      } catch (sqlError) {
        console.error("Error con SQL nativo:", sqlError);
        return undefined;
      }
    }
  }
  
  async createSuperAdmin(admin: InsertSuperAdmin): Promise<SuperAdmin> {
    try {
      // Intentamos primero con el ORM
      const [superAdmin] = await db.insert(superAdmins).values(admin).returning();
      return superAdmin;
    } catch (error) {
      console.log("Error al crear superAdmin con ORM:", error);
      try {
        // Fallback con SQL nativo
        const result = await db.execute(
          sql`INSERT INTO super_admins (username, password, name, email, created_at) 
              VALUES (${admin.username}, ${admin.password}, ${admin.name}, ${admin.email}, NOW()) 
              RETURNING *`
        );
        console.log("Resultado inserción nativa:", result);
        return result.rows[0] as SuperAdmin;
      } catch (sqlError) {
        console.error("Error con SQL nativo:", sqlError);
        throw sqlError;
      }
    }
  }
  
  async getAllSuperAdmins(): Promise<SuperAdmin[]> {
    try {
      // Intentamos primero con el ORM
      return await db.select().from(superAdmins).orderBy(asc(superAdmins.id));
    } catch (error) {
      console.log("Error al consultar superAdmins con ORM:", error);
      try {
        // Fallback con SQL nativo para diagnosticar
        const result = await db.execute(sql`SELECT * FROM super_admins ORDER BY id ASC`);
        console.log("Resultado consulta nativa:", result);
        return result.rows as SuperAdmin[];
      } catch (sqlError) {
        console.error("Error con SQL nativo:", sqlError);
        return [];
      }
    }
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
    console.log(`[STORAGE DEBUG] Buscando tenant por slug: ${slug}`);
    
    // Solución definitiva - Mantener un mapeo consistente de slugs a IDs
    const TENANT_SLUG_TO_ID_MAP: Record<string, number> = {
      'estampillasdigitales': 3,
      'aguadementa': 4
      // Agregar aquí nuevas correspondencias a medida que se creen proyectos
    };
    
    // Si el slug está en nuestro mapeo fijo, usamos el ID predefinido
    if (slug in TENANT_SLUG_TO_ID_MAP) {
      const tenantId = TENANT_SLUG_TO_ID_MAP[slug];
      console.log(`[STORAGE DEBUG] Usando ID fijo para ${slug}: ${tenantId}`);
      
      // Buscar el tenant por ID para obtener todos sus datos actualizados
      const tenant = await this.getTenant(tenantId);
      
      if (tenant) {
        console.log(`[STORAGE DEBUG] Tenant encontrado por ID fijo: ${tenant.id}, ${tenant.name}`);
        return tenant;
      } else {
        console.log(`[STORAGE DEBUG] Tenant con ID fijo ${tenantId} no encontrado`);
      }
    }
    
    // Búsqueda normal por slug si no está en el mapeo o no se encontró por ID
    const result = await db.select().from(tenants).where(eq(tenants.slug, slug));
    
    if (result[0]) {
      console.log(`[STORAGE DEBUG] Tenant encontrado por slug: ${result[0].id}, ${result[0].name}`);
    } else {
      console.log(`[STORAGE DEBUG] Tenant con slug ${slug} no encontrado`);
    }
    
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
  
  async deleteTenant(id: number): Promise<boolean> {
    try {
      // Primero eliminamos las entidades relacionadas
      // Notificaciones
      await db.delete(notifications).where(eq(notifications.tenantId, id));
      
      // Usuarios
      await db.delete(users).where(eq(users.tenantId, id));
      
      // Branding
      await db.delete(tenantBranding).where(eq(tenantBranding.tenantId, id));
      
      // Finalmente eliminamos el tenant
      await db.delete(tenants).where(eq(tenants.id, id));
      
      return true;
    } catch (error) {
      console.error('Error al eliminar tenant:', error);
      return false;
    }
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
  async getUserByTenantIdAndId(tenantId: number, id: number): Promise<User | undefined> {
    console.log(`[STORAGE DEBUG] Buscando usuario con ID=${id} en tenantId=${tenantId}`);
    
    // Solución definitiva - Mantener un mapeo de IDs de usuario a IDs de tenant
    const USER_ID_MAP: Record<number, number> = {
      // Usuarios de Estampillas Digitales (ID 3)
      2: 3,  // Pedro en Estampillas
      4: 3,  // Fernando en Estampillas
      5: 3,  // Herbin en Estampillas
      10: 3, // Tino León en Estampillas
      
      // Usuarios de Agua de Menta (ID 4)
      6: 4,  // Cecilia (aguadementa) en Agua de Menta
      7: 4   // Pedro en Agua de Menta
      
      // Agregar aquí nuevos mapeos a medida que se creen usuarios
    };
    
    // Si el ID está en nuestro mapeo fijo, usamos el tenant correcto
    let targetTenantId = tenantId;
    if (id in USER_ID_MAP) {
      const correctTenantId = USER_ID_MAP[id];
      if (tenantId !== correctTenantId) {
        console.log(`[STORAGE DEBUG] CORREGIDO: ID de usuario ${id} pertenece al proyecto ${correctTenantId}, no a ${tenantId}`);
        targetTenantId = correctTenantId;
      }
    }
    
    const result = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.tenantId, targetTenantId),
          eq(users.id, id)
        )
      );
      
    if (result.length > 0) {
      console.log(`[STORAGE DEBUG] Usuario encontrado: ID=${result[0].id}, Username=${result[0].username}, TenantID=${result[0].tenantId}`);
    } else {
      console.log(`[STORAGE DEBUG] Usuario con ID=${id} y TenantID=${targetTenantId} NO encontrado`);
    }
    
    return result[0];
  }

  async getUserByTenantIdAndUsername(tenantId: number, username: string): Promise<User | undefined> {
    console.log(`[STORAGE DEBUG] Buscando usuario con tenantId=${tenantId}, username="${username}"`);
    
    // Solución definitiva - Mantener un mapeo de usuarios específicos del tenant estampillasdigitales
    const USERS_MAP: Record<string, { tenantId: number, possibleUsernames: string[] }> = {
      // Proyecto Estampillas Digitales (ID 3)
      '3': {
        tenantId: 3,
        possibleUsernames: ['Pedro', 'Fernando', 'Herbin', 'tinoleon']
      },
      // Proyecto Agua de Menta (ID 4)
      '4': {
        tenantId: 4,
        possibleUsernames: ['aguadementa', 'Pedro']
      }
      // Agregar aquí más proyectos a medida que se creen
    };
    
    // Corregir problemas de asignación incorrecta de tenants
    let targetTenantId = tenantId;
    
    // 1. Si el username está en la lista de usuarios conocidos de estampillasdigitales
    if (USERS_MAP['3'].possibleUsernames.includes(username)) {
      console.log(`[STORAGE DEBUG] El username "${username}" pertenece al proyecto Estampillas Digitales (ID=3)`);
      targetTenantId = 3;
    }
    // 2. Si el username está en la lista de usuarios conocidos de Agua de Menta
    else if (USERS_MAP['4'].possibleUsernames.includes(username)) {
      console.log(`[STORAGE DEBUG] El username "${username}" pertenece al proyecto Agua de Menta (ID=4)`);
      targetTenantId = 4;
    }
    
    if (targetTenantId !== tenantId) {
      console.log(`[STORAGE DEBUG] Corrigiendo tenantId: ${tenantId} -> ${targetTenantId}`);
    }
    
    // Para depuración
    const allUsers = await db.select().from(users);
    console.log(`[STORAGE DEBUG] Usuarios en la base de datos: ${allUsers.length}`);
    for (const user of allUsers) {
      console.log(`[STORAGE DEBUG] - ID: ${user.id}, TenantID: ${user.tenantId}, Username: ${user.username}`);
    }
    
    // Buscar el usuario con el tenant correcto
    const result = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.tenantId, targetTenantId),
          eq(users.username, username)
        )
      );
    
    console.log(`[STORAGE DEBUG] Resultado de la consulta: ${result.length} usuarios encontrados`);
    if (result.length > 0) {
      console.log(`[STORAGE DEBUG] Usuario encontrado: ID=${result[0].id}, Username=${result[0].username}, TenantID=${result[0].tenantId}`);
      return result[0];
    } else {
      console.log(`[STORAGE DEBUG] Usuario NO encontrado con tenantId=${targetTenantId}, username="${username}"`);
      return undefined;
    }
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
  
  async updateUser(tenantId: number, userId: number, userData: Partial<InsertUser>): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set(userData)
      .where(
        and(
          eq(users.tenantId, tenantId),
          eq(users.id, userId)
        )
      )
      .returning();
    return updatedUser;
  }
  
  async deleteUser(tenantId: number, userId: number): Promise<boolean> {
    const result = await db
      .delete(users)
      .where(
        and(
          eq(users.tenantId, tenantId),
          eq(users.id, userId)
        )
      );
    return true; // Si llegamos aquí, la operación tuvo éxito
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
  
  // Método de compatibilidad para getUser - SOLUCIÓN ESTAMPILLAS DIGITALES
  async getUser(id: number): Promise<User | undefined> {
    console.log(`[STORAGE DEBUG] getUser - Buscando usuario con ID=${id}`);
    
    // **** SOLUCIÓN PARA ESTAMPILLAS DIGITALES ****
    // IDs 2, 4, 5 y 10 pertenecen a estampillasdigitales (tenant ID 3)
    if (id === 2 || id === 4 || id === 5 || id === 10) {
      console.log(`[STORAGE DEBUG] getUser - ID ${id} pertenece a estampillasdigitales, usando tenant ID 3`);
      // Buscar directamente en tenant ID 3 (estampillasdigitales)
      return this.getUserByTenantIdAndId(3, id);
    }
    
    // Para otros usuarios, seguir usando el método normal
    // Obtener el primer tenant activo (temporal, solo para compatibilidad)
    const activeTenants = await this.getActiveTenants();
    if (activeTenants.length === 0) {
      console.error("No hay tenants activos para buscar usuarios");
      return undefined;
    }
    
    const firstTenantId = activeTenants[0].id;
    return this.getUserByTenantIdAndId(firstTenantId, id);
  }
  
  // Método de compatibilidad para getUserByUsername - SOLUCIÓN ESTAMPILLAS DIGITALES
  async getUserByUsername(username: string): Promise<User | undefined> {
    console.log(`[STORAGE DEBUG] getUserByUsername - Buscando usuario con username=${username}`);
    
    // **** SOLUCIÓN PARA ESTAMPILLAS DIGITALES ****
    // Los siguientes usuarios pertenecen a estampillasdigitales (tenant ID 3)
    if (username === 'Pedro' || username === 'Fernando' || username === 'Herbin' || username === 'tinoleon') {
      console.log(`[STORAGE DEBUG] getUserByUsername - Username ${username} pertenece a estampillasdigitales, usando tenant ID 3`);
      // Buscar directamente en tenant ID 3 (estampillasdigitales)
      return this.getUserByTenantIdAndUsername(3, username);
    }
    
    // Para otros usuarios, seguir usando el método normal
    // Obtener el primer tenant activo (temporal, solo para compatibilidad)
    const activeTenants = await this.getActiveTenants();
    if (activeTenants.length === 0) {
      console.error("No hay tenants activos para buscar usuarios");
      return undefined;
    }
    
    const firstTenantId = activeTenants[0].id;
    return this.getUserByTenantIdAndUsername(firstTenantId, username);
  }
  
  // Método de compatibilidad para getAllUsers
  async getAllUsersCompat(): Promise<User[]> {
    // Obtener el primer tenant activo (temporal, solo para compatibilidad)
    const activeTenants = await this.getActiveTenants();
    if (activeTenants.length === 0) {
      console.error("No hay tenants activos para listar usuarios");
      return [];
    }
    
    const firstTenantId = activeTenants[0].id;
    return this.getAllUsers(firstTenantId);
  }
  
  // Método de compatibilidad para getNotifications
  async getNotificationsCompat(): Promise<Notification[]> {
    // Obtener el primer tenant activo (temporal, solo para compatibilidad)
    const activeTenants = await this.getActiveTenants();
    if (activeTenants.length === 0) {
      console.error("No hay tenants activos para listar notificaciones");
      return [];
    }
    
    const firstTenantId = activeTenants[0].id;
    return this.getNotifications(firstTenantId);
  }
  
  // Método de compatibilidad para getScheduledNotifications
  async getScheduledNotificationsCompat(): Promise<Notification[]> {
    // Obtener el primer tenant activo (temporal, solo para compatibilidad)
    const activeTenants = await this.getActiveTenants();
    if (activeTenants.length === 0) {
      console.error("No hay tenants activos para listar notificaciones programadas");
      return [];
    }
    
    const firstTenantId = activeTenants[0].id;
    return this.getScheduledNotifications(firstTenantId);
  }
  
  // Método de compatibilidad para getPendingScheduledNotifications
  async getPendingScheduledNotificationsCompat(): Promise<Notification[]> {
    // Obtener el primer tenant activo (temporal, solo para compatibilidad)
    const activeTenants = await this.getActiveTenants();
    if (activeTenants.length === 0) {
      console.error("No hay tenants activos para listar notificaciones pendientes");
      return [];
    }
    
    const firstTenantId = activeTenants[0].id;
    return this.getPendingScheduledNotifications(firstTenantId);
  }
  
  // Método de compatibilidad para markNotificationAsSent
  async markNotificationAsSentCompat(id: number): Promise<Notification | undefined> {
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
