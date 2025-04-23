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
  webchatScript: z.string().optional(),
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
      webchatScript: '',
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
              webchatScript: data.webchatScript || '',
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
      
      if (data.webchatScript === '') {
        data.webchatScript = undefined;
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
          title: isEditing ? 'Proyecto Actualizado' : 'Proyecto Creado',
          description: isEditing 
            ? 'El proyecto ha sido actualizado con éxito' 
            : 'El proyecto ha sido creado con éxito',
          className: 'bg-smartpasses-green/20 border-smartpasses-green text-smartpasses-dark'
        });
        
        // Redirigir a la lista de proyectos
        setTimeout(() => {
          setLocation('/saas/tenants');
        }, 1500);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || `Error al ${isEditing ? 'actualizar' : 'crear'} el proyecto`);
      }
    } catch (error: any) {
      console.error(`Error ${isEditing ? 'actualizando' : 'creando'} proyecto:`, error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || `No se pudo ${isEditing ? 'actualizar' : 'crear'} el proyecto`
      });
    } finally {
      setLoading(false);
    }
  };

  // Función para volver a la lista de proyectos
  const goToTenantsList = () => {
    setLocation('/saas/tenants');
  };

  return (
    <div className="container mx-auto py-6 bg-pattern saas-container">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={goToTenantsList} 
            className="mr-4 hover:bg-smartpasses-blue/10 hover:text-smartpasses-blue"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl saas-section-title">
            {isEditing ? 'Editar Proyecto' : 'Crear Nuevo Proyecto'}
          </h1>
        </div>
      </div>
      
      <Card className="card-glass saas-card">
        <CardHeader className="proyecto-card-header">
          <CardTitle className="text-smartpasses-dark font-bold">
            {isEditing ? `Configuración del Proyecto: ${tenant?.name}` : 'Datos del Nuevo Proyecto'}
          </CardTitle>
          <CardDescription>
            {isEditing 
              ? 'Actualiza la información del proyecto seleccionado'
              : 'Completa el formulario para crear un nuevo proyecto en la plataforma'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && !form.formState.isSubmitting ? (
            <div className="flex flex-col items-center justify-center py-10">
              <div className="relative w-16 h-16 mb-4">
                <div className="absolute top-0 left-0 w-full h-full border-4 border-smartpasses-blue/20 rounded-full"></div>
                <div className="absolute top-0 left-0 w-full h-full border-t-4 border-smartpasses-blue rounded-full animate-spin"></div>
              </div>
              <p className="text-lg text-smartpasses-dark font-medium">Cargando configuración...</p>
              <p className="text-sm text-muted-foreground mt-2">Obteniendo datos del proyecto</p>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-smartpasses-dark">Nombre del Proyecto</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Ej. Mi Empresa" 
                          {...field} 
                          disabled={loading}
                          className="border-smartpasses-blue/20 focus-visible:ring-smartpasses-blue" 
                        />
                      </FormControl>
                      <FormDescription>
                        Nombre que identifica al proyecto en la plataforma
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
                      <FormLabel className="text-smartpasses-dark">Identificador (slug)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="mi-empresa" 
                          {...field} 
                          disabled={loading || isEditing}
                          className="border-smartpasses-blue/20 focus-visible:ring-smartpasses-blue" 
                        />
                      </FormControl>
                      <FormDescription>
                        Identificador único para este proyecto (solo letras minúsculas, números y guiones)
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
                      <FormLabel className="text-smartpasses-dark">ID de API de Notificaciones (opcional)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="api-123456" 
                          {...field} 
                          value={field.value || ''}
                          disabled={loading}
                          className="border-smartpasses-blue/20 focus-visible:ring-smartpasses-blue" 
                        />
                      </FormControl>
                      <FormDescription>
                        ID para comunicación con el sistema de notificaciones externo
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="border border-smartpasses-blue/20 p-5 rounded-md bg-smartpasses-blue/5 backdrop-blur-sm">
                  <div className="flex items-center mb-4">
                    <div className="w-8 h-8 rounded-full bg-smartpasses-blue/20 flex items-center justify-center mr-3">
                      <div className="w-5 h-5 rounded-full bg-smartpasses-blue"></div>
                    </div>
                    <h3 className="text-lg font-semibold text-smartpasses-blue">Configuración de SmartPasses</h3>
                  </div>
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="smartPassesApiKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-smartpasses-dark">API Key de SmartPasses</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" 
                              {...field} 
                              value={field.value || ''}
                              disabled={loading} 
                              type="password"
                              className="border-smartpasses-blue/20 focus-visible:ring-smartpasses-blue bg-white/80" 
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
                          <FormLabel className="text-smartpasses-dark">ID de Programa SmartPasses</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="0000000000000000" 
                              {...field} 
                              value={field.value || ''}
                              disabled={loading}
                              className="border-smartpasses-blue/20 focus-visible:ring-smartpasses-blue bg-white/80" 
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
                
                <div className="border border-smartpasses-blue/20 p-5 rounded-md bg-smartpasses-blue/5 backdrop-blur-sm">
                  <div className="flex items-center mb-4">
                    <div className="w-8 h-8 rounded-full bg-smartpasses-blue/20 flex items-center justify-center mr-3">
                      <div className="w-5 h-5 rounded-full bg-yellow-400"></div>
                    </div>
                    <h3 className="text-lg font-semibold text-smartpasses-blue">Script de Webchat</h3>
                  </div>
                  <FormField
                    control={form.control}
                    name="webchatScript"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-smartpasses-dark">Código de Webchat (opcional)</FormLabel>
                        <FormControl>
                          <textarea 
                            placeholder="<!-- Pegue aquí el código del script de webchat -->" 
                            {...field} 
                            value={field.value || ''}
                            disabled={loading}
                            className="min-h-32 w-full p-3 rounded-md border border-smartpasses-blue/20 focus-visible:ring-smartpasses-blue bg-white/80 resize-y font-mono text-sm" 
                          />
                        </FormControl>
                        <FormDescription>
                          Script de chat en vivo que aparecerá en la página de envío de notificaciones de este proyecto.
                          Incluya el código completo con las etiquetas &lt;script&gt;.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="active"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border border-smartpasses-blue/20 p-4 bg-white/60 backdrop-blur-sm">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={loading}
                          className="border-smartpasses-blue/40 text-smartpasses-blue data-[state=checked]:bg-smartpasses-blue data-[state=checked]:text-white"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel className="text-smartpasses-dark">Proyecto Activo</FormLabel>
                        <FormDescription>
                          Los proyectos inactivos no pueden ser accedidos por los usuarios
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-end pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={goToTenantsList} 
                    className="mr-3 border-smartpasses-blue/30 text-smartpasses-blue hover:bg-smartpasses-blue/10 hover:text-smartpasses-blue hover:border-smartpasses-blue transition-all"
                    disabled={loading}
                  >
                    Cancelar
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={loading}
                    className="bg-smartpasses-green hover:bg-smartpasses-green/90 text-white shadow-md hover:shadow-lg transition-all hover:-translate-y-1"
                  >
                    {loading ? (
                      <span className="flex items-center">
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"></div>
                        {isEditing ? 'Actualizando...' : 'Creando...'}
                      </span>
                    ) : (
                      <span className="flex items-center">
                        <Save className="mr-2 h-4 w-4" />
                        {isEditing ? 'Actualizar Proyecto' : 'Crear Proyecto'}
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