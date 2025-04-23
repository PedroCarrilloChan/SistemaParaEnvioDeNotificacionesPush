import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useLocation, Link, useParams } from "wouter";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Logo } from "@/components/Logo";
import { BellRing, Lock, Building, ArrowLeft } from "lucide-react";

// Componente para renderizar scripts de forma segura
function WebchatScript({ script }: { script?: string }) {
  const scriptContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!script || !scriptContainerRef.current) return;

    // Limpiar el contenedor antes de añadir el nuevo script
    scriptContainerRef.current.innerHTML = '';

    // Crear un div temporal para parsear el HTML
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = script;

    // Buscar scripts en el HTML y ejecutarlos adecuadamente
    const scriptElements = tempDiv.querySelectorAll('script');
    scriptElements.forEach(oldScript => {
      const newScript = document.createElement('script');
      
      // Copiar atributos
      Array.from(oldScript.attributes).forEach(attr => {
        newScript.setAttribute(attr.name, attr.value);
      });
      
      // Copiar contenido inline
      newScript.innerHTML = oldScript.innerHTML;

      // Eliminar el script original
      oldScript.parentNode?.removeChild(oldScript);

      // Añadir el nuevo script al DOM
      document.body.appendChild(newScript);
    });

    // Añadir el resto del contenido HTML al contenedor
    scriptContainerRef.current.innerHTML = tempDiv.innerHTML;
  }, [script]);

  return <div ref={scriptContainerRef} className="webchat-container" />;
}

// Esquema de validación del formulario
const formSchema = z.object({
  username: z.string()
    .min(3, "El nombre de usuario debe tener al menos 3 caracteres")
    .max(30, "El nombre de usuario no puede exceder los 30 caracteres"),
  password: z.string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
});

type FormValues = z.infer<typeof formSchema>;

