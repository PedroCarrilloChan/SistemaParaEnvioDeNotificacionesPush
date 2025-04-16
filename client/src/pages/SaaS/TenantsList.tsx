import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Table, 
  TableBody, 
  TableCaption, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { PlusCircle, Edit, Power, PowerOff, ExternalLink, Users } from 'lucide-react';

interface Tenant {
  id: number;
  name: string;
  slug: string;
  active: boolean;
  createdAt: string;
  notificationApiId?: string | null;
}

export default function TenantsList() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  // Función para cargar los tenants
  const loadTenants = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/saas/tenants', {
        credentials: 'include' // Para incluir la cookie de sesión
      });
      
      if (response.ok) {
        const data = await response.json();
        setTenants(data);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al cargar los tenants');
      }
    } catch (error: any) {
      console.error('Error cargando tenants:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudieron cargar los tenants'
      });
    } finally {
      setLoading(false);
    }
  };

  // Cargar tenants al montar el componente
  useEffect(() => {
    loadTenants();
  }, []);

  // Función para activar o desactivar un tenant
  const toggleTenantStatus = async (id: number, activate: boolean) => {
    try {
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
        toast({
          title: activate ? 'Tenant Activado' : 'Tenant Desactivado',
          description: activate 
            ? 'El tenant ha sido activado con éxito' 
            : 'El tenant ha sido desactivado con éxito'
        });
        
        // Recargar la lista de tenants
        loadTenants();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al cambiar el estado del tenant');
      }
    } catch (error: any) {
      console.error('Error al cambiar estado:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'No se pudo cambiar el estado del tenant'
      });
    }
  };

  // Función para ir a la página de configuración de tenant
  const goToTenantConfig = (id: number) => {
    setLocation(`/saas/tenants/${id}`);
  };

  // Función para ir a la página de creación de tenant
  const goToCreateTenant = () => {
    setLocation('/saas/tenants/new');
  };

  // Función para ir a la página de gestión de usuarios del tenant
  const goToTenantUsers = (id: number) => {
    setLocation(`/saas/tenants/${id}/users`);
  };

  // Filtrar tenants según la pestaña activa
  const filteredTenants = activeTab === 'active'
    ? tenants.filter(tenant => tenant.active)
    : activeTab === 'inactive'
      ? tenants.filter(tenant => !tenant.active)
      : tenants;

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Gestión de Tenants</h1>
        <Button onClick={goToCreateTenant}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Nuevo Tenant
        </Button>
      </div>
      
      <Tabs defaultValue="all" onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="all">Todos</TabsTrigger>
          <TabsTrigger value="active">Activos</TabsTrigger>
          <TabsTrigger value="inactive">Inactivos</TabsTrigger>
        </TabsList>
        
        <TabsContent value={activeTab}>
          <Card>
            <CardHeader>
              <CardTitle>Listado de Tenants</CardTitle>
              <CardDescription>
                {activeTab === 'active' 
                  ? 'Tenants activos en la plataforma'
                  : activeTab === 'inactive'
                    ? 'Tenants inactivos en la plataforma'
                    : 'Todos los tenants registrados en la plataforma'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center my-8">
                  <div className="flex flex-col items-center">
                    <div className="border-t-4 border-blue-500 rounded-full w-12 h-12 animate-spin"></div>
                    <p className="mt-4 text-gray-600">Cargando tenants...</p>
                  </div>
                </div>
              ) : filteredTenants.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No hay tenants {activeTab !== 'all' ? (activeTab === 'active' ? 'activos' : 'inactivos') : ''} para mostrar</p>
                </div>
              ) : (
                <Table>
                  <TableCaption>Listado de tenants {activeTab !== 'all' ? (activeTab === 'active' ? 'activos' : 'inactivos') : ''}</TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Slug</TableHead>
                      <TableHead>API ID</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Creado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTenants.map((tenant) => (
                      <TableRow key={tenant.id}>
                        <TableCell className="font-medium">{tenant.id}</TableCell>
                        <TableCell>{tenant.name}</TableCell>
                        <TableCell>{tenant.slug}</TableCell>
                        <TableCell>{tenant.notificationApiId || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={tenant.active ? "default" : "secondary"}>
                            {tenant.active ? 'Activo' : 'Inactivo'}
                          </Badge>
                        </TableCell>
                        <TableCell>{new Date(tenant.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="icon" onClick={() => goToTenantConfig(tenant.id)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="icon" onClick={() => goToTenantUsers(tenant.id)}>
                              <Users className="h-4 w-4" />
                            </Button>
                            {tenant.active ? (
                              <Button 
                                variant="outline" 
                                size="icon" 
                                onClick={() => toggleTenantStatus(tenant.id, false)}
                              >
                                <PowerOff className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button 
                                variant="outline" 
                                size="icon" 
                                onClick={() => toggleTenantStatus(tenant.id, true)}
                              >
                                <Power className="h-4 w-4" />
                              </Button>
                            )}
                            {tenant.active && (
                              <Button variant="outline" size="icon" asChild>
                                <a href={`/tenant/${tenant.slug}`} target="_blank" rel="noopener noreferrer">
                                  <ExternalLink className="h-4 w-4" />
                                </a>
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}