import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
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
import { Building2Icon, User2 } from "lucide-react";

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
        setTimeout(() => {
          window.location.href = "/";
        }, 300);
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
  React.useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/user');
        if (response.ok) {
          // Si ya hay sesión activa, redirigir al home
          console.log("Usuario ya autenticado, redirigiendo a la página principal...");
          setTimeout(() => {
            window.location.href = "/";
          }, 300);
        }
      } catch (error) {
        // Si hay error, significa que no hay sesión, así que no hacemos nada
      }
    };
    
    checkAuth();
  }, [setLocation]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-6 bg-pattern">
      {/* Header iMexico */}
      <div className="w-full fixed top-0 left-0 nav-header py-3 px-6 shadow-md flex items-center justify-between z-10">
        <div className="flex items-center">
          <div className="bg-white rounded-full p-1 flex items-center justify-center shadow-md">
            <img 
              src="https://imexicorealestate.s3.us-east-2.amazonaws.com/Untitled+design+(5).png" 
              alt="iMexico Real Estate" 
              className="h-8"
            />
          </div>
        </div>
        <div className="text-sm text-white/80">
          Panel de Administración
        </div>
      </div>

      <div 
        className="max-w-md w-full rounded-lg p-6 md:p-8 mx-auto main-container-glass"
        style={{ 
          boxShadow: "0 15px 35px rgba(0, 0, 0, 0.15), 0 5px 15px rgba(0, 0, 0, 0.08)",
          transform: "translateY(-2px)" 
        }}>
        <Logo />
        
        <h1 className="text-2xl md:text-3xl font-bold mb-6 text-brand text-center">
          Iniciar Sesión
        </h1>
        
        <Card className="p-6 shadow-md">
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
                        placeholder="Ingresa tu nombre de usuario" 
                        {...field} 
                        disabled={isLoading}
                        className="h-11"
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
                        placeholder="Ingresa tu contraseña" 
                        {...field} 
                        disabled={isLoading}
                        className="h-11"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white font-medium py-6 rounded-lg shadow-lg transition-all duration-300 btn-primary"
                disabled={isLoading}
              >
                {isLoading ? "Iniciando sesión..." : "Iniciar Sesión"}
              </Button>
            </form>
          </Form>
        </Card>
      </div>

      {/* Footer with brand */}
      <div className="mt-8 text-sm text-gray-600 flex items-center">
        <Building2Icon className="h-4 w-4 mr-2" />
        <span>© {new Date().getFullYear()} iMexico Real Estate</span>
      </div>
    </div>
  );
}