import { apiRequest } from "./queryClient";

// URL y token para el API de iMexico
const SMARTPASS_API_URL = "https://pass.smartpasses.io/api/v1/loyalty/programs/5141195649187840/broadcast";
const SMARTPASS_API_TOKEN = "qfoeaDWFgFJIAHhJYNIWSrqBsFefrLSOaOmVfOdXvKFZYTgNBvaYvnaCymVhSmvM";

interface NotificationData {
  message: string;
  isScheduled?: boolean;
  scheduledFor?: Date | string;
  timeZone?: string;  // Añadimos zona horaria
  tenantId?: number;  // Añadimos ID del tenant
}

export async function sendNotification(data: NotificationData) {
  if (data.isScheduled && data.scheduledFor) {
    // Si es programado, usamos nuestro endpoint interno
    try {
      const response = await apiRequest("POST", "/api/notifications", data);
      
      // Verificamos si la respuesta está vacía
      const text = await response.text();
      if (!text || text.trim() === '') {
        console.warn("Respuesta vacía del servidor para notificación programada");
        return { success: true, message: "Notificación programada correctamente" };
      }
      
      // Intentamos parsear el JSON
      try {
        return JSON.parse(text);
      } catch (jsonError) {
        console.error("Error al parsear respuesta JSON:", jsonError);
        if (response.ok) {
          // Si la respuesta es OK pero no es JSON válido, retornamos éxito
          return { success: true, message: "Notificación programada correctamente" };
        } else {
          throw new Error("Formato de respuesta inválido del servidor");
        }
      }
    } catch (error: any) {
      console.error("Error al programar notificación:", error);
      // Mejorar el mensaje de error para el usuario final
      const message = error.message || "Error al programar la notificación";
      throw new Error(`No se pudo programar: ${message}`);
    }
  } else {
    // Si es inmediato, usamos el endpoint interno para el tenant o API SmartPass según corresponda
    if (data.tenantId) {
      try {
        // Si hay un tenantId, usamos la API interna
        const response = await apiRequest("POST", "/api/notifications", data);
        
        // Procesamos la respuesta
        const text = await response.text();
        if (!text || text.trim() === '') {
          return { success: true, message: "Notificación enviada correctamente" };
        }
        
        try {
          return JSON.parse(text);
        } catch (jsonError) {
          if (response.ok) {
            return { success: true, message: "Notificación enviada correctamente" };
          } else {
            throw new Error("Formato de respuesta inválido del servidor");
          }
        }
      } catch (error: any) {
        console.error("Error al enviar notificación:", error);
        throw new Error(`No se pudo enviar: ${error.message || "Error desconocido"}`);
      }
    } else {
      // Sin tenantId, usamos la API SmartPass directamente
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
      
        // Verificamos primero si la respuesta está vacía
        const text = await response.text();
        
        if (!response.ok) {
          // Para respuestas de error
          try {
            // Intentamos parsear como JSON si hay contenido
            if (text && text.trim() !== '') {
              const errorData = JSON.parse(text);
              throw new Error(`Error enviando notificación: ${response.status} ${errorData.message || response.statusText}`);
            } else {
              // Si no hay contenido, usamos el código de estado
              throw new Error(`Error enviando notificación: ${response.status} ${response.statusText || 'Error desconocido'}`);
            }
          } catch (jsonError) {
            // Si no podemos parsear el JSON, usamos el texto tal cual
            throw new Error(`Error enviando notificación: ${response.status} ${text || response.statusText || 'Error desconocido'}`);
          }
        }
        
        // Para respuestas exitosas
        if (!text || text.trim() === '') {
          console.warn("Respuesta vacía pero exitosa del servidor");
          return { success: true, message: "Notificación enviada correctamente" };
        }
        
        // Intentamos parsear el JSON de respuesta exitosa
        try {
          return JSON.parse(text);
        } catch (jsonError) {
          console.warn("Respuesta no-JSON del servidor:", text);
          return { success: true, message: "Notificación enviada correctamente" };
        }
      } catch (error: any) {
        console.error("Error al enviar notificación:", error);
        // Mejorar el mensaje para el usuario final
        throw new Error(error.message || "No se pudo enviar la notificación. Por favor intenta de nuevo.");
      }
    }
  }
}

export async function getScheduledNotifications() {
  const response = await apiRequest("GET", "/api/notifications/scheduled");
  return response.json();
}

export async function getAllNotifications() {
  const response = await apiRequest("GET", "/api/notifications");
  return response.json();
}
