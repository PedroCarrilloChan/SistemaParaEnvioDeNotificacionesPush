import { apiRequest } from "./queryClient";

export async function sendNotification(data: { message: string }) {
  const response = await apiRequest("POST", "/api/notifications", data);
  return response.json();
}
