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
    
    loadProyectos();
  }, []);

  // Función para activar o desactivar un proyecto
  const toggleProyectoStatus = async (id: number, currentStatus: boolean) => {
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
        const updatedProyecto = await response.json();
        
        // Actualizar la lista de proyectos
        setProyectos(prev => 
          prev.map(proyecto => 
            proyecto.id === id ? { ...proyecto, active: activate } : proyecto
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
  const goToCreateProyecto = () => {
    setLocation('/saas/tenants/new');
  };
  
  const goToProyectoConfig = (id: number) => {
    setLocation(`/saas/tenants/${id}`);
  };
  
  const goToProyectoBranding = (id: number) => {
    setLocation(`/saas/tenants/${id}/branding`);
  };
  
  const goToProyectoAdminSetup = (id: number) => {
    setLocation(`/saas/tenants/${id}/admin`);
  };

  return (
    <>
      <SaaSHeader />
      <div className="container mx-auto py-6 bg-pattern saas-container">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl saas-section-title">Gestión de Proyectos</h1>
          <Button onClick={goToCreateProyecto} className="bg-smartpasses-green hover:bg-smartpasses-green/90 text-white shadow-md hover:shadow-lg transition-all hover:-translate-y-1">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Proyecto
          </Button>
        </div>
        
        {loading ? (
          <Card className="card-glass saas-card mx-auto max-w-md">
            <CardContent className="flex flex-col items-center justify-center py-10">
              <div className="relative w-16 h-16 mb-4">
                <div className="absolute top-0 left-0 w-full h-full border-4 border-smartpasses-blue/20 rounded-full"></div>
                <div className="absolute top-0 left-0 w-full h-full border-t-4 border-smartpasses-blue rounded-full animate-spin"></div>
              </div>
              <p className="text-lg text-smartpasses-dark font-medium">Cargando proyectos...</p>
              <p className="text-sm text-muted-foreground mt-2">Obteniendo la lista de proyectos de SmartPasses</p>
            </CardContent>
          </Card>
        ) : proyectos.length === 0 ? (
          <Card className="card-glass saas-card">
            <CardHeader className="proyecto-card-header">
              <CardTitle className="text-smartpasses-dark font-bold">No hay proyectos disponibles</CardTitle>
              <CardDescription>
                No se han encontrado proyectos en el sistema.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center py-8">
                <Button 
                  onClick={goToCreateProyecto} 
                  className="bg-smartpasses-green hover:bg-smartpasses-green/90 text-white shadow-md hover:shadow-lg transition-all hover:-translate-y-1"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Crear Primer Proyecto
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {proyectos.map(proyecto => (
              <Card key={proyecto.id} className="overflow-hidden card-glass saas-card">
                <CardHeader className={`border-b proyecto-card-header ${proyecto.active ? 'bg-smartpasses-blue/20' : 'bg-gray-100'}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="truncate text-smartpasses-dark font-bold">{proyecto.name}</CardTitle>
                      <CardDescription className="truncate">
                        {proyecto.slug}
                      </CardDescription>
                    </div>
                    <Badge 
                      variant={proyecto.active ? "default" : "secondary"}
                      className={proyecto.active ? 'bg-smartpasses-green text-white font-medium' : 'bg-gray-200 text-gray-700'}
                    >
                      {proyecto.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="mb-4">
                    <p className="text-sm text-muted-foreground">
                      Creado: {new Date(proyecto.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => goToProyectoConfig(proyecto.id)}
                      className="w-full hover:bg-smartpasses-blue/10 hover:border-smartpasses-blue hover:text-smartpasses-blue transition-colors"
                    >
                      <Settings className="mr-1 h-3 w-3" />
                      Configuración
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => goToProyectoBranding(proyecto.id)}
                      className="w-full hover:bg-smartpasses-blue/10 hover:border-smartpasses-blue hover:text-smartpasses-blue transition-colors"
                    >
                      <PaintBucket className="mr-1 h-3 w-3" />
                      Branding
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => goToProyectoAdminSetup(proyecto.id)}
                      className="w-full hover:bg-smartpasses-blue/10 hover:border-smartpasses-blue hover:text-smartpasses-blue transition-colors"
                    >
                      <Users className="mr-1 h-3 w-3" />
                      Admin
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => toggleProyectoStatus(proyecto.id, proyecto.active)}
                      disabled={statusChanging === proyecto.id}
                      className={`w-full transition-colors ${proyecto.active 
                        ? 'hover:bg-red-100 hover:border-red-500 hover:text-red-500' 
                        : 'hover:bg-smartpasses-green/10 hover:border-smartpasses-green hover:text-smartpasses-green'}`}
                    >
                      {statusChanging === proyecto.id ? (
                        <span className="flex items-center">
                          <div className="mr-1 h-3 w-3 animate-spin rounded-full border-2 border-t-transparent"></div>
                          Cambiando...
                        </span>
                      ) : proyecto.active ? (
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