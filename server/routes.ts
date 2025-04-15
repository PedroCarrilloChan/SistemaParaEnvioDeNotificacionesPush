import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
  // API endpoint for sending notifications
  app.post("/api/notifications", async (req, res) => {
    try {
      const { message } = req.body;
      
      if (!message || typeof message !== "string") {
        return res.status(400).json({ message: "Message is required" });
      }
      
      if (message.length > 120) {
        return res.status(400).json({ 
          message: "Message must be 120 characters or less" 
        });
      }
      
      // In a real application, this would send the notification to subscribers
      // through a push notification service
      
      // For now, we'll just store the notification in our memory storage
      const notification = await storage.createNotification({ message });
      
      return res.status(200).json({ 
        success: true, 
        notification,
        message: "Notification sent successfully" 
      });
    } catch (error) {
      console.error("Error sending notification:", error);
      return res.status(500).json({ 
        message: "Failed to send notification" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
