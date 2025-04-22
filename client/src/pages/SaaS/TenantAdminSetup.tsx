import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLocation, useParams } from 'wouter';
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
import { ArrowLeft, Save } from 'lucide-react';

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

interface Proyecto {
  id: number;
  name: string;
  slug: string;
  active: boolean;
}

export default function ProyectoAdminSetup() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const tenantId = parseInt(params.id);
  
  const [loading, setLoading] = useState(true);
  const [tenant, setTenant] = useState<Proyecto | null>(null);
  const [hasAdmin, setHasAdmin] = useState(false);
  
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

  // Cargar datos del proyecto y verificar si ya tiene admin
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Cargar información del proyecto
        const tenantResponse = await fetch(`/api/saas/tenants/${tenantId}`, {
          credentials: 'include'
        });
        
        if (!tenantResponse.ok) {
          const errorData = await tenantResponse.json();
          throw new Error(errorData.message || 'Error al cargar los datos del proyecto');
        }
        
        const tenantData = await tenantResponse.json();
        setTenant(tenantData);
        
        // Verificar si el proyecto ya tiene admin
        const adminResponse = await fetch(`/api/saas/tenants/${tenantId}/has-admin`, {
          credentials: 'include'
        });
        
        if (adminResponse.ok) {
          const adminData = await adminResponse.json();
          setHasAdmin(adminData.hasAdmin);
          
          // Si ya tiene admin, redirigir a la página de configuración del proyecto
          if (adminData.hasAdmin) {
            toast({
              variant: 'default',
              title: 'Información',
              description: 'Este proyecto ya tiene un administrador configurado',
            });
            
            setTimeout(() => {
              setLocation(`/saas/tenants/${tenantId}`);
            }, 1500);
          }
        }
      } catch (error: any) {
        console.error('Error cargando datos:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error.message || 'No se pudieron cargar los datos del proyecto'
        });
        // Redirigir a la lista de proyectos
        setTimeout(() => {
          setLocation('/saas/tenants');
        }, 1500);
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [tenantId, form]);

  // Manejar envío del formulario
  const onSubmit = async (data: FormValues) => {
    try {
      setLoading(true);
      
      // Eliminar la confirmación de contraseña para el envío
      const { passwordConfirm, ...submitData } = data;
      
      const response = await fetch(`/api/saas/tenants/${tenantId}/admin`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(submitData)
      });
      
      if (response.ok) {
        const result = await response.json();
        
        toast({
          title: 'Administrador Creado',
          description: 'El administrador del proyecto ha sido creado con éxito'
        });
        
        // Redirigir a la página de configuración del proyecto
        setTimeout(() => {
          setLocation(`/saas/tenants/${tenantId}`);
        }, 1500);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al crear el administrador');
      }
    } catch (error: any) {
      console.error('Error creando administrador:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudo crear el administrador'
      });
    } finally {
      setLoading(false);
    }
  };

  // Función para volver a la página de configuración del proyecto
  const goToProyectoConfig = () => {
    setLocation(`/saas/tenants/${tenantId}`);
  };

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Button variant="ghost" size="icon" onClick={goToProyectoConfig} className="mr-4">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold">
            Configurar Administrador
            {tenant && ` - ${tenant.name}`}
          </h1>
        </div>
      </div>
      
      {loading ? (
        <div className="flex justify-center my-8">
          <div className="flex flex-col items-center">
            <div className="border-t-4 border-blue-500 rounded-full w-12 h-12 animate-spin"></div>
            <p className="mt-4 text-gray-600">Cargando datos...</p>
          </div>
        </div>
      ) : hasAdmin ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Este proyecto ya tiene un administrador configurado</p>
          <Button variant="outline" onClick={goToProyectoConfig} className="mt-4">
            Volver a la configuración del proyecto
          </Button>
        </div>
      ) : (
        <Card className="max-w-xl mx-auto">
          <CardHeader>
            <CardTitle>Crear Cuenta de Administrador</CardTitle>
            <CardDescription>
              {tenant && `Configure el primer usuario administrador para el proyecto "${tenant.name}"`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre</FormLabel>
                      <FormControl>
                        <Input placeholder="Nombre completo" {...field} disabled={loading} />
                      </FormControl>
                      <FormDescription>
                        Nombre del administrador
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
                        Correo electrónico del administrador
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
                
                <div className="flex justify-end">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={goToProyectoConfig} 
                    className="mr-2"
                    disabled={loading}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? (
                      <span className="flex items-center">
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"></div>
                        Creando...
                      </span>
                    ) : (
                      <span className="flex items-center">
                        <Save className="mr-2 h-4 w-4" />
                        Crear Administrador
                      </span>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}