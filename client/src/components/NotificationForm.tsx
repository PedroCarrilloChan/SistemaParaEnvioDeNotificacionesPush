import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage,
  FormDescription
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { sendNotification } from "@/lib/api";
import { 
  AlertCircle,
  BellIcon, 
  CheckCircle,
  Clock, 
  CalendarIcon,
  Home,
  Loader2,
  SendIcon 
} from "lucide-react";
import { notificationSchema } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";
import { SuccessModal } from "./SuccessModal";
import { WebchatScript } from "./WebchatScript";
import { z } from "zod";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

import { format } from "date-fns";
import { es } from "date-fns/locale";

// Extended schema for the form
const formSchema = z.object({
  message: z.string()
    .min(1, "El mensaje es obligatorio")
    .max(120, "El mensaje debe tener 120 caracteres o menos"),
  isScheduled: z.boolean().default(false),
  scheduledFor: z.date().optional(),
  scheduledTime: z.string().optional(),
  timeZone: z.string().optional(), // Zona horaria para ajustes
});

type FormValues = z.infer<typeof formSchema>;

interface NotificationFormProps {
  tenantId?: number;
  tenantSlug?: string;
}

export function NotificationForm({ tenantId, tenantSlug }: NotificationFormProps) {
  // Estado para almacenar información del tenant si se proporciona slug
  const [loadedTenantId, setLoadedTenantId] = useState<number | undefined>(tenantId);
  const [tenantInfo, setTenantInfo] = useState<{
    id: number,
    name: string,
    slug: string,
    webchatScript?: string,
    branding?: {
      logoUrl?: string,
      primaryColor?: string
    }
  } | null>(null);
  
  // Cargar información del tenant si se proporciona el slug pero no el ID
  useEffect(() => {
    if (tenantSlug) {
      const fetchTenantInfo = async () => {
        try {
          const response = await fetch(`/api/tenants/${tenantSlug}/status`);
          if (response.ok) {
            const data = await response.json();
            if (data.success && data.tenant) {
              setLoadedTenantId(data.tenant.id);
              setTenantInfo({
                id: data.tenant.id,
                name: data.tenant.name,
                slug: data.tenant.slug,
                webchatScript: data.tenant.webchatScript,
                branding: data.tenant.branding
              });
            }
          }
        } catch (error) {
          console.error("Error fetching tenant info:", error);
        }
      };
      
      fetchTenantInfo();
    }
  }, [tenantSlug, tenantId]);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState("immediate");
  const [scheduledDateTime, setScheduledDateTime] = useState<Date | undefined>();
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState<'pending' | 'success' | 'error'>('pending');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const MAX_CHARS = 120;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      message: "",
      isScheduled: false,
    },
  });

  const message = form.watch("message");
  const charCount = message.length;
  const isWarning = charCount > 100;
  
  const mutation = useMutation({
    mutationFn: sendNotification,
    onSuccess: () => {
      setNotificationStatus('success');
      
      // Invalidar el caché para que se actualice la vista de historial
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      
      // Si es una notificación inmediata, mostrar el diálogo de estado
      if (!form.getValues().isScheduled) {
        setTimeout(() => {
          setStatusDialogOpen(false);
          setShowModal(true);
        }, 1500); // Dar tiempo para ver la animación de éxito
      } else {
        // Si es programada, cerrar el diálogo de estado y mostrar el modal de éxito
        setStatusDialogOpen(false);
        setShowModal(true);
      }
    },
    onError: (error: any) => {
      console.error("Error detallado:", error);
      setNotificationStatus('error');
      
      // Mejorar el mensaje de error para mostrar al usuario
      let errorMsg = "Error al enviar la notificación";
      
      if (error.message) {
        if (error.message.includes("json") || error.message.includes("JSON")) {
          // Error específico de parseo JSON
          errorMsg = "Error al procesar la respuesta del servidor. Intenta de nuevo.";
        } else if (error.message.includes("network") || error.message.includes("Failed to fetch")) {
          // Error de red
          errorMsg = "Error de conexión. Verifica tu conexión a internet e intenta de nuevo.";
        } else {
          // Usar el mensaje de error original si no es un caso especial
          errorMsg = error.message;
        }
      }
      
      setErrorMessage(errorMsg);
    }
  });

  // Función para validar los datos del formulario
  function validateFormData(data: FormValues): { valid: boolean, scheduledFor?: Date } {
    let scheduledFor: Date | undefined;
    
    // Si es una notificación programada, validar que la fecha y hora estén presentes
    if (data.isScheduled) {
      if (!data.scheduledFor) {
        form.setError("scheduledFor", { 
          type: "required", 
          message: "Debes seleccionar una fecha" 
        });
        return { valid: false };
      }
      
      if (!data.scheduledTime) {
        form.setError("scheduledTime", { 
          type: "required", 
          message: "Debes seleccionar una hora" 
        });
        return { valid: false };
      }
      
      // Combinar fecha y hora
      const [hours, minutes] = data.scheduledTime.split(':').map(Number);
      scheduledFor = new Date(data.scheduledFor);
      scheduledFor.setHours(hours, minutes);
      
      // Validar que la fecha/hora combinada sea en el futuro
      if (scheduledFor <= new Date()) {
        form.setError("scheduledTime", { 
          type: "validate", 
          message: "La fecha y hora de programación debe ser en el futuro" 
        });
        return { valid: false };
      }
      
      setScheduledDateTime(scheduledFor);
    }
    
    return { valid: true, scheduledFor };
  }
  
  // Función para enviar la notificación
  function sendNotificationData(scheduledFor?: Date) {
    // Capturar la zona horaria local del navegador
    const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    
    // Mostrar el diálogo de estado
    setNotificationStatus('pending');
    setStatusDialogOpen(true);
    
    // Usar el tenantId cargado si está disponible, o el pasado como prop
    const effectiveTenantId = loadedTenantId || tenantId;
    
    // Obtener los valores del formulario
    const formValues = form.getValues();
    
    // Mutar con todos los datos, incluyendo la zona horaria y el tenantId si existe
    mutation.mutate({
      message: formValues.message,
      isScheduled: formValues.isScheduled,
      scheduledFor: scheduledFor,
      timeZone: localTimeZone,
      tenantId: effectiveTenantId
    });
  }

  // Función para manejar el envío del formulario
  function onSubmit(data: FormValues) {
    // Validar los datos del formulario
    const { valid, scheduledFor } = validateFormData(data);
    
    if (!valid) return;
    
    // Mostrar diálogo de confirmación
    setConfirmDialogOpen(true);
    
    // La función sendNotificationData se llamará desde el diálogo de confirmación
  }

  function closeModal() {
    setShowModal(false);
    form.reset();
  }
  
  // Handle tab changes
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    form.setValue("isScheduled", value === "scheduled");
    if (value === "immediate") {
      form.setValue("scheduledFor", undefined);
      form.setValue("scheduledTime", undefined);
    }
  };

  return (
    <>
      {/* Incluir el script de webchat si está disponible */}
      {tenantInfo?.webchatScript && (
        <WebchatScript scriptContent={tenantInfo.webchatScript} />
      )}
      
      <Tabs 
        defaultValue="immediate" 
        value={activeTab} 
        onValueChange={handleTabChange}
        className="w-full"
      >
        <TabsList className="grid grid-cols-2 mb-6">
          <TabsTrigger value="immediate" className="flex items-center gap-2">
            <SendIcon className="h-4 w-4" />
            Enviar Ahora
          </TabsTrigger>
          <TabsTrigger value="scheduled" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Programar
          </TabsTrigger>
        </TabsList>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="text-left">
            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem className="mb-6">
                  <FormLabel>Mensaje de Notificación</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Textarea
                        placeholder="Escribe el mensaje de la notificación aquí..."
                        rows={4}
                        maxLength={MAX_CHARS}
                        className="block w-full p-4 border border-gray-300 rounded-lg bg-white/90 text-gray-900 text-sm focus:ring-primary focus:border-primary resize-none"
                        {...field}
                      />
                      <div className={`absolute bottom-3 right-3 text-xs ${isWarning ? 'text-red-500 font-bold' : 'text-gray-500'}`}>
                        <span>{charCount}</span>/<span>{MAX_CHARS}</span>
                      </div>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <TabsContent value="scheduled" className="mt-0 mb-6">
              <Card className="p-4 card-glass">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Date picker */}
                    <FormField
                      control={form.control}
                      name="scheduledFor"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Fecha</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  className={`w-full pl-3 text-left font-normal transition-all ${!field.value ? "text-muted-foreground" : ""}`}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP", { locale: es })
                                  ) : (
                                    <span>Selecciona una fecha</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 bg-white" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) => date < new Date()}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    {/* Time picker */}
                    <FormField
                      control={form.control}
                      name="scheduledTime"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Hora</FormLabel>
                          <FormControl>
                            <input
                              type="time"
                              className="flex h-10 w-full rounded-md border border-gray-300 bg-white/90 px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormDescription className="text-xs text-gray-500 mt-2">
                    Las notificaciones programadas se enviarán automáticamente en la fecha y hora seleccionadas.
                  </FormDescription>
                </div>
              </Card>
            </TabsContent>



            <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-lg mb-6 card-glass">
              <div className="flex items-center w-full sm:w-auto mb-3 sm:mb-0">
                <BellIcon className="text-primary mr-3 h-5 w-5 flex-shrink-0" />
                <div className="flex-grow">
                  <h3 className="text-sm font-medium text-gray-900">Vista Previa</h3>
                  <p className="text-sm text-gray-600 italic break-words max-w-full sm:max-w-xs md:max-w-sm">
                    {message ? message : "Tu mensaje aparecerá aquí..."}
                  </p>
                </div>
              </div>
              <div className="flex-shrink-0 w-full sm:w-auto text-right mt-1 sm:mt-0">
                <span className="text-xs bg-gray-200 px-2 py-1 rounded-full text-gray-700">Mobile</span>
              </div>
            </Card>

            <div className="text-center">
              <Button 
                type="submit" 
                className="w-full sm:w-auto bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-medium py-4 md:py-6 px-4 md:px-8 rounded-lg shadow-lg transition-all duration-300 btn-primary"
                disabled={mutation.isPending}
              >
                {activeTab === "immediate" ? (
                  <>
                    <SendIcon className="h-4 w-4 mr-2" />
                    <span className="text-sm md:text-base">{mutation.isPending ? "Enviando..." : "Enviar Notificación"}</span>
                  </>
                ) : (
                  <>
                    <Clock className="h-4 w-4 mr-2" />
                    <span className="text-sm md:text-base">{mutation.isPending ? "Programando..." : "Programar Notificación"}</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </Tabs>

      {/* Modal de éxito (existente) */}
      <SuccessModal 
        open={showModal} 
        onClose={closeModal} 
        isScheduled={form.getValues().isScheduled}
        scheduledFor={scheduledDateTime}
      />

      {/* Diálogo de confirmación */}
      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent className="sm:max-w-md bg-white text-black border border-smartpasses-blue/20 shadow-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-smartpasses-blue">
              Confirmar envío
            </DialogTitle>
            <DialogDescription className="text-gray-700 mt-2">
              ¿Estás seguro de que deseas enviar esta notificación ahora?
              No podrá ser cancelada una vez enviada.
            </DialogDescription>
          </DialogHeader>
          
          <div className="text-sm rounded-lg bg-blue-50 p-4 my-4 border border-blue-200">
            <p className="font-medium mb-1 text-smartpasses-blue">Vista previa del mensaje:</p>
            <p className="text-gray-700 font-medium">{form.getValues().message}</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-end mt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setConfirmDialogOpen(false)}
              className="w-full sm:w-auto border-gray-300 hover:bg-gray-100 hover:text-gray-900 text-gray-700"
            >
              Cancelar
            </Button>
            
            <Button 
              type="button" 
              onClick={() => {
                setConfirmDialogOpen(false);
                const { scheduledFor } = validateFormData(form.getValues());
                sendNotificationData(scheduledFor);
              }}
              className="w-full sm:w-auto bg-smartpasses-blue hover:bg-smartpasses-blue/90 text-white"
            >
              {form.getValues().isScheduled 
                ? "Programar" 
                : "Enviar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Diálogo de estado */}
      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent className="sm:max-w-md bg-white text-black border border-smartpasses-blue/20 shadow-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-smartpasses-blue">
              {notificationStatus === 'pending' && "Enviando notificación..."}
              {notificationStatus === 'success' && "Notificación enviada"}
              {notificationStatus === 'error' && "Error al enviar"}
            </DialogTitle>
            <DialogDescription className="text-gray-700 mt-2">
              {notificationStatus === 'pending' && "Por favor espera mientras procesamos tu solicitud"}
              {notificationStatus === 'success' && "Tu notificación ha sido procesada correctamente"}
              {notificationStatus === 'error' && "Ha ocurrido un error al procesar tu solicitud"}
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col items-center justify-center py-6">
            {notificationStatus === 'pending' && (
              <div className="text-center">
                <div className="relative w-16 h-16 mb-4">
                  <div className="absolute top-0 left-0 w-full h-full border-4 border-smartpasses-blue/20 rounded-full"></div>
                  <div className="absolute top-0 left-0 w-full h-full border-t-4 border-smartpasses-blue rounded-full animate-spin"></div>
                </div>
                <p className="text-gray-700 font-medium mt-2">
                  {form.getValues().isScheduled 
                    ? "Programando tu notificación..." 
                    : "Enviando tu notificación..."}
                </p>
              </div>
            )}
            
            {notificationStatus === 'success' && (
              <div className="text-center">
                <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4 border-2 border-green-300">
                  <CheckCircle className="h-10 w-10 text-green-600" />
                </div>
                <p className="text-gray-700 font-medium mt-2">
                  {form.getValues().isScheduled 
                    ? "¡Notificación programada con éxito!" 
                    : "¡Notificación enviada con éxito!"}
                </p>
              </div>
            )}
            
            {notificationStatus === 'error' && (
              <div className="text-center">
                <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4 border-2 border-red-300">
                  <AlertCircle className="h-10 w-10 text-red-600" />
                </div>
                <p className="text-gray-700 font-medium mt-2">{errorMessage}</p>
                <p className="text-sm text-gray-500 mt-2">
                  Si este error persiste, por favor verifica la configuración de API en las opciones del proyecto.
                </p>
              </div>
            )}
          </div>
          
          <DialogFooter className="flex sm:justify-between">
            {notificationStatus !== 'pending' && (
              <>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setStatusDialogOpen(false);
                    if (notificationStatus === 'success') {
                      form.reset();
                    }
                  }}
                  className="w-full sm:w-auto border-gray-300 hover:bg-gray-100 hover:text-gray-900 text-gray-700"
                >
                  {notificationStatus === 'success' ? "Enviar otra" : "Intentar de nuevo"}
                </Button>
                
                <Link 
                  href={tenantSlug ? `/proyecto/${tenantSlug}` : '/'}
                  className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-smartpasses-blue focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-smartpasses-blue/20 bg-smartpasses-blue/5 hover:bg-smartpasses-blue hover:text-white text-smartpasses-blue h-10 px-4 py-2 rounded-md w-full sm:w-auto"
                >
                  <Home className="mr-2 h-4 w-4" />
                  Volver al inicio
                </Link>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
