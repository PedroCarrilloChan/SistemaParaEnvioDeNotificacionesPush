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
import { BellRing, Shield, Lock } from 'lucide-react';

// Esquema de validación para el formulario
const formSchema = z.object({
  username: z.string().min(3, {
    message: "El nombre de usuario debe tener al menos 3 caracteres.",
  }),
  password: z.string().min(6, {
    message: "La contraseña debe tener al menos 6 caracteres.",
  }),
});

type FormValues = z.infer<typeof formSchema>;

export default function SuperAdminLogin() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const [loading, setLoading] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);
  
  // Configurar el formulario
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  // Verificar si se necesita configuración inicial
  useEffect(() => {
    const checkSetupStatus = async () => {
      try {
        const response = await fetch('/api/saas/setup');
        
        if (response.ok) {
          const data = await response.json();
          if (data.setupNeeded) {
            setSetupRequired(true);
            toast({
              title: 'Configuración requerida',
              description: 'Primero debes configurar una cuenta de super administrador',
            });
            
            setTimeout(() => {
              window.location.href = '/saas/setup';
            }, 1500);
          }
        }
      } catch (error) {
        console.error('Error verificando estado de configuración:', error);
      }
    };
    
    checkSetupStatus();
  }, []);

  // Verificar si ya está autenticado como super admin
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/saas/me', {
          credentials: 'include'
        });
        
        if (response.ok) {
          // Si ya está autenticado, redirigir a la lista de tenants
          toast({
            title: 'Ya has iniciado sesión',
            description: 'Redirigiendo al panel de administración',
          });
          
          setTimeout(() => {
            window.location.href = '/saas/tenants';
          }, 1000);
        }
      } catch (error) {
        // Si hay error, significa que no hay sesión, así que no hacemos nada
      }
    };
    
    checkAuth();
  }, []);

  // Manejar envío del formulario
  const onSubmit = async (data: FormValues) => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/saas/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data),
        credentials: 'include'
      });
      
      if (response.ok) {
        const result = await response.json();
        
        toast({
          title: 'Inicio de sesión exitoso',
          description: `Bienvenido, ${result.name || 'Super Administrador'}`
        });
        
        // Redirigir al panel de administración
        setTimeout(() => {
          window.location.href = '/saas/tenants';
        }, 1000);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Credenciales incorrectas');
      }
    } catch (error: any) {
      console.error('Error al iniciar sesión:', error);
      toast({
        variant: 'destructive',
        title: 'Error de inicio de sesión',
        description: error.message || 'No se pudo iniciar sesión'
      });
    } finally {
      setLoading(false);
    }
  };

  if (setupRequired) {
    return null; // No renderizar nada si se requiere configuración, ya estamos redirigiendo
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-6 bg-gradient-to-b from-indigo-50 via-white to-white">
      <div className="w-full fixed top-0 left-0 py-3 px-6 bg-white/80 backdrop-blur-md border-b flex items-center justify-between z-10">
        <div className="flex items-center">
          <div className="bg-primary/10 rounded-full p-2 flex items-center justify-center">
            <BellRing className="h-6 w-6 text-primary" />
          </div>
          <span className="ml-3 font-semibold text-xl">NotifyMe SaaS</span>
        </div>
        <div className="text-sm text-muted-foreground">
          Panel de Super Administrador
        </div>
      </div>

      <div className="max-w-md w-full rounded-lg p-6 md:p-8 mx-auto">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-primary/10 rounded-full p-4 mb-4">
            <Shield className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2 text-center">
            Acceso Super Admin
          </h1>
          <p className="text-muted-foreground text-center">
            Ingresa tus credenciales de super administrador
          </p>
        </div>
        
        <Card className="p-6 shadow-md border">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre de usuario</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Ingresa tu nombre de usuario" 
                        {...field} 
                        disabled={loading}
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
                        disabled={loading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <Button 
                type="submit" 
                className="w-full"
                disabled={loading}
              >
                {loading ? "Iniciando sesión..." : "Iniciar Sesión"}
              </Button>
            </form>
          </Form>
        </Card>
        
        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground">
            ¿No tienes cuenta de super administrador? {" "}
            <a href="/saas/setup" className="text-primary hover:underline font-medium">
              Ir a configuración
            </a>
          </p>
        </div>
      </div>

      <div className="mt-8 text-sm text-muted-foreground flex items-center">
        <Lock className="h-4 w-4 mr-2" />
        <span>© {new Date().getFullYear()} NotifyMe SaaS Platform</span>
      </div>
    </div>
  );
}