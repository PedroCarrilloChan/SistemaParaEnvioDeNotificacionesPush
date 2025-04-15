import React, { useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Calendar, AlarmClock, Clock3, XCircle, ArrowLeftCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getAllNotifications } from "@/lib/api";
import { Link } from "wouter";

type NotificationStatus = "sent" | "scheduled" | "pending" | "failed";

interface Notification {
  id: number;
  message: string;
  isScheduled: boolean;
  scheduledFor?: string;
  sent: boolean;
  createdAt: string;
  timeZone?: string;
}

export default function History() {
  const [activeTab, setActiveTab] = useState<"immediate" | "scheduled">("immediate");

  // Fetch all notifications
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['/api/notifications'],
    queryFn: getAllNotifications
  });

  // Filter notifications based on tab
  const immediateNotifications = Array.isArray(notifications) 
    ? notifications.filter((notification: Notification) => !notification.isScheduled) 
    : [];

  const scheduledNotifications = Array.isArray(notifications) 
    ? notifications.filter((notification: Notification) => notification.isScheduled) 
    : [];

  // Function to determine status of notification
  const getStatus = (notification: Notification): NotificationStatus => {
    if (notification.sent) {
      return "sent";
    }
    
    if (notification.isScheduled) {
      const scheduleDate = notification.scheduledFor 
        ? new Date(notification.scheduledFor) 
        : null;
      
      if (!scheduleDate) return "failed";
      
      if (scheduleDate > new Date()) {
        return "scheduled";
      } else {
        return "pending";
      }
    }
    
    return "failed";
  };

  // Function to format date in Spanish
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return format(date, "PPpp", { locale: es });
  };

  // Status badge component
  const StatusBadge = ({ status }: { status: NotificationStatus }) => {
    const statusConfig = {
      sent: {
        icon: <CheckCircle2 className="h-3.5 w-3.5 mr-1" />,
        text: "Enviado",
        className: "status-sent"
      },
      scheduled: {
        icon: <Calendar className="h-3.5 w-3.5 mr-1" />,
        text: "Programado",
        className: "status-scheduled"
      },
      pending: {
        icon: <Clock className="h-3.5 w-3.5 mr-1" />,
        text: "Pendiente",
        className: "status-pending"
      },
      failed: {
        icon: <XCircle className="h-3.5 w-3.5 mr-1" />,
        text: "Fallido",
        className: "status-failed"
      }
    };

    const config = statusConfig[status];

    return (
      <span className={`status-badge ${config.className}`}>
        {config.icon}
        {config.text}
      </span>
    );
  };

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-6 bg-pattern">
      {/* Header */}
      <div className="w-full fixed top-0 left-0 nav-header py-3 px-6 shadow-md flex items-center justify-between z-10">
        <div className="flex items-center">
          <img 
            src="https://imexicorealestate.s3.us-east-2.amazonaws.com/Untitled+design+(5).png" 
            alt="iMexico Real Estate" 
            className="h-8"
            style={{ filter: "drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2))" }}
          />
          <h2 className="ml-4 text-lg font-semibold hidden md:block">Portal de Notificaciones</h2>
        </div>
        <div className="flex items-center space-x-4">
          <Link 
            href="/" 
            className="flex items-center text-white hover:text-red-200 transition-colors px-3 py-1.5 rounded-md bg-red-500/20 backdrop-blur-sm"
          >
            <ArrowLeftCircle className="h-4 w-4 mr-2" />
            <span>Regresar</span>
          </Link>
          <div className="text-sm text-white/80">
            Panel de Administración
          </div>
        </div>
      </div>

      <div className="max-w-5xl w-full mx-auto mt-24">
        <div className="main-container-glass p-6 md:p-8 rounded-lg">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-brand mb-2">Historial de Notificaciones</h1>
              <p className="text-gray-600">
                Consulta el historial de notificaciones enviadas y programadas
              </p>
            </div>
            <div className="mt-4 md:mt-0">
              <Link href="/" className="btn-primary py-2 px-4 rounded-md flex items-center">
                <Clock3 className="h-4 w-4 mr-2" />
                Nueva Notificación
              </Link>
            </div>
          </div>

          <Tabs defaultValue="immediate" className="w-full" onValueChange={(value) => setActiveTab(value as any)}>
            <TabsList className="history-tabs mb-6 w-full grid grid-cols-2">
              <TabsTrigger value="immediate" className="py-2">
                Inmediatas
              </TabsTrigger>
              <TabsTrigger value="scheduled" className="py-2">
                Programadas
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="immediate">
              {isLoading ? (
                <div className="text-center py-8 text-gray-500">Cargando notificaciones...</div>
              ) : immediateNotifications.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No hay notificaciones inmediatas en el historial
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>Mensaje</th>
                        <th>Fecha de Envío</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {immediateNotifications.map((notification: Notification) => {
                        const status = getStatus(notification);
                        return (
                          <tr key={notification.id}>
                            <td className="max-w-xs truncate">{notification.message}</td>
                            <td>{notification.createdAt ? formatDate(notification.createdAt) : "N/A"}</td>
                            <td><StatusBadge status={status} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="scheduled">
              {isLoading ? (
                <div className="text-center py-8 text-gray-500">Cargando notificaciones...</div>
              ) : scheduledNotifications.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No hay notificaciones programadas en el historial
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>Mensaje</th>
                        <th>Fecha de Programación</th>
                        <th>Programado Para</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scheduledNotifications.map((notification: Notification) => {
                        const status = getStatus(notification);
                        return (
                          <tr key={notification.id}>
                            <td className="max-w-xs truncate">{notification.message}</td>
                            <td>{notification.createdAt ? formatDate(notification.createdAt) : "N/A"}</td>
                            <td>
                              {notification.scheduledFor ? (
                                <div className="flex items-center">
                                  <AlarmClock className="h-4 w-4 mr-1 text-blue-500" />
                                  {formatDate(notification.scheduledFor)}
                                </div>
                              ) : "N/A"}
                            </td>
                            <td><StatusBadge status={status} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}