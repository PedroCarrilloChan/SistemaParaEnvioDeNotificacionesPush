import { pgTable, text, serial, timestamp, boolean, integer, primaryKey, foreignKey, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Tabla de tenants (clientes)
export const tenants = pgTable("tenants", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(), // Identificador único para la URL
  notificationApiId: text("notification_api_id"), // ID opcional para la API de notificaciones externas
  smartPassesApiKey: text("smartpasses_api_key"), // API Key para SmartPasses
  smartPassesProgramId: text("smartpasses_program_id"), // ID del programa en SmartPasses
  webchatScript: text("webchat_script"), // Script de webchat para la página de login
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Tabla de configuración de branding
export const tenantBranding = pgTable("tenant_branding", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  primaryColor: text("primary_color").default("#0F172A").notNull(), // Color primario para el tema
  logoUrl: text("logo_url"), // URL al logo personalizado
  companyName: text("company_name").notNull(), // Nombre de la empresa para mostrar en la UI
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Tabla de superadministradores del sistema SaaS
export const superAdmins = pgTable("super_admins", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Configuración de la tabla de usuarios

// Extendemos la tabla de usuarios con referencia al tenant
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  username: text("username").notNull(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => {
  return {
    // Índice único compuesto para asegurar que los nombres de usuario son únicos dentro de un tenant
    tenantUserUniq: unique("tenant_username_unique").on(table.tenantId, table.username)
  };
});

// Extendemos la tabla de notificaciones con referencia al tenant
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  scheduledFor: timestamp("scheduled_for"),
  timeZone: text("time_zone"),  // Zona horaria para ajustar la hora programada
  isScheduled: boolean("is_scheduled").default(false).notNull(),
  sent: boolean("sent").default(false).notNull(),
  sentAt: timestamp("sent_at"),  // Añadimos cuando fue enviada la notificación
});

// Esquemas para inserción

export const insertTenantSchema = createInsertSchema(tenants)
  .pick({
    name: true,
    slug: true,
    notificationApiId: true,
    smartPassesApiKey: true,
    smartPassesProgramId: true,
    webchatScript: true,
    active: true,
  })
  .extend({
    name: z.string()
      .min(2, "El nombre del negocio debe tener al menos 2 caracteres"),
    slug: z.string()
      .min(3, "El identificador debe tener al menos 3 caracteres")
      .max(30, "El identificador no puede exceder los 30 caracteres")
      .regex(/^[a-z0-9-]+$/, "El identificador solo puede contener letras minúsculas, números y guiones"),
    notificationApiId: z.string().optional(),
    smartPassesApiKey: z.string().optional(),
    smartPassesProgramId: z.string().optional(),
    webchatScript: z.string().optional(),
  });

export const insertTenantBrandingSchema = createInsertSchema(tenantBranding)
  .pick({
    tenantId: true,
    primaryColor: true,
    logoUrl: true,
    companyName: true,
  })
  .extend({
    primaryColor: z.string()
      .regex(/^#[0-9A-Fa-f]{6}$/, "El color debe estar en formato hexadecimal (ej: #0F172A)"),
    logoUrl: z.string().url("Debe ser una URL válida").optional(),
    companyName: z.string()
      .min(2, "El nombre de la empresa debe tener al menos 2 caracteres"),
  });

export const insertSuperAdminSchema = createInsertSchema(superAdmins)
  .pick({
    username: true,
    password: true,
    name: true,
    email: true,
  })
  .extend({
    username: z.string()
      .min(3, "El nombre de usuario debe tener al menos 3 caracteres")
      .max(30, "El nombre de usuario no puede exceder los 30 caracteres")
      .regex(/^[a-zA-Z0-9_]+$/, "El nombre de usuario solo puede contener letras, números y guiones bajos"),
    password: z.string()
      .min(6, "La contraseña debe tener al menos 6 caracteres"),
    name: z.string()
      .min(2, "El nombre debe tener al menos 2 caracteres"),
    email: z.string()
      .email("Debe ser un correo electrónico válido"),
  });

export const insertUserSchema = createInsertSchema(users)
  .pick({
    tenantId: true,
    username: true,
    password: true,
    name: true,
    role: true,
  })
  .extend({
    // Asegurarnos que tenantId es un número requerido
    tenantId: z.number({
      required_error: "El ID del proyecto es requerido",
      invalid_type_error: "El ID del proyecto debe ser un número",
    }),
    username: z.string()
      .min(3, "El nombre de usuario debe tener al menos 3 caracteres")
      .max(30, "El nombre de usuario no puede exceder los 30 caracteres")
      .regex(/^[a-zA-Z0-9_]+$/, "El nombre de usuario solo puede contener letras, números y guiones bajos"),
    password: z.string()
      .min(6, "La contraseña debe tener al menos 6 caracteres"),
    name: z.string()
      .min(2, "El nombre debe tener al menos 2 caracteres"),
    role: z.enum(["user", "admin"]).default("user"),
  });

export const notificationSchema = createInsertSchema(notifications)
  .pick({
    tenantId: true,
    message: true,
  })
  .extend({
    message: z.string()
      .min(1, "El mensaje es obligatorio")
      .max(120, "El mensaje debe tener 120 caracteres o menos"),
    scheduledFor: z.date().optional(),
    timeZone: z.string().optional(),  // Zona horaria opcional
    isScheduled: z.boolean().optional().default(false)
  });

// Definición de tipos para usar en la aplicación
export type InsertTenant = z.infer<typeof insertTenantSchema>;
export type Tenant = typeof tenants.$inferSelect;

export type InsertTenantBranding = z.infer<typeof insertTenantBrandingSchema>;
export type TenantBranding = typeof tenantBranding.$inferSelect;

export type InsertSuperAdmin = z.infer<typeof insertSuperAdminSchema>;
export type SuperAdmin = typeof superAdmins.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertNotification = z.infer<typeof notificationSchema>;
export type Notification = typeof notifications.$inferSelect;
