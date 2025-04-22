import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { BellRing, Shield } from 'lucide-react';

// Esquema de validación para el formulario
const formSchema = z.object({
  name: z.string().min(2, {
    message: "El nombre debe tener al menos 2 caracteres.",
  }),
  username: z.string().min(3, {
    message: "El nombre de usuario debe tener al menos 3 caracteres.",
  }).regex(/^[a-zA-Z0-9_]+$/, {
    message: "El nombre de usuario solo puede contener letras, números y guiones bajos",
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
  
  const [loading, setLoading] = useState(true);
  const [setupNeeded, setSetupNeeded] = useState(true);
  
  // Configurar el formulario
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      username: '',
      email: '',
      password: '',
      passwordConfirm: '',
    },
  });

  // Verificar si se necesita configuración
  useEffect(() => {
    const checkSetupStatus = async () => {
      try {
        setLoading(true);
        
        const response = await fetch('/api/saas/setup');
        
        if (response.ok) {
          const data = await response.json();
          setSetupNeeded(data.setupNeeded);
          
          // Si no se necesita configuración, redirigir al login de superadmin
          if (!data.setupNeeded) {
            toast({
              title: 'Información',
              description: 'El super administrador ya ha sido configurado',
            });
            
            // Esperar brevemente para mostrar el mensaje
            setTimeout(() => {
              setLocation('/saas/login');
            }, 1500);
          }
        } else {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Error al verificar el estado de configuración');
        }
      } catch (error: any) {
        console.error('Error:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error.message || 'No se pudo verificar el estado de configuración'
        });
      } finally {
        setLoading(false);
      }
    };
    
    checkSetupStatus();
  }, []);

  // Manejar envío del formulario
  const onSubmit = async (data: FormValues) => {
    try {
      setLoading(true);
      
      // Eliminar la confirmación de contraseña para el envío
      const { passwordConfirm, ...submitData } = data;
      
      const response = await fetch('/api/saas/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(submitData)
      });
      
      if (response.ok) {
        const result = await response.json();
        
        toast({
          title: 'Super Administrador Creado',
          description: 'La cuenta de super administrador ha sido creada con éxito'
        });
        
        // Redirigir al login de superadmin
        // Esperar brevemente para mostrar el mensaje
        setTimeout(() => {
          setLocation('/saas/login');
        }, 1500);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al crear el super administrador');
      }
    } catch (error: any) {
      console.error('Error creando super admin:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudo crear el super administrador'
      });
    } finally {
      setLoading(false);
    }
  };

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
        {loading ? (
          <div className="flex justify-center my-8">
            <div className="flex flex-col items-center">
              <div className="border-t-4 border-smartpasses-blue rounded-full w-12 h-12 animate-spin"></div>
              <p className="mt-4 text-gray-600">Verificando estado...</p>
            </div>
          </div>
        ) : setupNeeded ? (
          <>
            <div className="flex flex-col items-center mb-8">
              <div className="bg-smartpasses-blue/20 rounded-full p-4 mb-4">
                <Shield className="h-10 w-10 text-smartpasses-blue" />
              </div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2 text-center text-smartpasses-dark">
                Configuración Inicial
              </h1>
              <p className="text-muted-foreground text-center">
                Crea la cuenta de super administrador para gestionar la plataforma SmartPasses
              </p>
            </div>
            
            <Card className="p-6 shadow-md border card-glass saas-card">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Nombre completo" 
                            {...field} 
                            disabled={loading} 
                            className="border-smartpasses-blue/20 focus:border-smartpasses-blue"
                          />
                        </FormControl>
                        <FormDescription>
                          Nombre del super administrador
                        </FormDescription>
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
                          <Input placeholder="usuario123" {...field} disabled={loading} />
                        </FormControl>
                        <FormDescription>
                          Nombre de usuario para acceder al sistema (sin espacios)
                        </FormDescription>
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
                          <Input 
                            type="email" 
                            placeholder="correo@ejemplo.com" 
                            {...field} 
                            disabled={loading} 
                          />
                        </FormControl>
                        <FormDescription>
                          Correo electrónico del super administrador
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
                            placeholder="••••••" 
                            {...field} 
                            disabled={loading} 
                          />
                        </FormControl>
                        <FormDescription>
                          Contraseña para acceder al sistema (mínimo 6 caracteres)
                        </FormDescription>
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
                          <Input 
                            type="password" 
                            placeholder="••••••" 
                            {...field} 
                            disabled={loading} 
                          />
                        </FormControl>
                        <FormDescription>
                          Repita la contraseña para confirmar
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Creando cuenta..." : "Crear Cuenta de Super Admin"}
                  </Button>
                </form>
              </Form>
            </Card>
          </>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Configuración Completa</CardTitle>
              <CardDescription>
                El super administrador ya ha sido configurado
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center py-6">
              <p className="mb-4">
                Ya existe una cuenta de super administrador en el sistema.
                Por favor, inicia sesión con esas credenciales.
              </p>
              <Button onClick={() => setLocation('/saas/login')}>
                Ir al Login
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}