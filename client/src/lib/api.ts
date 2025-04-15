import { apiRequest } from "./queryClient";

interface NotificationData {
  message: string;
  isScheduled?: boolean;
  scheduledFor?: Date | string;
}

export async function sendNotification(data: NotificationData) {
  const response = await apiRequest("POST", "/api/notifications", data);
  return response.json();
}

export async function getScheduledNotifications() {
  const response = await apiRequest("GET", "/api/notifications/scheduled");
  return response.json();
}
