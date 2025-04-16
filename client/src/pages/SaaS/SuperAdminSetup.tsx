import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/Logo";

// Esquema de validación para el formulario
const formSchema = z.object({
  name: z.string().min(2, {
    message: "El nombre debe tener al menos 2 caracteres.",
  }),
  username: z.string().min(3, {
    message: "El nombre de usuario debe tener al menos 3 caracteres.",
  }),
  email: z.string().email({
    message: "Debe ser un correo electrónico válido",
  }),
  password: z.string().min(6, {
    message: "La contraseña debe tener al menos 6 caracteres.",
  }),
  passwordConfirm: z.string(),
}).refine((data) => data.password === data.passwordConfirm, {
  message: "Las contraseñas no coinciden",
  path: ["passwordConfirm"],
});

type FormValues = z.infer<typeof formSchema>;

export default function SuperAdminSetup() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isSetupNeeded, setIsSetupNeeded] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      password: "",
      passwordConfirm: "",
    }
  });

  // Verificar si se requiere configuración inicial
  useEffect(() => {
    const checkSetupStatus = async () => {
      try {
        const response = await fetch('/api/saas/setup');
        const data = await response.json();
        
        setIsSetupNeeded(data.setupNeeded);
        setIsLoading(false);
        
        // Si la configuración ya está completa, redirigir
        if (!data.setupNeeded) {
          toast({
            title: "Configuración completada",
            description: "La configuración inicial ya ha sido completada",
          });
          
          // Redirigir al login
          setTimeout(() => {
            setLocation("/login");
          }, 1500);
        }
      } catch (error) {
        console.error("Error al verificar el estado de configuración:", error);
        setIsLoading(false);
        toast({
          variant: "destructive",
          title: "Error",
          description: "No se pudo verificar el estado de configuración",
        });
      }
    };
    
    checkSetupStatus();
  }, [toast, setLocation]);

  const setupSuperAdmin = async (data: FormValues) => {
    try {
      setIsLoading(true);
      
      const response = await fetch('/api/saas/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: data.name,
          username: data.username,
          email: data.email,
          password: data.password,
        }),
      });
      
      const result = await response.json();
      
      if (response.ok) {
        toast({
          title: "Configuración completada",
          description: "Super administrador creado con éxito",
        });
        
        // Redirigir al login
        setTimeout(() => {
          setLocation("/login");
        }, 1500);
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: result.message || "Error al crear el super administrador",
        });
      }
    } catch (error) {
      console.error("Error al configurar super admin:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Ocurrió un error al crear el super administrador",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = (data: FormValues) => {
    setupSuperAdmin(data);
  };

  // Mostrar un loader mientras verificamos
  if (isLoading && isSetupNeeded === null) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center">
          <div className="border-t-4 border-blue-500 rounded-full w-12 h-12 animate-spin"></div>
          <p className="mt-4 text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  // Si la configuración no es necesaria, mostramos un mensaje estático
  // El redireccionamiento lo manejamos en el useEffect
  if (!isSetupNeeded) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Configuración SaaS completa</h1>
          <p className="text-gray-600">La plataforma ya está configurada.</p>
          <p className="text-gray-600">Redirigiendo al inicio de sesión...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
            <Logo />
          </div>
          <CardTitle className="text-2xl text-center">Configuración inicial SaaS</CardTitle>
          <CardDescription className="text-center">
            Crea la cuenta de super administrador para gestionar la plataforma
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre</FormLabel>
                    <FormControl>
                      <Input placeholder="Nombre completo" {...field} disabled={isLoading} />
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
                    <FormLabel>Nombre de usuario</FormLabel>
                    <FormControl>
                      <Input placeholder="Nombre de usuario" {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Correo electrónico</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="correo@ejemplo.com" {...field} disabled={isLoading} />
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
                      <Input type="password" placeholder="••••••" {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="passwordConfirm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirmar contraseña</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••" {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Configurando..." : "Configurar plataforma"}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="flex justify-center">
          <p className="text-sm text-gray-500">
            Configuración inicial de la plataforma SaaS
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}