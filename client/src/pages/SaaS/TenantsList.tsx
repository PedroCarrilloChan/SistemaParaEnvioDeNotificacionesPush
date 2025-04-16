import React, { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { PlusCircle, Building2, Settings, PowerIcon, ChevronRight, AlertTriangleIcon } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Componentes UI
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent, 
  CardFooter 
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// Interfaces
interface Tenant {
  id: number;
  name: string;
  slug: string;
  apiProgramId: string;
  active: boolean;
  createdAt: string;
}

// Esquema de validación para el formulario de nuevo tenant
const formSchema = z.object({
  name: z.string()
    .min(2, "El nombre del negocio debe tener al menos 2 caracteres"),
  slug: z.string()
    .min(3, "El identificador debe tener al menos 3 caracteres")
    .max(30, "El identificador no puede exceder los 30 caracteres")
    .regex(/^[a-z0-9-]+$/, "El identificador solo puede contener letras minúsculas, números y guiones"),
  apiProgramId: z.string()
    .min(1, "El ID del programa de API es obligatorio"),
});

type FormValues = z.infer<typeof formSchema>;

// Función para generar un slug a partir del nombre
const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export default function TenantsList() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [tenantToToggle, setTenantToToggle] = useState<Tenant | null>(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  // Formulario para nuevo tenant
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      slug: "",
      apiProgramId: "",
    },
  });

  // Obtener la lista de tenants
  const { data: tenants = [], isLoading, refetch } = useQuery({
    queryKey: ['/api/saas/tenants'],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/saas/tenants");
      return response.json();
    }
  });

  // Crear nuevo tenant
  const createTenantMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const response = await apiRequest("POST", "/api/saas/tenants", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Tenant creado",
        description: "El negocio ha sido creado exitosamente.",
        variant: "default",
      });
      setIsDialogOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/saas/tenants'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error al crear el tenant",
        description: error.message || "Ha ocurrido un error al crear el negocio.",
        variant: "destructive",
      });
    }
  });

  // Cambiar estado de activación
  const toggleActivationMutation = useMutation({
    mutationFn: async ({ id, active }: { id: number, active: boolean }) => {
      const endpoint = active ? `/api/saas/tenants/${id}/activate` : `/api/saas/tenants/${id}/deactivate`;
      const response = await apiRequest("POST", endpoint);
      return response.json();
    },
    onSuccess: () => {
      const action = tenantToToggle?.active ? "desactivado" : "activado";
      toast({
        title: `Tenant ${action}`,
        description: `El negocio ha sido ${action} exitosamente.`,
        variant: "default",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/saas/tenants'] });
      setConfirmDialogOpen(false);
      setTenantToToggle(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error al cambiar estado",
        description: error.message || "Ha ocurrido un error al cambiar el estado del negocio.",
        variant: "destructive",
      });
    }
  });

  // Actualizar slug al cambiar el nombre
  const watchName = form.watch("name");
  React.useEffect(() => {
    if (watchName && !form.getValues("slug")) {
      form.setValue("slug", generateSlug(watchName));
    }
  }, [watchName, form]);

  // Manejar creación de tenant
  const onSubmit = (data: FormValues) => {
    createTenantMutation.mutate(data);
  };

  // Confirmar cambio de estado de activación
  const confirmToggleActivation = (tenant: Tenant) => {
    setTenantToToggle(tenant);
    setConfirmDialogOpen(true);
  };

  // Ejecutar cambio de estado
  const executeToggleActivation = () => {
    if (tenantToToggle) {
      toggleActivationMutation.mutate({ 
        id: tenantToToggle.id, 
        active: !tenantToToggle.active 
      });
    }
  };

  // Formatear fecha
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-primary">Gestión de Clientes</h1>
          <p className="text-gray-600 mt-1">
            Administra los clientes y sus configuraciones
          </p>
        </div>
        <Button
          onClick={() => setIsDialogOpen(true)}
          className="flex items-center gap-2"
        >
          <PlusCircle className="h-4 w-4" />
          Nuevo Cliente
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-8">
          <p className="text-gray-500">Cargando clientes...</p>
        </div>
      ) : tenants.length === 0 ? (
        <Card className="border-dashed border-2 p-8">
          <div className="text-center">
            <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No hay clientes registrados</h3>
            <p className="text-gray-500 mb-4">
              Comienza creando tu primer cliente para configurar una instancia del sistema de notificaciones.
            </p>
            <Button
              onClick={() => setIsDialogOpen(true)}
              className="flex items-center gap-2 mx-auto"
            >
              <PlusCircle className="h-4 w-4" />
              Crear Primer Cliente
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tenants.map((tenant: Tenant) => (
            <Card key={tenant.id} className={tenant.active ? "" : "opacity-75"}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-xl">{tenant.name}</CardTitle>
                  <Badge variant={tenant.active ? "default" : "outline"}>
                    {tenant.active ? "Activo" : "Inactivo"}
                  </Badge>
                </div>
                <CardDescription className="flex items-center gap-1">
                  <span className="text-gray-500">ID API:</span> 
                  <code className="text-xs bg-gray-100 px-1 py-0.5 rounded">
                    {tenant.apiProgramId}
                  </code>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-gray-600 mb-2">
                  <span className="font-medium">URL: </span>
                  <code className="text-xs bg-gray-100 px-1 py-0.5 rounded">
                    {tenant.slug}
                  </code>
                </div>
                <div className="text-sm text-gray-600">
                  <span className="font-medium">Creado: </span>
                  {formatDate(tenant.createdAt)}
                </div>
              </CardContent>
              <Separator />
              <CardFooter className="pt-4 flex justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => confirmToggleActivation(tenant)}
                >
                  <PowerIcon className="h-4 w-4 mr-2" />
                  {tenant.active ? "Desactivar" : "Activar"}
                </Button>
                <Link href={`/saas/tenants/${tenant.id}/config`}>
                  <Button variant="default" size="sm" className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Configurar
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Diálogo para nuevo tenant */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear Nuevo Cliente</DialogTitle>
            <DialogDescription>
              Ingresa los datos para crear un nuevo cliente en el sistema.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre del Negocio</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej. iMexico Cancún" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="slug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Identificador URL</FormLabel>
                    <FormControl>
                      <Input placeholder="ej. imexico-cancun" {...field} />
                    </FormControl>
                    <p className="text-xs text-gray-500 mt-1">
                      Este será el identificador único en la URL. Solo letras minúsculas, números y guiones.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="apiProgramId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ID del Programa de API</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej. 5141195649187840" {...field} />
                    </FormControl>
                    <p className="text-xs text-gray-500 mt-1">
                      El ID del programa de la API de notificaciones externa.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={createTenantMutation.isPending}
                >
                  {createTenantMutation.isPending ? "Creando..." : "Crear Cliente"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Diálogo de confirmación para cambiar estado */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {tenantToToggle?.active 
                ? "¿Desactivar cliente?" 
                : "¿Activar cliente?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {tenantToToggle?.active
                ? `Esta acción desactivará el cliente "${tenantToToggle?.name}". Las notificaciones programadas no se enviarán y los usuarios no podrán acceder al sistema.`
                : `Esta acción activará el cliente "${tenantToToggle?.name}". Los usuarios podrán acceder al sistema y las notificaciones programadas se enviarán.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={executeToggleActivation}
              className={tenantToToggle?.active ? "bg-red-500 hover:bg-red-600" : ""}
            >
              {tenantToToggle?.active ? "Desactivar" : "Activar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}