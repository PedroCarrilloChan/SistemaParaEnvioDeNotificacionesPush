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
import { ArrowLeft, Save, Image } from 'lucide-react';

// Esquema de validación para el formulario
const formSchema = z.object({
  primaryColor: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: "Debe ser un color hexadecimal válido (ej. #FF0000)",
  }),
  logoUrl: z.string().url({ message: "Debe ser una URL válida" }).optional().or(z.literal('')),
  companyName: z.string().min(2, {
    message: "El nombre de la empresa debe tener al menos 2 caracteres.",
  }),
});

type FormValues = z.infer<typeof formSchema>;

interface ProyectoBranding {
  tenantId: number;
  primaryColor: string;
  logoUrl?: string | null;
  companyName: string;
}

interface Proyecto {
  id: number;
  name: string;
  slug: string;
  active: boolean;
}

export default function ProyectoBranding() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const tenantId = parseInt(params.id);
  
  const [loading, setLoading] = useState(true);
  const [tenant, setTenant] = useState<Proyecto | null>(null);
  const [branding, setBranding] = useState<ProyectoBranding | null>(null);
  
  // Configurar el formulario
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      primaryColor: '#0F172A',
      logoUrl: '',
      companyName: '',
    },
  });

  // Cargar datos del proyecto y su branding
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
        
        // Cargar información de branding
        const brandingResponse = await fetch(`/api/saas/tenants/${tenantId}/branding`, {
          credentials: 'include'
        });
        
        if (brandingResponse.ok) {
          const brandingData = await brandingResponse.json();
          setBranding(brandingData);
          
          // Actualizar los valores del formulario
          form.reset({
            primaryColor: brandingData.primaryColor,
            logoUrl: brandingData.logoUrl || '',
            companyName: brandingData.companyName,
          });
        } else {
          // Si no hay branding configurado, usar valores por defecto
          form.reset({
            primaryColor: '#0F172A',
            logoUrl: '',
            companyName: tenantData.name,
          });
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
      
      // Si logoUrl está vacío, enviar null
      if (data.logoUrl === '') {
        data.logoUrl = undefined;
      }
      
      const response = await fetch(`/api/saas/tenants/${tenantId}/branding`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });
      
      if (response.ok) {
        const result = await response.json();
        
        toast({
          title: 'Branding Actualizado',
          description: 'La configuración de branding ha sido actualizada con éxito'
        });
        
        // Actualizar los datos locales
        setBranding(result.branding);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al actualizar el branding');
      }
    } catch (error: any) {
      console.error('Error actualizando branding:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudo actualizar la configuración de branding'
      });
    } finally {
      setLoading(false);
    }
  };

  // Función para volver a la configuración del proyecto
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
            Configuración de Branding
            {tenant && ` - ${tenant.name}`}
          </h1>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Personalización de Marca</CardTitle>
            <CardDescription>
              Configura los elementos visuales para este proyecto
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
                    name="companyName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre de la Empresa</FormLabel>
                        <FormControl>
                          <Input {...field} disabled={loading} />
                        </FormControl>
                        <FormDescription>
                          Nombre que aparecerá en la plataforma
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="primaryColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Color Primario</FormLabel>
                        <div className="flex gap-2">
                          <Input {...field} disabled={loading} />
                          <div 
                            className="w-10 h-10 rounded border"
                            style={{ backgroundColor: field.value }}
                          />
                        </div>
                        <FormDescription>
                          Color principal para personalizar la interfaz (formato hexadecimal)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="logoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>URL del Logo</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            value={field.value || ''}
                            placeholder="https://ejemplo.com/logo.png" 
                            disabled={loading} 
                          />
                        </FormControl>
                        <FormDescription>
                          URL pública de la imagen del logo (recomendado: formato PNG o SVG)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex justify-end">
                    <Button type="submit" disabled={loading}>
                      {loading ? (
                        <span className="flex items-center">
                          <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"></div>
                          Guardando...
                        </span>
                      ) : (
                        <span className="flex items-center">
                          <Save className="mr-2 h-4 w-4" />
                          Guardar Configuración
                        </span>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Vista Previa</CardTitle>
            <CardDescription>
              Visualización de la configuración actual
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium mb-2">Nombre de la Empresa</h3>
                <p className="text-xl font-bold">
                  {form.watch('companyName') || (tenant ? tenant.name : 'Nombre de la Empresa')}
                </p>
              </div>
              
              <div>
                <h3 className="text-lg font-medium mb-2">Color Primario</h3>
                <div className="flex items-center gap-3">
                  <div 
                    className="w-16 h-16 rounded-md shadow-md border"
                    style={{ backgroundColor: form.watch('primaryColor') || '#0F172A' }}
                  ></div>
                  <span className="font-mono">
                    {form.watch('primaryColor') || '#0F172A'}
                  </span>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-medium mb-2">Logo</h3>
                {form.watch('logoUrl') ? (
                  <div>
                    <img 
                      src={form.watch('logoUrl')} 
                      alt="Logo Preview" 
                      className="max-w-full max-h-32 object-contain border rounded p-2"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Vista previa del logo desde URL
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center justify-center border rounded-md p-8 bg-gray-50">
                    <div className="text-center text-gray-400">
                      <Image className="mx-auto h-12 w-12 mb-2" />
                      <p>No hay logo configurado</p>
                    </div>
                  </div>
                )}
              </div>
              
              <div>
                <h3 className="text-lg font-medium mb-2">Ejemplo de Botón</h3>
                <button 
                  className="px-4 py-2 rounded-md text-white font-medium"
                  style={{ backgroundColor: form.watch('primaryColor') || '#0F172A' }}
                >
                  Botón de Ejemplo
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}