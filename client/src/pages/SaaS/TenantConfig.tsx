import React, { useState } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, 
  Palette, 
  Building, 
  Check, 
  Image,
  UserPlus,
  UploadCloud,
  Loader2,
  User,
  AlertTriangle
} from "lucide-react";

// Componentes UI
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Interfaces
interface Tenant {
  id: number;
  name: string;
  slug: string;
  apiProgramId: string;
  active: boolean;
  createdAt: string;
}

interface TenantBranding {
  id: number;
  tenantId: number;
  primaryColor: string;
  logoUrl: string | null;
  companyName: string;
  updatedAt: string;
}

// Esquema de validación para el formulario de branding
const brandingFormSchema = z.object({
  primaryColor: z.string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "El color debe estar en formato hexadecimal (ej: #0F172A)"),
  logoUrl: z.string().url("Debe ser una URL válida").optional().or(z.literal("")),
  companyName: z.string()
    .min(2, "El nombre de la empresa debe tener al menos 2 caracteres"),
});

// Esquema para crear el primer administrador
const adminFormSchema = z.object({
  username: z.string()
    .min(3, "El nombre de usuario debe tener al menos 3 caracteres")
    .max(30, "El nombre de usuario no puede exceder los 30 caracteres")
    .regex(/^[a-zA-Z0-9_]+$/, "El nombre de usuario solo puede contener letras, números y guiones bajos"),
  password: z.string()
    .min(6, "La contraseña debe tener al menos 6 caracteres"),
  name: z.string()
    .min(2, "El nombre debe tener al menos 2 caracteres"),
});

type BrandingFormValues = z.infer<typeof brandingFormSchema>;
type AdminFormValues = z.infer<typeof adminFormSchema>;

