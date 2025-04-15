import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  scheduledFor: timestamp("scheduled_for"),
  isScheduled: boolean("is_scheduled").default(false).notNull(),
  sent: boolean("sent").default(false).notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const notificationSchema = createInsertSchema(notifications)
  .pick({
    message: true,
  })
  .extend({
    message: z.string()
      .min(1, "Message is required")
      .max(120, "Message must be 120 characters or less"),
    scheduledFor: z.date().optional(),
    isScheduled: z.boolean().optional().default(false)
  });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertNotification = z.infer<typeof notificationSchema>;
export type Notification = typeof notifications.$inferSelect;
