import { useState, useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLocation, useParams } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  ArrowLeft, 
  PaintBucket, 
  Users, 
  Power, 
  PowerOff, 
  Settings,
  ExternalLink,
  Trash2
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
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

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
    setLocation('/saas/proyectos');
  };
  
  const goToEditProyecto = () => {
    setLocation(`/saas/proyectos/${tenantId}/edit`);
  };
  
  const goToProyectoBranding = () => {
    setLocation(`/saas/proyectos/${tenantId}/branding`);
  };
  
  const goToProyectoUsers = () => {
    setLocation(`/saas/proyectos/${tenantId}/users`);
  };
  
  const goToCreateAdmin = () => {
    setLocation(`/saas/proyectos/${tenantId}/admin`);
  };

  // Función para eliminar el proyecto
  const deleteProyecto = async () => {
    if (!tenant) return;
    
    try {
      setDeleting(true);
      
      const response = await fetch(`/api/saas/tenants/${tenantId}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        toast({
          title: 'Proyecto Eliminado',
          description: 'El proyecto ha sido eliminado permanentemente',
          className: 'bg-smartpasses-blue/20 border-smartpasses-blue text-smartpasses-dark'
        });
        
        // Redirigir a la lista de proyectos
        setTimeout(() => {
          setLocation('/saas/tenants');
        }, 1500);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al eliminar el proyecto');
      }
    } catch (error: any) {
      console.error('Error al eliminar proyecto:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudo eliminar el proyecto'
      });
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  };
  
  // Generar enlace al proyecto
  const proyectoUrl = tenant ? `/proyecto/${tenant.slug}` : '#';

  return (
    <div className="container mx-auto py-6 bg-pattern saas-container">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center">
          <Button variant="ghost" size="icon" onClick={goToProyectosList} className="mr-4 hover:bg-smartpasses-blue/10 hover:text-smartpasses-blue">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl saas-section-title">
            Configuración de Proyecto
            {tenant && ` - ${tenant.name}`}
          </h1>
        </div>
        {tenant && (
          <Badge 
            variant={tenant.active ? "default" : "secondary"} 
            className={tenant.active 
              ? "text-base py-1 px-3 bg-smartpasses-green text-white font-medium" 
              : "text-base py-1 px-3 bg-gray-200 text-gray-700"
            }
          >
            {tenant.active ? 'Activo' : 'Inactivo'}
          </Badge>
        )}
      </div>
      
      {loading ? (
        <Card className="card-glass saas-card mx-auto max-w-md">
          <CardContent className="flex flex-col items-center justify-center py-10">
            <div className="relative w-16 h-16 mb-4">
              <div className="absolute top-0 left-0 w-full h-full border-4 border-smartpasses-blue/20 rounded-full"></div>
              <div className="absolute top-0 left-0 w-full h-full border-t-4 border-smartpasses-blue rounded-full animate-spin"></div>
            </div>
            <p className="text-lg text-smartpasses-dark font-medium">Cargando configuración...</p>
            <p className="text-sm text-muted-foreground mt-2">Obteniendo datos del proyecto</p>
          </CardContent>
        </Card>
      ) : tenant ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="card-glass saas-card">
            <CardHeader className="proyecto-card-header">
              <CardTitle className="text-smartpasses-dark font-bold">Información General</CardTitle>
              <CardDescription>
                Detalles básicos del proyecto
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Nombre</h3>
                <p className="text-lg font-semibold text-smartpasses-dark">{tenant.name}</p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Identificador (slug)</h3>
                <p className="text-lg font-semibold text-smartpasses-dark">{tenant.slug}</p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">ID de API de Notificaciones</h3>
                <p className="text-lg font-semibold text-smartpasses-dark">{tenant.notificationApiId || '-'}</p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Fecha de Creación</h3>
                <p className="text-lg font-semibold text-smartpasses-dark">
                  {new Date(tenant.createdAt).toLocaleDateString()}
                </p>
              </div>
              
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Estado</h3>
                <div className="flex items-center mt-1">
                  <Badge 
                    variant={tenant.active ? "default" : "secondary"} 
                    className={tenant.active 
                      ? "mr-2 bg-smartpasses-green text-white" 
                      : "mr-2 bg-gray-200 text-gray-700"
                    }
                  >
                    {tenant.active ? 'Activo' : 'Inactivo'}
                  </Badge>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={toggleProyectoStatus}
                    disabled={statusChanging}
                    className={tenant.active 
                      ? "hover:bg-red-100 hover:border-red-500 hover:text-red-500 transition-colors" 
                      : "hover:bg-smartpasses-green/10 hover:border-smartpasses-green hover:text-smartpasses-green transition-colors"
                    }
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
                    <Button 
                      variant="outline" 
                      size="sm" 
                      asChild
                      className="hover:bg-smartpasses-blue/10 hover:border-smartpasses-blue hover:text-smartpasses-blue transition-colors"
                    >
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
              <Button 
                variant="outline" 
                onClick={goToEditProyecto} 
                className="w-full hover:bg-smartpasses-blue/10 hover:border-smartpasses-blue hover:text-smartpasses-blue transition-colors"
              >
                <Settings className="mr-2 h-4 w-4" />
                Editar Configuración
              </Button>
            </CardFooter>
          </Card>
          
          <div className="space-y-6">
            <Card className="card-glass saas-card">
              <CardHeader className="proyecto-card-header">
                <CardTitle className="text-smartpasses-dark font-bold">Administración de Usuarios</CardTitle>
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
                        <Badge 
                          variant={adminInfo.hasAdmin ? "default" : "destructive"} 
                          className={adminInfo.hasAdmin 
                            ? "mr-2 bg-smartpasses-green text-white" 
                            : "mr-2 bg-red-500 text-white"
                          }
                        >
                          {adminInfo.hasAdmin ? 'Configurado' : 'No Configurado'}
                        </Badge>
                        {!adminInfo.hasAdmin && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={goToCreateAdmin}
                            className="hover:bg-smartpasses-blue/10 hover:border-smartpasses-blue hover:text-smartpasses-blue"
                          >
                            Crear Admin
                          </Button>
                        )}
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground">Total de Usuarios</h3>
                      <p className="text-lg font-semibold text-smartpasses-dark">{adminInfo.totalUsers}</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    <div className="relative w-12 h-12 mx-auto mb-3">
                      <div className="absolute top-0 left-0 w-full h-full border-4 border-smartpasses-blue/20 rounded-full"></div>
                      <div className="absolute top-0 left-0 w-full h-full border-t-4 border-smartpasses-blue rounded-full animate-spin"></div>
                    </div>
                    Cargando información de usuarios...
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <Button 
                  variant="outline" 
                  className="w-full hover:bg-smartpasses-blue/10 hover:border-smartpasses-blue hover:text-smartpasses-blue transition-colors"
                  onClick={goToProyectoUsers}
                  disabled={!adminInfo?.hasAdmin}
                >
                  <Users className="mr-2 h-4 w-4" />
                  Gestionar Usuarios
                </Button>
              </CardFooter>
            </Card>
            
            <Card className="card-glass saas-card">
              <CardHeader className="proyecto-card-header">
                <CardTitle className="text-smartpasses-dark font-bold">Personalización</CardTitle>
                <CardDescription>
                  Configura la apariencia visual del proyecto
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-4">
                  <div className="mb-5 flex justify-center">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-r from-smartpasses-blue to-smartpasses-green flex items-center justify-center shadow-lg">
                      <PaintBucket className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <p className="mb-4 text-smartpasses-dark">
                    Personaliza los colores, logo y otros elementos visuales
                    para este proyecto.
                  </p>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  variant="outline" 
                  className="w-full hover:bg-smartpasses-blue/10 hover:border-smartpasses-blue hover:text-smartpasses-blue transition-colors" 
                  onClick={goToProyectoBranding}
                >
                  <PaintBucket className="mr-2 h-4 w-4" />
                  Configurar Branding
                </Button>
              </CardFooter>
            </Card>

            <Card className="card-glass saas-card border-red-300">
              <CardHeader className="proyecto-card-header bg-red-50">
                <CardTitle className="text-red-800 font-bold">Acciones Peligrosas</CardTitle>
                <CardDescription className="text-red-600">
                  Opciones de administración con riesgo de pérdida de datos
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-red-600 mb-2">Zona Peligrosa</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Las siguientes acciones son irreversibles y pueden causar pérdida de datos.
                      Asegúrate de entender las consecuencias antes de continuar.
                    </p>
                    
                    <Button 
                      variant="outline" 
                      className="w-full bg-white border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-500 transition-colors"
                      onClick={() => setDeleteDialogOpen(true)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Eliminar Proyecto
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogContent className="card-glass">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-smartpasses-dark">¿Eliminar proyecto?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta acción no se puede deshacer. Se eliminará permanentemente el proyecto 
                  <span className="font-medium text-red-600"> {tenant.name} </span> 
                  y todos sus datos asociados, incluyendo usuarios, notificaciones y configuraciones.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel
                  className="border-gray-300 hover:bg-gray-100 hover:text-gray-800"
                  disabled={deleting}
                >
                  Cancelar
                </AlertDialogCancel>
                <AlertDialogAction
                  className="bg-red-600 text-white hover:bg-red-700"
                  onClick={(e) => {
                    e.preventDefault();
                    deleteProyecto();
                  }}
                  disabled={deleting}
                >
                  {deleting ? (
                    <span className="flex items-center">
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"></div>
                      Eliminando...
                    </span>
                  ) : (
                    "Eliminar Proyecto"
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ) : (
        <Card className="card-glass saas-card mx-auto max-w-md">
          <CardHeader className="proyecto-card-header">
            <CardTitle className="text-smartpasses-dark font-bold">Error de carga</CardTitle>
            <CardDescription>No se pudo cargar la información del proyecto</CardDescription>
          </CardHeader>
          <CardContent className="text-center py-8">
            <div className="mb-6 flex justify-center">
              <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            <p className="text-muted-foreground">No se pudo cargar la información del proyecto solicitado</p>
          </CardContent>
          <CardFooter>
            <Button 
              variant="outline" 
              onClick={goToProyectosList} 
              className="w-full hover:bg-smartpasses-blue/10 hover:border-smartpasses-blue hover:text-smartpasses-blue"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver a la lista de proyectos
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}