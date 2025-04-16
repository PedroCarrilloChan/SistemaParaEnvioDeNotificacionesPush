import React, { useState, useEffect } from "react";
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
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Logo } from "@/components/Logo";
import { ArrowLeftCircle, Building2Icon, User2, UserPlus } from "lucide-react";
import { Link } from "wouter";

// Esquema de validación del formulario
const formSchema = z.object({
  username: z.string()
    .min(3, "El nombre de usuario debe tener al menos 3 caracteres")
    .max(30, "El nombre de usuario no puede exceder los 30 caracteres")
    .regex(/^[a-zA-Z0-9_]+$/, "El nombre de usuario solo puede contener letras, números y guiones bajos"),
  password: z.string()
    .min(6, "La contraseña debe tener al menos 6 caracteres"),
  name: z.string()
    .min(2, "El nombre debe tener al menos 2 caracteres"),
  role: z.enum(["user", "admin"]).default("user"),
});

type FormValues = z.infer<typeof formSchema>;

export default function Register() {
  const [isLoading, setIsLoading] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState(false);

  // Verificar si el usuario actual es administrador
  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const response = await fetch('/api/auth/user');
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.user.role === 'admin') {
            setIsAdmin(true);
          } else {
            // Si no es admin, redirigir
            toast({
              title: "Acceso denegado",
              description: "No tienes permisos para acceder a esta página",
              variant: "destructive",
            });
            console.log("No es administrador, redirigiendo a inicio...");
            setTimeout(() => {
              window.location.href = "/";
            }, 300);
          }
        } else {
          // Si no hay sesión, redirigir al login
          toast({
            title: "Acceso denegado",
            description: "Debes iniciar sesión para acceder a esta página",
            variant: "destructive",
          });
          console.log("No hay sesión, redirigiendo al login...");
          setTimeout(() => {
            window.location.href = "/login";
          }, 300);
        }
      } catch (error) {
        console.error("Error verificando permisos:", error);
        console.log("Error en verificación, redirigiendo al login...");
        setTimeout(() => {
          window.location.href = "/login";
        }, 300);
      }
    };
    
    checkAdmin();
  }, [setLocation, toast]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
      name: "",
      role: "user",
    },
  });

  const registerUser = async (data: FormValues) => {
    const response = await apiRequest('POST', '/api/auth/register', data);
    return response.json();
  };

  const mutation = useMutation({
    mutationFn: registerUser,
    onSuccess: (data) => {
      if (data.success) {
        toast({
          title: "Usuario registrado",
          description: `El usuario ${data.user.name} ha sido registrado correctamente`,
          variant: "default",
        });
        // Limpiar el formulario después del registro
        form.reset();
      } else {
        toast({
          title: "Error al registrar usuario",
          description: data.message || "No se pudo registrar el usuario",
          variant: "destructive",
        });
      }
      setIsLoading(false);
    },
    onError: (error: any) => {
      console.error("Error al registrar usuario:", error);
      toast({
        title: "Error al registrar usuario",
        description: error.message || "Ha ocurrido un error al intentar registrar el usuario",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  });

  const onSubmit = (data: FormValues) => {
    setIsLoading(true);
    mutation.mutate(data);
  };

  if (!isAdmin) {
    return null; // No mostrar nada mientras se verifica o redirige
  }

  return (
    <div className="min-h-screen flex flex-col items-center p-4 md:p-6 bg-pattern">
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

      <div className="max-w-2xl w-full mx-auto mt-24">
        <div className="main-container-glass p-6 md:p-8 rounded-lg">
          <div className="flex items-center mb-6">
            <UserPlus className="text-brand h-8 w-8 mr-3" />
            <div>
              <h1 className="text-2xl font-bold text-brand">Registrar Nuevo Usuario</h1>
              <p className="text-gray-600">
                Crea una cuenta para un nuevo administrador del sistema
              </p>
            </div>
          </div>
          
          <Card className="p-6 shadow-md">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre Completo</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Nombre completo" 
                            {...field} 
                            disabled={isLoading}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre de Usuario</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Nombre de usuario para login" 
                            {...field} 
                            disabled={isLoading}
                          />
                        </FormControl>
                        <FormDescription>
                          Solo letras, números y guiones bajos
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contraseña</FormLabel>
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder="Contraseña segura" 
                            {...field} 
                            disabled={isLoading}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rol</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                          disabled={isLoading}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona un rol" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="user">Usuario</SelectItem>
                            <SelectItem value="admin">Administrador</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Los administradores pueden crear otros usuarios
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full sm:w-auto bg-primary text-white font-medium py-2 rounded-lg shadow-md"
                  disabled={isLoading}
                >
                  {isLoading ? "Registrando usuario..." : "Registrar Usuario"}
                </Button>
              </form>
            </Form>
          </Card>
        </div>
      </div>
    </div>
  );
}