export default function Login() {
  const [isLoading, setIsLoading] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const params = useParams<{ tenantSlug?: string }>();
  const tenantSlug = params.tenantSlug;
  const [tenantInfo, setTenantInfo] = useState<{
    name: string, 
    slug: string, 
    webchatScript?: string,
    branding?: {
      logoUrl: string;
      primaryColor: string;
      companyName?: string;
    }
  } | null>(null);
  const [isTenantLoading, setIsTenantLoading] = useState(!!tenantSlug);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  // Obtener información del tenant si estamos en una ruta de proyecto
  useEffect(() => {
    if (tenantSlug) {
      const fetchTenantInfo = async () => {
        try {
          const response = await fetch(`/api/tenants/${tenantSlug}/status`);
          if (response.ok) {
            const data = await response.json();
            if (data.success && data.tenant) {
              setTenantInfo({
                name: data.tenant.name,
                slug: data.tenant.slug,
                webchatScript: data.tenant.webchatScript,
                branding: data.tenant.branding
              });
            } else {
              toast({
                title: "Error",
                description: "No se pudo obtener información del proyecto",
                variant: "destructive",
              });
            }
          } else {
            toast({
              title: "Error",
              description: "Proyecto no encontrado",
              variant: "destructive",
            });
          }
          setIsTenantLoading(false);
        } catch (error) {
          console.error("Error al obtener información del tenant:", error);
          setIsTenantLoading(false);
        }
      };
      
      fetchTenantInfo();
    }
  }, [tenantSlug, toast]);

  const login = async (data: FormValues) => {
    // Si estamos en una ruta de proyecto, agregamos el tenantId a la solicitud
    const loginEndpoint = '/api/auth/login';
    const loginData = tenantSlug 
      ? { ...data, tenantSlug } 
      : data;
    
    const response = await apiRequest('POST', loginEndpoint, loginData);
    return response.json();
  };

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      if (data.success) {
        toast({
          title: "Inicio de sesión exitoso",
          description: `Bienvenido, ${data.user.name}`,
          variant: "default",
        });
        
        // Redirigir según si estamos en login general o de proyecto
        if (tenantSlug) {
          setLocation(`/proyecto/${tenantSlug}`);
        } else {
          setLocation("/");
        }
      } else {
        toast({
          title: "Error de inicio de sesión",
          description: data.message || "Credenciales incorrectas",
          variant: "destructive",
        });
      }
      setIsLoading(false);
    },
    onError: (error: any) => {
      console.error("Error al iniciar sesión:", error);
      toast({
        title: "Error de inicio de sesión",
        description: error.message || "Ha ocurrido un error al intentar iniciar sesión",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  });

  const onSubmit = (data: FormValues) => {
    setIsLoading(true);
    mutation.mutate(data);
  };

  // Verificar si hay un usuario existente para redirigirlo
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/user');
        if (response.ok) {
          // Si ya hay sesión activa, redirigir al home o al proyecto
          console.log("Usuario ya autenticado, redirigiendo a la página principal...");
          if (tenantSlug) {
            setLocation(`/proyecto/${tenantSlug}`);
          } else {
            setLocation("/");
          }
        }
      } catch (error) {
        // Si hay error, significa que no hay sesión, así que no hacemos nada
      }
    };
    
    checkAuth();
  }, [setLocation, tenantSlug]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-6 bg-pattern">
      <div className="w-full fixed top-0 left-0 py-3 px-6 saas-header flex items-center justify-between z-10">
        <div className="flex items-center">
          <div className="bg-white/20 rounded-full p-2 flex items-center justify-center">
            <BellRing className="h-6 w-6 text-white" />
          </div>
          <span className="ml-3 font-bold text-xl text-white">Smart Passes</span>
        </div>
        <div className="text-sm text-white">
          {tenantInfo ? `Proyecto: ${tenantInfo.name}` : "Plataforma de Notificaciones"}
        </div>
      </div>

      <div className="max-w-md w-full rounded-lg p-6 md:p-8 mx-auto">
        <div className="flex flex-col items-center mb-8">
          {isTenantLoading ? (
            <div className="relative rounded-full p-0 mb-6 w-28 h-28 flex items-center justify-center shadow-xl animate-pulse"
              style={{
                background: "rgba(255, 255, 255, 0.08)",
                backdropFilter: "blur(12px)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                boxShadow: "0 10px 30px rgba(0, 141, 210, 0.15), inset 0 0 30px rgba(255, 255, 255, 0.25)"
              }}>
              <div className="w-16 h-16 rounded-full bg-gray-200/50 flex items-center justify-center">
                <div className="w-3/4 h-3/4 bg-gray-300/70 rounded-sm animate-pulse"></div>
              </div>
            </div>
          ) : (
            <div className="relative rounded-full p-0 mb-6 w-28 h-28 flex items-center justify-center shadow-xl" 
              style={{
                background: "rgba(255, 255, 255, 0.08)",
                backdropFilter: "blur(12px)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                boxShadow: "0 10px 30px rgba(0, 141, 210, 0.15), inset 0 0 30px rgba(255, 255, 255, 0.25)"
              }}>
              {tenantInfo && tenantInfo.branding?.logoUrl ? (
                <div className="flex items-center justify-center w-full h-full overflow-hidden">
                  <div 
                    className="w-full h-full flex items-center justify-center"
                    style={{
                      background: "rgba(255, 255, 255, 0)", 
                      padding: "0"
                    }}
                  >
                    <img 
                      src={tenantInfo.branding.logoUrl} 
                      alt={`Logo de ${tenantInfo.name}`}
                      style={{ 
                        filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.1))",
                        transform: "scale(1.2)",
                        objectFit: "contain",
                        maxWidth: "80%",
                        maxHeight: "80%",
                        background: "transparent"
                      }}
                    />
                  </div>
                </div>
              ) : tenantInfo ? (
                <Building className="h-12 w-12 text-smartpasses-blue" />
              ) : (
                <BellRing className="h-12 w-12 text-smartpasses-blue" />
              )}
            </div>
          )}
          
          <h1 className="text-2xl md:text-3xl font-bold mb-2 text-center text-smartpasses-dark">
            {tenantInfo ? `Acceso a ${tenantInfo.name}` : "Iniciar Sesión"}
          </h1>
          <p className="text-muted-foreground text-center">
            {tenantInfo 
              ? "Ingresa tus credenciales para acceder al portal de este proyecto" 
              : "Ingresa tus credenciales para acceder al sistema"}
          </p>
        </div>
        
        <Card className="p-6 shadow-md border card-glass saas-card">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre de Usuario</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="usuario" 
                        {...field} 
                        disabled={isLoading || isTenantLoading}
                        className="border-smartpasses-blue/20 focus:border-smartpasses-blue"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contraseña</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="••••••" 
                        {...field} 
                        disabled={isLoading || isTenantLoading}
                        className="border-smartpasses-blue/20 focus:border-smartpasses-blue"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <Button 
                type="submit" 
                className="w-full text-white"
                style={
                  tenantInfo && tenantInfo.branding?.primaryColor 
                    ? { backgroundColor: tenantInfo.branding.primaryColor } 
                    : { backgroundColor: "#008DD2" }
                }
                disabled={isLoading || isTenantLoading}
              >
                {isLoading ? "Iniciando sesión..." : "Iniciar Sesión"}
              </Button>
            </form>
          </Form>
        </Card>
        
        {!tenantSlug && (
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              ¿Necesitas configurar tu tenant? {" "}
              <Link href="/saas/setup" className="text-smartpasses-blue hover:underline font-medium">
                Ir a configuración
              </Link>
            </p>
          </div>
        )}
      </div>

      <div className="mt-8 text-sm text-muted-foreground flex items-center">
        <Lock className="h-4 w-4 mr-2 text-smartpasses-blue" />
        <span>© {new Date().getFullYear()} Smart Passes Platform</span>
      </div>

      {/* Renderizar el script de webchat si existe */}
      {tenantInfo && tenantInfo.webchatScript && (
        <WebchatScript script={tenantInfo.webchatScript} />
      )}
    </div>
  );
}