import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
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
import { BellRing, Lock } from "lucide-react";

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

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const login = async (data: FormValues) => {
    const response = await apiRequest('POST', '/api/auth/login', data);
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
        // Redirigir al usuario a la página principal con un pequeño retraso
        // para asegurar que los estados se actualizan correctamente
        console.log("Login exitoso, redirigiendo a la página principal...");
        setLocation("/");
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
          // Si ya hay sesión activa, redirigir al home
          console.log("Usuario ya autenticado, redirigiendo a la página principal...");
          setLocation("/");
        }
      } catch (error) {
        // Si hay error, significa que no hay sesión, así que no hacemos nada
      }
    };
    
    checkAuth();
  }, [setLocation]);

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
          Plataforma de Notificaciones
        </div>
      </div>

      <div className="max-w-md w-full rounded-lg p-6 md:p-8 mx-auto">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-smartpasses-blue/20 rounded-full p-4 mb-4">
            <BellRing className="h-10 w-10 text-smartpasses-blue" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2 text-center text-smartpasses-dark">
            Iniciar Sesión
          </h1>
          <p className="text-muted-foreground text-center">
            Ingresa tus credenciales para acceder al sistema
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
                        disabled={isLoading}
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
                        disabled={isLoading}
                        className="border-smartpasses-blue/20 focus:border-smartpasses-blue"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <Button 
                type="submit" 
                className="w-full bg-smartpasses-blue hover:bg-smartpasses-blue/90 text-white"
                disabled={isLoading}
              >
                {isLoading ? "Iniciando sesión..." : "Iniciar Sesión"}
              </Button>
            </form>
          </Form>
        </Card>
        
        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground">
            ¿Necesitas configurar tu tenant? {" "}
            <Link href="/saas/setup" className="text-smartpasses-blue hover:underline font-medium">
              Ir a configuración
            </Link>
          </p>
        </div>
      </div>

      <div className="mt-8 text-sm text-muted-foreground flex items-center">
        <Lock className="h-4 w-4 mr-2 text-smartpasses-blue" />
        <span>© {new Date().getFullYear()} Smart Passes Platform</span>
      </div>
    </div>
  );
}