import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  scheduledFor: timestamp("scheduled_for"),
  timeZone: text("time_zone"),  // Zona horaria para ajustar la hora programada
  isScheduled: boolean("is_scheduled").default(false).notNull(),
  sent: boolean("sent").default(false).notNull(),
  sentAt: timestamp("sent_at"),  // Añadimos cuando fue enviada la notificación
});

export const insertUserSchema = createInsertSchema(users)
  .pick({
    username: true,
    password: true,
    name: true,
    role: true,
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
    role: z.enum(["user", "admin"]).default("user"),
  });

export const notificationSchema = createInsertSchema(notifications)
  .pick({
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

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertNotification = z.infer<typeof notificationSchema>;
export type Notification = typeof notifications.$inferSelect;
