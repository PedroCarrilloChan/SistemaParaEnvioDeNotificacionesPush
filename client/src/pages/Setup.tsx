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
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Logo } from "@/components/Logo";
import { AlertCircle, Building2Icon, ShieldCheck } from "lucide-react";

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
});

type FormValues = z.infer<typeof formSchema>;

export default function Setup() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSetupNeeded, setIsSetupNeeded] = useState(true);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Verificar si ya existe un usuario en el sistema
  useEffect(() => {
    const checkSetupNeeded = async () => {
      try {
        // Primero, comprobar si hay una sesión activa
        const userResponse = await fetch('/api/auth/user');
        
        if (userResponse.ok) {
          // Si hay un usuario autenticado, redirigir a la página principal
          console.log("Usuario autenticado, redirigiendo a la página principal...");
          setIsSetupNeeded(false);
          setTimeout(() => {
            window.location.href = "/";
          }, 300);
          return;
        }
        
        // Si no hay sesión, verificar si se necesita configuración inicial
        const setupResponse = await fetch('/api/auth/setup');
        const setupData = await setupResponse.json();
        
        if (setupData.setupNeeded) {
          // Si se necesita configuración, permitir que se muestre esta página
          setIsSetupNeeded(true);
        } else {
          // Si no se necesita configuración, redirigir al login
          console.log("Configuración ya realizada, redirigiendo al login...");
          setIsSetupNeeded(false);
          setTimeout(() => {
            window.location.href = "/login";
          }, 300);
        }
      } catch (error) {
        console.error("Error verificando configuración:", error);
        // En caso de error, asumimos que se necesita configuración
        setIsSetupNeeded(true);
      }
    };
    
    checkSetupNeeded();
  }, [setLocation]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
      name: "",
    },
  });

  const setupAdmin = async (data: FormValues) => {
    const response = await apiRequest('POST', '/api/auth/setup', data);
    return response.json();
  };

  const mutation = useMutation({
    mutationFn: setupAdmin,
    onSuccess: (data) => {
      if (data.success) {
        toast({
          title: "Configuración completada",
          description: "Se ha creado el administrador inicial. Ahora puedes iniciar sesión.",
          variant: "default",
        });
        // Redirigir al login después de la configuración
        console.log("Configuración completada, redirigiendo al login...");
        setTimeout(() => {
          window.location.href = "/login";
        }, 2000);
      } else {
        toast({
          title: "Error de configuración",
          description: data.message || "No se pudo completar la configuración inicial",
          variant: "destructive",
        });
      }
      setIsLoading(false);
    },
    onError: (error: any) => {
      console.error("Error en la configuración inicial:", error);
      toast({
        title: "Error de configuración",
        description: error.message || "Ha ocurrido un error al intentar configurar el sistema",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  });

  const onSubmit = (data: FormValues) => {
    setIsLoading(true);
    mutation.mutate(data);
  };

  if (!isSetupNeeded) {
    return null; // No mostrar nada mientras se verifica o redirige
  }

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
          Configuración Inicial
        </div>
      </div>

      <div 
        className="max-w-md w-full rounded-lg p-6 md:p-8 mx-auto main-container-glass"
        style={{ 
          boxShadow: "0 15px 35px rgba(0, 0, 0, 0.15), 0 5px 15px rgba(0, 0, 0, 0.08)",
          transform: "translateY(-2px)" 
        }}>
        <Logo />
        
        <div className="flex items-center justify-center mb-6">
          <ShieldCheck className="h-8 w-8 text-brand mr-2" />
          <h1 className="text-2xl md:text-3xl font-bold text-brand text-center">
            Configuración Inicial
          </h1>
        </div>
        
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg mb-6 flex items-start">
          <AlertCircle className="h-5 w-5 text-amber-500 mr-2 flex-shrink-0 mt-0.5" />
          <p className="text-amber-800 text-sm">
            Este es el proceso inicial para configurar el sistema. Vas a crear el primer usuario administrador que tendrá acceso a todas las funciones.
          </p>
        </div>
        
        <Card className="p-6 shadow-md">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre Completo</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Nombre completo del administrador" 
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
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre de Usuario</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Nombre de usuario para login" 
                        {...field} 
                        disabled={isLoading}
                        className="h-11"
                      />
                    </FormControl>
                    <FormDescription>
                      Solo letras, números y guiones bajos
                    </FormDescription>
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
                        placeholder="Contraseña segura" 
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
                {isLoading ? "Configurando sistema..." : "Completar Configuración"}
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