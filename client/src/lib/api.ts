import { apiRequest } from "./queryClient";

// URL y token para el API de iMexico
const SMARTPASS_API_URL = "https://pass.smartpasses.io/api/v1/loyalty/programs/5141195649187840/broadcast";
const SMARTPASS_API_TOKEN = "qfoeaDWFgFJIAHhJYNIWSrqBsFefrLSOaOmVfOdXvKFZYTgNBvaYvnaCymVhSmvM";

interface NotificationData {
  message: string;
  isScheduled?: boolean;
  scheduledFor?: Date | string;
  timeZone?: string;  // Añadimos zona horaria
}

export async function sendNotification(data: NotificationData) {
  if (data.isScheduled && data.scheduledFor) {
    // Si es programado, usamos nuestro endpoint interno
    const response = await apiRequest("POST", "/api/notifications", data);
    return response.json();
  } else {
    // Si es inmediato, usamos directamente la API de SmartPass
    try {
      const response = await fetch(SMARTPASS_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": SMARTPASS_API_TOKEN
        },
        body: JSON.stringify({
          message: data.message
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Error enviando notificación: ${response.status} ${errorData.message || response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error("Error al enviar notificación:", error);
      throw error;
    }
  }
}

export async function getScheduledNotifications() {
  const response = await apiRequest("GET", "/api/notifications/scheduled");
  return response.json();
}