export default function TenantConfig() {
  const { toast } = useToast();
  const [, params] = useRoute<{ tenantId: string }>("/saas/tenants/:tenantId/config");
  const tenantId = params ? parseInt(params.tenantId) : 0;
  const [isAdminDialogOpen, setIsAdminDialogOpen] = useState(false);
  
  // Formulario para branding
  const brandingForm = useForm<BrandingFormValues>({
    resolver: zodResolver(brandingFormSchema),
    defaultValues: {
      primaryColor: "#0F172A",
      logoUrl: "",
      companyName: "",
    },
  });

  // Formulario para admin
  const adminForm = useForm<AdminFormValues>({
    resolver: zodResolver(adminFormSchema),
    defaultValues: {
      username: "",
      password: "",
      name: "",
    },
  });

  // Obtener información del tenant
  const { data: tenant, isLoading: isLoadingTenant } = useQuery({
    queryKey: [`/api/saas/tenants/${tenantId}`],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/saas/tenants/${tenantId}`);
      return response.json();
    },
    enabled: !!tenantId,
  });

  // Obtener branding del tenant
  const { data: branding, isLoading: isLoadingBranding } = useQuery({
    queryKey: [`/api/saas/tenants/${tenantId}/branding`],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/saas/tenants/${tenantId}/branding`);
      return response.json();
    },
    enabled: !!tenantId,
  });
  
  // Efecto para actualizar el formulario cuando se carguen los datos de branding
  React.useEffect(() => {
    if (branding) {
      brandingForm.reset({
        primaryColor: branding.primaryColor || "#0F172A",
        logoUrl: branding.logoUrl || "",
        companyName: branding.companyName || "",
      });
    }
  }, [branding, brandingForm]);

  // Verificar si el tenant tiene al menos un administrador
  const { data: hasAdmin, isLoading: isLoadingAdmin } = useQuery({
    queryKey: [`/api/saas/tenants/${tenantId}/has-admin`],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/saas/tenants/${tenantId}/has-admin`);
      return response.json();
    },
    enabled: !!tenantId,
  });

  // Actualizar branding
  const updateBrandingMutation = useMutation({
    mutationFn: async (data: BrandingFormValues) => {
      const response = await apiRequest("PUT", `/api/saas/tenants/${tenantId}/branding`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Configuración actualizada",
        description: "El branding ha sido actualizado exitosamente.",
        variant: "default",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/saas/tenants/${tenantId}/branding`] });
    },
    onError: (error: any) => {
      toast({
        title: "Error al actualizar",
        description: error.message || "Ha ocurrido un error al actualizar el branding.",
        variant: "destructive",
      });
    }
  });

  // Crear administrador
  const createAdminMutation = useMutation({
    mutationFn: async (data: AdminFormValues) => {
      const response = await apiRequest("POST", `/api/saas/tenants/${tenantId}/admin`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Administrador creado",
        description: "El usuario administrador ha sido creado exitosamente.",
        variant: "default",
      });
      setIsAdminDialogOpen(false);
      adminForm.reset();
      queryClient.invalidateQueries({ queryKey: [`/api/saas/tenants/${tenantId}/has-admin`] });
    },
    onError: (error: any) => {
      toast({
        title: "Error al crear administrador",
        description: error.message || "Ha ocurrido un error al crear el administrador.",
        variant: "destructive",
      });
    }
  });

  // Manejar envío del formulario de branding
  const onSubmitBranding = (data: BrandingFormValues) => {
    updateBrandingMutation.mutate(data);
  };

  // Manejar envío del formulario de administrador
  const onSubmitAdmin = (data: AdminFormValues) => {
    createAdminMutation.mutate(data);
  };

  if (isLoadingTenant) {
    return (
      <div className="container mx-auto p-6 text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
        <p className="mt-2 text-gray-600">Cargando información del cliente...</p>
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="container mx-auto p-6 text-center">
        <p className="text-red-500">Cliente no encontrado</p>
        <Link href="/saas/tenants">
          <Button variant="link" className="mt-2">
            Volver a la lista de clientes
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center mb-6">
        <Link href="/saas/tenants">
          <Button variant="ghost" className="mr-2">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-primary">Configuración de {tenant.name}</h1>
      </div>

      <Tabs defaultValue="branding" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="branding" className="flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Branding
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Usuarios
          </TabsTrigger>
        </TabsList>

        <TabsContent value="branding">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Configuración de Branding
              </CardTitle>
              <CardDescription>
                Personaliza la apariencia del sistema para este cliente.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingBranding ? (
                <div className="text-center py-4">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                  <p className="mt-2 text-sm text-gray-500">Cargando configuración...</p>
                </div>
              ) : (
                <Form {...brandingForm}>
                  <form onSubmit={brandingForm.handleSubmit(onSubmitBranding)} className="space-y-6">
                    <FormField
                      control={brandingForm.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre de la Empresa</FormLabel>
                          <FormControl>
                            <Input placeholder="Ej. iMexico Real Estate" {...field} />
                          </FormControl>
                          <FormDescription>
                            Este nombre se mostrará en la interfaz del sistema.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={brandingForm.control}
                      name="primaryColor"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Color Primario</FormLabel>
                          <div className="flex items-center gap-3">
                            <div 
                              className="w-10 h-10 rounded-full border" 
                              style={{ backgroundColor: field.value }}
                            />
                            <FormControl>
                              <Input type="text" {...field} />
                            </FormControl>
                            <input 
                              type="color" 
                              value={field.value}
                              onChange={(e) => field.onChange(e.target.value)}
                              className="w-10 h-10 cursor-pointer"
                            />
                          </div>
                          <FormDescription>
                            Código hexadecimal del color principal (ej: #0F172A).
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={brandingForm.control}
                      name="logoUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>URL del Logo</FormLabel>
                          <FormControl>
                            <div className="flex gap-3">
                              <Input placeholder="https://ejemplo.com/logo.png" {...field} />
                              {field.value && (
                                <div
                                  className="w-10 h-10 border rounded-md flex items-center justify-center bg-gray-50"
                                >
                                  <img
                                    src={field.value}
                                    alt="Logo preview"
                                    className="max-w-full max-h-full p-1"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMi44NTcgMjFoMTguMjg2YTEgMSAwIDAgMCAuODU3LTEuNWwtOS4xNDMtMTVhMSAxIDAgMCAwLTEuNzE0IDBsLTkuMTQzIDE1QTEgMSAwIDAgMCAyLjg1NyAyMVpNMTIgMTZhMSAxIDAgMSAwIDAgMiAxIDEgMCAwIDAgMC0yWm0tMS0yVjloMnY1aC0yWiIgZmlsbD0iI2JjYmRiZiI+PC9wYXRoPjwvc3ZnPg==';
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </FormControl>
                          <FormDescription>
                            URL a la imagen del logo de la empresa. Debe ser accesible públicamente.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="bg-gray-50 p-4 rounded-md mt-6">
                      <h3 className="text-sm font-medium mb-2">Vista Previa</h3>
                      <div 
                        className="rounded-md p-4 flex items-center gap-4" 
                        style={{ 
                          backgroundColor: brandingForm.watch("primaryColor") || "#0F172A",
                          color: '#FFFFFF'
                        }}
                      >
                        {brandingForm.watch("logoUrl") ? (
                          <img 
                            src={brandingForm.watch("logoUrl")} 
                            alt="Logo" 
                            className="h-8 max-w-[120px] bg-white rounded-sm p-1" 
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMi44NTcgMjFoMTguMjg2YTEgMSAwIDAgMCAuODU3LTEuNWwtOS4xNDMtMTVhMSAxIDAgMCAwLTEuNzE0IDBsLTkuMTQzIDE1QTEgMSAwIDAgMCAyLjg1NyAyMVpNMTIgMTZhMSAxIDAgMSAwIDAgMiAxIDEgMCAwIDAgMC0yWm0tMS0yVjloMnY1aC0yWiIgZmlsbD0iI2JjYmRiZiI+PC9wYXRoPjwvc3ZnPg==';
                            }}
                          />
                        ) : (
                          <Building className="h-6 w-6" />
                        )}
                        <span className="font-medium text-white">
                          {brandingForm.watch("companyName") || "Nombre de la Empresa"}
                        </span>
                      </div>
                    </div>
                  </form>
                </Form>
              )}
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button
                type="button"
                onClick={brandingForm.handleSubmit(onSubmitBranding)}
                disabled={updateBrandingMutation.isPending}
              >
                {updateBrandingMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Guardar Cambios
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Usuarios y Accesos
              </CardTitle>
              <CardDescription>
                Administra los usuarios que podrán acceder al sistema de notificaciones de este cliente.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingAdmin ? (
                <div className="text-center py-4">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                  <p className="mt-2 text-sm text-gray-500">Verificando usuarios...</p>
                </div>
              ) : !hasAdmin?.hasAdmin ? (
                <div className="bg-amber-50 border border-amber-200 rounded-md p-4 text-amber-800">
                  <div className="flex items-start">
                    <AlertTriangle className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-medium">No hay administrador configurado</h3>
                      <p className="text-sm mt-1">
                        Para que este cliente pueda acceder al sistema, necesitas crear un primer usuario administrador.
                      </p>
                      <Button 
                        onClick={() => setIsAdminDialogOpen(true)}
                        className="mt-3"
                      >
                        <UserPlus className="h-4 w-4 mr-2" />
                        Crear Administrador
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-green-50 border border-green-200 rounded-md p-4 text-green-800">
                  <div className="flex items-start">
                    <Check className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-medium">Administrador configurado</h3>
                      <p className="text-sm mt-1">
                        Ya existe al menos un usuario administrador para este cliente.
                      </p>
                      <p className="text-sm mt-2">
                        Para gestionar más usuarios, inicia sesión directamente en la instancia del cliente.
                      </p>
                      <Button 
                        variant="outline"
                        className="mt-3"
                        onClick={() => {
                          // Obtener URL base actual
                          const baseUrl = window.location.origin;
                          // Abrir en nueva pestaña
                          window.open(`${baseUrl}/${tenant.slug}/login`, '_blank');
                        }}
                      >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Ir a la instancia del cliente
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Diálogo para crear administrador */}
      <Dialog open={isAdminDialogOpen} onOpenChange={setIsAdminDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear Administrador</DialogTitle>
            <DialogDescription>
              Crea el primer usuario administrador para la instancia de {tenant?.name}.
            </DialogDescription>
          </DialogHeader>

          <Form {...adminForm}>
            <form onSubmit={adminForm.handleSubmit(onSubmitAdmin)} className="space-y-4">
              <FormField
                control={adminForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre Completo</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej. Juan Pérez" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={adminForm.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre de Usuario</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej. juanperez" {...field} />
                    </FormControl>
                    <FormDescription>
                      Solo letras, números y guiones bajos.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={adminForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contraseña</FormLabel>
                    <FormControl>
                      <Input type="password" {...field} />
                    </FormControl>
                    <FormDescription>
                      Mínimo 6 caracteres.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAdminDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={createAdminMutation.isPending}
                >
                  {createAdminMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creando...
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4 mr-2" />
                      Crear Administrador
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}