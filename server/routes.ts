import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { notificationSchema } from "@shared/schema";
import { z } from "zod";

// Helper function to check scheduler every minute
function setupScheduler() {
  setInterval(async () => {
    try {
      // Get all pending scheduled notifications
      const pendingNotifications = await storage.getPendingScheduledNotifications();
      
      for (const notification of pendingNotifications) {
        // In a real application, this would send the notification to subscribers
        // through a push notification service
        
        // Mark the notification as sent
        await storage.markNotificationAsSent(notification.id);
        console.log(`Sent scheduled notification: ${notification.id}`);
      }
    } catch (error) {
      console.error("Error processing scheduled notifications:", error);
    }
  }, 60000); // Check every minute
}

export async function registerRoutes(app: Express): Promise<Server> {
  // API endpoint for sending or scheduling notifications
  app.post("/api/notifications", async (req, res) => {
    try {
      const { message, isScheduled, scheduledFor } = req.body;
      
      // Validate input
      const result = notificationSchema.safeParse({
        message,
        isScheduled: isScheduled || false,
        scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined
      });
      
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid input", 
          errors: result.error.errors 
        });
      }
      
      // If it's scheduled, validate the date is in the future
      if (result.data.isScheduled && result.data.scheduledFor) {
        const scheduledDate = result.data.scheduledFor;
        const now = new Date();
        
        if (scheduledDate <= now) {
          return res.status(400).json({ 
            message: "Scheduled time must be in the future" 
          });
        }
      }
      
      // In a real application, this would send the notification to subscribers
      // through a push notification service if not scheduled
      
      // Create the notification in storage
      const notification = await storage.createNotification(result.data);
      
      const responseMessage = result.data.isScheduled 
        ? "Notification scheduled successfully" 
        : "Notification sent successfully";
      
      return res.status(200).json({ 
        success: true, 
        notification,
        message: responseMessage
      });
    } catch (error) {
      console.error("Error with notification:", error);
      return res.status(500).json({ 
        message: "Failed to process notification" 
      });
    }
  });
  
  // API endpoint to get scheduled notifications
  app.get("/api/notifications/scheduled", async (req, res) => {
    try {
      const notifications = await storage.getScheduledNotifications();
      return res.status(200).json(notifications);
    } catch (error) {
      console.error("Error getting scheduled notifications:", error);
      return res.status(500).json({ 
        message: "Failed to get scheduled notifications" 
      });
    }
  });

  const httpServer = createServer(app);
  
  // Set up scheduler for scheduled notifications
  setupScheduler();
  
  return httpServer;
}
