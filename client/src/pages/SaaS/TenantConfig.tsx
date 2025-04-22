import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLocation, useParams } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft, 
  PaintBucket, 
  Users, 
  Power, 
  PowerOff, 
  Settings,
  ExternalLink
} from 'lucide-react';

interface Proyecto {
  id: number;
  name: string;
  slug: string;
  active: boolean;
  createdAt: string;
  notificationApiId?: string | null;
}

interface ProyectoAdminInfo {
  tenantId: number;
  hasAdmin: boolean;
  totalUsers: number;
}

export default function ProyectoConfig() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const tenantId = parseInt(params.id);
  
  const [loading, setLoading] = useState(true);
  const [tenant, setTenant] = useState<Proyecto | null>(null);
  const [adminInfo, setAdminInfo] = useState<ProyectoAdminInfo | null>(null);
  const [statusChanging, setStatusChanging] = useState(false);

  // Cargar datos del proyecto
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
        
        // Verificar si el proyecto tiene admin
        const adminResponse = await fetch(`/api/saas/tenants/${tenantId}/has-admin`, {
          credentials: 'include'
        });
        
        if (adminResponse.ok) {
          const adminData = await adminResponse.json();
          setAdminInfo(adminData);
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
  }, [tenantId]);

  // Función para activar o desactivar el proyecto
  const toggleProyectoStatus = async () => {
    if (!tenant) return;
    
    try {
      setStatusChanging(true);
      const activate = !tenant.active;
      
      const endpoint = activate 
        ? `/api/saas/tenants/${tenantId}/activate` 
        : `/api/saas/tenants/${tenantId}/deactivate`;
      
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const updatedTenant = await response.json();
        
        toast({
          title: activate ? 'Proyecto Activado' : 'Proyecto Desactivado',
          description: activate 
            ? 'El proyecto ha sido activado con éxito' 
            : 'El proyecto ha sido desactivado con éxito'
        });
        
        // Actualizar el estado local
        setTenant((prev: Proyecto | null) => prev ? { ...prev, active: activate } : null);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al cambiar el estado del proyecto');
      }
    } catch (error: any) {
      console.error('Error al cambiar estado:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudo cambiar el estado del proyecto'
      });
    } finally {
      setStatusChanging(false);
    }
  };

  // Funciones de navegación
  const goToProyectosList = () => {
    setLocation('/saas/tenants');
  };
  
  const goToEditProyecto = () => {
    setLocation(`/saas/tenants/${tenantId}/edit`);
  };
  
  const goToProyectoBranding = () => {
    setLocation(`/saas/tenants/${tenantId}/branding`);
  };
  
  const goToProyectoUsers = () => {
    setLocation(`/saas/tenants/${tenantId}/users`);
  };
  
  const goToCreateAdmin = () => {
    setLocation(`/saas/tenants/${tenantId}/admin`);
  };

  // Generar enlace al proyecto
  const proyectoUrl = tenant ? `/proyecto/${tenant.slug}` : '#';

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Button variant="ghost" size="icon" onClick={goToProyectosList} className="mr-4">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold">
            Configuración de Proyecto
            {tenant && ` - ${tenant.name}`}
          </h1>
        </div>
        {tenant && (
          <Badge variant={tenant.active ? "default" : "secondary"} className="text-base py-1 px-3">
            {tenant.active ? 'Activo' : 'Inactivo'}
          </Badge>
        )}
      </div>
      
      {loading ? (
        <div className="flex justify-center my-8">
          <div className="flex flex-col items-center">
            <div className="border-t-4 border-blue-500 rounded-full w-12 h-12 animate-spin"></div>
            <p className="mt-4 text-gray-600">Cargando datos...</p>
          </div>
        </div>
      ) : tenant ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Información General</CardTitle>
              <CardDescription>
                Detalles básicos del proyecto
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Nombre</h3>
                <p className="text-lg font-semibold">{tenant.name}</p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Identificador (slug)</h3>
                <p className="text-lg font-semibold">{tenant.slug}</p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">ID de API de Notificaciones</h3>
                <p className="text-lg font-semibold">{tenant.notificationApiId || '-'}</p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Fecha de Creación</h3>
                <p className="text-lg font-semibold">
                  {new Date(tenant.createdAt).toLocaleDateString()}
                </p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Estado</h3>
                <div className="flex items-center mt-1">
                  <Badge variant={tenant.active ? "default" : "secondary"} className="mr-2">
                    {tenant.active ? 'Activo' : 'Inactivo'}
                  </Badge>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={toggleProyectoStatus}
                    disabled={statusChanging}
                  >
                    {statusChanging ? (
                      <span className="flex items-center">
                        <div className="mr-1 h-3 w-3 animate-spin rounded-full border-2 border-t-transparent"></div>
                        Cambiando...
                      </span>
                    ) : tenant.active ? (
                      <span className="flex items-center">
                        <PowerOff className="mr-1 h-3 w-3" />
                        Desactivar
                      </span>
                    ) : (
                      <span className="flex items-center">
                        <Power className="mr-1 h-3 w-3" />
                        Activar
                      </span>
                    )}
                  </Button>
                </div>
              </div>
              
              {tenant.active && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Enlace de Acceso</h3>
                  <div className="flex mt-1">
                    <Button variant="outline" size="sm" asChild>
                      <a href={proyectoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center">
                        Visitar Proyecto
                        <ExternalLink className="ml-1 h-3 w-3" />
                      </a>
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
            <CardFooter className="justify-end">
              <Button variant="outline" onClick={goToEditProyecto} className="w-full">
                <Settings className="mr-2 h-4 w-4" />
                Editar Configuración
              </Button>
            </CardFooter>
          </Card>
          
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Administración de Usuarios</CardTitle>
                <CardDescription>
                  Gestión de usuarios para este proyecto
                </CardDescription>
              </CardHeader>
              <CardContent>
                {adminInfo ? (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground">Estado de Administrador</h3>
                      <div className="flex items-center mt-1">
                        <Badge variant={adminInfo.hasAdmin ? "default" : "destructive"} className="mr-2">
                          {adminInfo.hasAdmin ? 'Configurado' : 'No Configurado'}
                        </Badge>
                        {!adminInfo.hasAdmin && (
                          <Button variant="outline" size="sm" onClick={goToCreateAdmin}>
                            Crear Admin
                          </Button>
                        )}
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground">Total de Usuarios</h3>
                      <p className="text-lg font-semibold">{adminInfo.totalUsers}</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    Cargando información de usuarios...
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={goToProyectoUsers}
                  disabled={!adminInfo?.hasAdmin}
                >
                  <Users className="mr-2 h-4 w-4" />
                  Gestionar Usuarios
                </Button>
              </CardFooter>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Personalización</CardTitle>
                <CardDescription>
                  Configura la apariencia visual del proyecto
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-4">
                  <p className="mb-4">
                    Personaliza los colores, logo y otros elementos visuales
                    para este proyecto.
                  </p>
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="outline" className="w-full" onClick={goToProyectoBranding}>
                  <PaintBucket className="mr-2 h-4 w-4" />
                  Configurar Branding
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-muted-foreground">No se pudo cargar la información del proyecto</p>
          <Button variant="outline" onClick={goToProyectosList} className="mt-4">
            Volver a la lista de proyectos
          </Button>
        </div>
      )}
    </div>
  );
}