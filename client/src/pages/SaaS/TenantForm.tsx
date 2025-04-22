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
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, Save } from 'lucide-react';

// Esquema de validación para el formulario
const formSchema = z.object({
  name: z.string().min(2, {
    message: "El nombre debe tener al menos 2 caracteres.",
  }),
  slug: z.string().min(2, {
    message: "El identificador debe tener al menos 2 caracteres.",
  }).regex(/^[a-z0-9-]+$/, {
    message: "El identificador solo puede contener letras minúsculas, números y guiones."
  }),
  notificationApiId: z.string().optional(),
  smartPassesApiKey: z.string().optional(),
  smartPassesProgramId: z.string().optional(),
  active: z.boolean().default(true),
});

type FormValues = z.infer<typeof formSchema>;

interface Tenant {
  id: number;
  name: string;
  slug: string;
  active: boolean;
  createdAt: string;
  notificationApiId?: string | null;
  smartPassesApiKey?: string | null;
  smartPassesProgramId?: string | null;
}

export default function TenantForm() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const params = useParams<{ id?: string }>();
  const isEditing = !!params.id && params.id !== 'new';
  const [loading, setLoading] = useState(isEditing);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  
  // Configurar el formulario
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      slug: '',
      notificationApiId: '',
      smartPassesApiKey: '',
      smartPassesProgramId: '',
      active: true
    },
  });

  // Cargar datos del tenant si estamos editando
  useEffect(() => {
    if (isEditing) {
      const loadTenant = async () => {
        try {
          setLoading(true);
          const response = await fetch(`/api/saas/tenants/${params.id}`, {
            credentials: 'include'
          });
          
          if (response.ok) {
            const data = await response.json();
            setTenant(data);
            
            // Actualizar los valores del formulario
            form.reset({
              name: data.name,
              slug: data.slug,
              notificationApiId: data.notificationApiId || '',
              smartPassesApiKey: data.smartPassesApiKey || '',
              smartPassesProgramId: data.smartPassesProgramId || '',
              active: data.active
            });
          } else {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Error al cargar los datos del tenant');
          }
        } catch (error: any) {
          console.error('Error cargando tenant:', error);
          toast({
            variant: 'destructive',
            title: 'Error',
            description: error.message || 'No se pudieron cargar los datos del tenant'
          });
          // Redirigir a la lista de tenants
          setTimeout(() => {
            setLocation('/saas/tenants');
          }, 1500);
        } finally {
          setLoading(false);
        }
      };
      
      loadTenant();
    }
  }, [isEditing, params.id, form]);

  // Manejar envío del formulario
  const onSubmit = async (data: FormValues) => {
    try {
      setLoading(true);
      
      // Limpiar campos vacíos
      if (data.notificationApiId === '') {
        data.notificationApiId = undefined;
      }
      
      if (data.smartPassesApiKey === '') {
        data.smartPassesApiKey = undefined;
      }
      
      if (data.smartPassesProgramId === '') {
        data.smartPassesProgramId = undefined;
      }
      
      const url = isEditing 
        ? `/api/saas/tenants/${params.id}` 
        : '/api/saas/tenants';
      
      const method = isEditing ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });
      
      if (response.ok) {
        const result = await response.json();
        
        toast({
          title: isEditing ? 'Tenant Actualizado' : 'Tenant Creado',
          description: isEditing 
            ? 'El tenant ha sido actualizado con éxito' 
            : 'El tenant ha sido creado con éxito'
        });
        
        // Redirigir a la lista de tenants
        setTimeout(() => {
          setLocation('/saas/tenants');
        }, 1500);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || `Error al ${isEditing ? 'actualizar' : 'crear'} el tenant`);
      }
    } catch (error: any) {
      console.error(`Error ${isEditing ? 'actualizando' : 'creando'} tenant:`, error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || `No se pudo ${isEditing ? 'actualizar' : 'crear'} el tenant`
      });
    } finally {
      setLoading(false);
    }
  };

  // Función para volver a la lista de tenants
  const goToTenantsList = () => {
    setLocation('/saas/tenants');
  };

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Button variant="ghost" size="icon" onClick={goToTenantsList} className="mr-4">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold">
            {isEditing ? 'Editar Tenant' : 'Crear Nuevo Tenant'}
          </h1>
        </div>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>
            {isEditing ? `Configuración del Tenant: ${tenant?.name}` : 'Datos del Nuevo Tenant'}
          </CardTitle>
          <CardDescription>
            {isEditing 
              ? 'Actualiza la información del tenant seleccionado'
              : 'Completa el formulario para crear un nuevo tenant en la plataforma'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && !form.formState.isSubmitting ? (
            <div className="flex justify-center my-8">
              <div className="flex flex-col items-center">
                <div className="border-t-4 border-blue-500 rounded-full w-12 h-12 animate-spin"></div>
                <p className="mt-4 text-gray-600">Cargando datos...</p>
              </div>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre del Tenant</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej. Mi Empresa" {...field} disabled={loading} />
                      </FormControl>
                      <FormDescription>
                        Nombre que identifica al tenant en la plataforma
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Identificador (slug)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="mi-empresa" 
                          {...field} 
                          disabled={loading || isEditing} 
                        />
                      </FormControl>
                      <FormDescription>
                        Identificador único para este tenant (solo letras minúsculas, números y guiones)
                        {isEditing && ' - Este valor no puede ser modificado'}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="notificationApiId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ID de API de Notificaciones (opcional)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="api-123456" 
                          {...field} 
                          value={field.value || ''}
                          disabled={loading} 
                        />
                      </FormControl>
                      <FormDescription>
                        ID para comunicación con el sistema de notificaciones externo
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="border p-4 rounded-md">
                  <h3 className="text-lg font-medium mb-3">Configuración de SmartPasses</h3>
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="smartPassesApiKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>API Key de SmartPasses</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" 
                              {...field} 
                              value={field.value || ''}
                              disabled={loading} 
                              type="password"
                            />
                          </FormControl>
                          <FormDescription>
                            Clave API para autenticación con SmartPasses
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="smartPassesProgramId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>ID de Programa SmartPasses</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="0000000000000000" 
                              {...field} 
                              value={field.value || ''}
                              disabled={loading} 
                            />
                          </FormControl>
                          <FormDescription>
                            Identificador único del programa en SmartPasses
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
                
                <FormField
                  control={form.control}
                  name="active"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={loading}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Tenant Activo</FormLabel>
                        <FormDescription>
                          Los tenants inactivos no pueden ser accedidos por los usuarios
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-end">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={goToTenantsList} 
                    className="mr-2"
                    disabled={loading}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? (
                      <span className="flex items-center">
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"></div>
                        {isEditing ? 'Actualizando...' : 'Creando...'}
                      </span>
                    ) : (
                      <span className="flex items-center">
                        <Save className="mr-2 h-4 w-4" />
                        {isEditing ? 'Actualizar Tenant' : 'Crear Tenant'}
                      </span>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}