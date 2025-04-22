import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SaaSHeader } from '@/components/SaaSHeader';
import { 
  Plus, 
  Settings, 
  PaintBucket, 
  Users, 
  PowerOff, 
  Power
} from 'lucide-react';

interface Proyecto {
  id: number;
  name: string;
  slug: string;
  active: boolean;
  createdAt: string;
}

export default function ProyectosList() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const [loading, setLoading] = useState(true);
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [statusChanging, setStatusChanging] = useState<number | null>(null);

  // Cargar lista de proyectos
  useEffect(() => {
    const loadProyectos = async () => {
      try {
        setLoading(true);
        
        const response = await fetch('/api/saas/tenants', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const data = await response.json();
          setProyectos(data);
        } else {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Error al cargar la lista de proyectos');
        }
      } catch (error: any) {
        console.error('Error cargando proyectos:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error.message || 'No se pudo cargar la lista de proyectos'
        });
      } finally {
        setLoading(false);
      }
    };
    
    loadTenants();
  }, []);

  // Función para activar o desactivar un tenant
  const toggleTenantStatus = async (id: number, currentStatus: boolean) => {
    try {
      setStatusChanging(id);
      const activate = !currentStatus;
      
      const endpoint = activate 
        ? `/api/saas/tenants/${id}/activate` 
        : `/api/saas/tenants/${id}/deactivate`;
      
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const updatedTenant = await response.json();
        
        // Actualizar la lista de tenants
        setTenants(prev => 
          prev.map(tenant => 
            tenant.id === id ? { ...tenant, active: activate } : tenant
          )
        );
        
        toast({
          title: activate ? 'Proyecto Activado' : 'Proyecto Desactivado',
          description: activate 
            ? 'El proyecto ha sido activado con éxito' 
            : 'El proyecto ha sido desactivado con éxito'
        });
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
      setStatusChanging(null);
    }
  };

  // Funciones de navegación
  const goToCreateTenant = () => {
    setLocation('/saas/tenants/new');
  };
  
  const goToTenantConfig = (id: number) => {
    setLocation(`/saas/tenants/${id}`);
  };
  
  const goToTenantBranding = (id: number) => {
    setLocation(`/saas/tenants/${id}/branding`);
  };
  
  const goToTenantAdminSetup = (id: number) => {
    setLocation(`/saas/tenants/${id}/admin`);
  };

  return (
    <>
      <SaaSHeader />
      <div className="container mx-auto py-6 bg-pattern saas-container">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-smartpasses-dark">Gestión de Proyectos</h1>
          <Button onClick={goToCreateTenant} className="bg-smartpasses-green hover:bg-smartpasses-green/90 text-white">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Proyecto
          </Button>
        </div>
        
        {loading ? (
          <div className="flex justify-center my-8">
            <div className="flex flex-col items-center">
              <div className="border-t-4 border-smartpasses-blue rounded-full w-12 h-12 animate-spin"></div>
              <p className="mt-4 text-smartpasses-dark">Cargando proyectos...</p>
            </div>
          </div>
        ) : tenants.length === 0 ? (
          <Card className="card-glass saas-card">
            <CardHeader className="tenant-card-header">
              <CardTitle className="text-smartpasses-dark">No hay proyectos disponibles</CardTitle>
              <CardDescription>
                No se han encontrado proyectos en el sistema.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center py-8">
                <Button 
                  onClick={goToCreateTenant} 
                  className="bg-smartpasses-green hover:bg-smartpasses-green/90 text-white"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Crear Primer Proyecto
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tenants.map(tenant => (
              <Card key={tenant.id} className="overflow-hidden card-glass saas-card">
                <CardHeader className={`border-b tenant-card-header ${tenant.active ? 'bg-smartpasses-blue/10' : 'bg-gray-100'}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="truncate text-smartpasses-dark">{tenant.name}</CardTitle>
                      <CardDescription className="truncate">
                        {tenant.slug}
                      </CardDescription>
                    </div>
                    <Badge 
                      variant={tenant.active ? "default" : "secondary"}
                      className={tenant.active ? 'bg-smartpasses-green text-white' : 'bg-gray-200 text-gray-700'}
                    >
                      {tenant.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="mb-4">
                    <p className="text-sm text-muted-foreground">
                      Creado: {new Date(tenant.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => goToTenantConfig(tenant.id)}
                      className="w-full hover:border-smartpasses-blue hover:text-smartpasses-blue"
                    >
                      <Settings className="mr-1 h-3 w-3" />
                      Configuración
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => goToTenantBranding(tenant.id)}
                      className="w-full hover:border-smartpasses-blue hover:text-smartpasses-blue"
                    >
                      <PaintBucket className="mr-1 h-3 w-3" />
                      Branding
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => goToTenantAdminSetup(tenant.id)}
                      className="w-full hover:border-smartpasses-blue hover:text-smartpasses-blue"
                    >
                      <Users className="mr-1 h-3 w-3" />
                      Admin
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => toggleTenantStatus(tenant.id, tenant.active)}
                      disabled={statusChanging === tenant.id}
                      className={`w-full ${tenant.active 
                        ? 'hover:border-red-500 hover:text-red-500' 
                        : 'hover:border-smartpasses-green hover:text-smartpasses-green'}`}
                    >
                      {statusChanging === tenant.id ? (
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
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}