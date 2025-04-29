import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { UseMutationOptions } from '@tanstack/react-query';
import { 
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage 
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { 
  User, UsersIcon, Shield, UserPlus, Edit, Trash2, 
  AlertCircle, MoreVertical
} from 'lucide-react';
import { HeaderWithAuth } from '@/components/HeaderWithAuth';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { apiRequest } from '@/lib/queryClient';
import { useLocation } from 'wouter';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Esquema de validación del formulario para crear usuarios
const formSchema = z.object({
  username: z.string().min(3, {
    message: 'El nombre de usuario debe tener al menos 3 caracteres',
  }),
  name: z.string().min(2, {
    message: 'El nombre debe tener al menos 2 caracteres',
  }),
  password: z.string().min(6, {
    message: 'La contraseña debe tener al menos 6 caracteres',
  }),
  role: z.enum(['admin', 'user'], {
    required_error: 'Por favor selecciona un rol',
  }),
  // Campo oculto para el tenantId que se agregará programáticamente
  tenantId: z.number().optional(),
});

// Esquema de validación para editar usuarios (password opcional)
const editFormSchema = z.object({
  username: z.string().min(3, {
    message: 'El nombre de usuario debe tener al menos 3 caracteres',
  }),
  name: z.string().min(2, {
    message: 'El nombre debe tener al menos 2 caracteres',
  }),
  password: z.string().min(6, {
    message: 'La contraseña debe tener al menos 6 caracteres',
  }).optional().or(z.string().length(0)),
  role: z.enum(['admin', 'user'], {
    required_error: 'Por favor selecciona un rol',
  }),
});

type FormValues = z.infer<typeof formSchema>;
type EditFormValues = z.infer<typeof editFormSchema>;

interface User {
  id: number;
  username: string;
  name: string;
  role: string;
  createdAt: string;
  tenantId: number;
}

interface TenantUserManagementProps {
  tenantSlug?: string;
  tenantId?: number;
}

export default function TenantUserManagement({ tenantSlug, tenantId }: TenantUserManagementProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  // Estados para edición y eliminación de usuarios
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  
  // Form para editar usuario
  const editForm = useForm<EditFormValues>({
    resolver: zodResolver(editFormSchema),
    defaultValues: {
      username: '',
      name: '',
      password: '',
      role: 'user',
    },
  });

  // Consulta para obtener usuarios
  const { data: users = [], isLoading } = useQuery({
    queryKey: tenantId ? ['/api/tenants', tenantId, 'users'] : ['/api/users'],
    queryFn: async ({ queryKey }) => {
      let url = '/api/users';
      if (tenantId) {
        url = `/api/tenants/${tenantId}/users`;
      } else if (tenantSlug) {
        // Si tenemos slug pero no ID, obtenemos usuarios por el slug
        url = `/api/tenants/${tenantSlug}/users-by-slug`;
      }
      
      const response = await fetch(url);
      if (response.ok) {
        return response.json();
      }
      throw new Error('Error al cargar usuarios');
    },
    refetchOnWindowFocus: false
  });

  // Asegurar que el tenantId siempre es un número si existe
  const numericTenantId = tenantId ? Number(tenantId) : undefined;
  
  // Comprobar y mostrar el tenantId para depuración
  // Validación mejorada de tenantId
  useEffect(() => {
    // Mostrar información sobre el tenant al iniciar o cuando cambie el tenantId
    if (tenantId) {
      const numericId = Number(tenantId);
      console.log('COMPONENTE USUARIO - TenantId recibido:', tenantId, typeof tenantId);
      console.log('COMPONENTE USUARIO - TenantId como número:', numericId, typeof numericId);
      console.log('COMPONENTE USUARIO - TenantSlug asociado:', tenantSlug);
      
      // Si hay un problema con el ID, mostrar una alerta
      if (isNaN(numericId) || numericId <= 0) {
        console.error('ID del proyecto inválido. Esto causará problemas al crear usuarios');
        toast({
          title: 'Error de configuración',
          description: 'El ID del proyecto no es válido. Contacte al soporte técnico.',
          variant: 'destructive',
        });
      }
    } else {
      console.warn('COMPONENTE USUARIO - No se recibió tenantId como prop. Esto causará errores en la creación de usuarios');
      
      // Si estamos en contexto de proyecto pero sin ID, mostrar advertencia
      if (tenantSlug) {
        toast({
          title: 'Error de configuración',
          description: 'No se pudo determinar el ID del proyecto. Contacte al soporte técnico.',
          variant: 'destructive',
        });
      }
    }
  }, [tenantId, tenantSlug, toast]);
  
  // Form setup
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      name: '',
      password: '',
      role: 'user',
      tenantId: numericTenantId,
    },
  });

  // Función para crear usuario (simplificada para garantizar el uso de la ruta correcta)
  const createUser = async (data: FormValues) => {
    // SOLUCIÓN DIRECTA: Si estamos en un proyecto, usamos SIEMPRE la ruta específica para ese proyecto
    if (tenantId) {
      // Convertir a número explícitamente
      const numericTenantId = Number(tenantId);
      
      // Crear una copia limpia de los datos para enviar
      const dataToSend = {
        username: data.username,
        name: data.name,
        password: data.password,
        role: data.role,
        // El tenantId lo extraerá el servidor directamente de la URL
      };
      
      console.log('INTENTANDO RUTA CORRECTA con tenantId en URL:', numericTenantId);
      
      // Usamos la ruta de proyecto específica, NO enviamos tenantId en el body
      return await apiRequest(
        'POST',
        `/api/tenants/${numericTenantId}/users`,
        dataToSend
      );
    } else {
      // Caso para administradores globales (poco común)
      return await apiRequest(
        'POST',
        '/api/auth/register',
        data
      );
    }
  };
  
  // Función para editar usuario
  const updateUser = async (userId: number, data: EditFormValues) => {
    // Si el campo password está vacío, lo eliminamos para no enviarlo
    const dataToSend = { ...data };
    if (!dataToSend.password) {
      delete dataToSend.password;
    }
    
    const tenantIdToUse = tenantId ? tenantId : 
                          (selectedUser?.tenantId ? selectedUser.tenantId : undefined);
                          
    if (!tenantIdToUse) {
      throw new Error('No se pudo determinar el tenant');
    }
    
    return await apiRequest(
      'PUT',
      `/api/tenants/${tenantIdToUse}/users/${userId}`,
      dataToSend
    );
  };
  
  // Función para eliminar usuario
  const deleteUser = async (userId: number) => {
    const tenantIdToUse = tenantId ? tenantId : 
                          (selectedUser?.tenantId ? selectedUser.tenantId : undefined);
                          
    if (!tenantIdToUse) {
      throw new Error('No se pudo determinar el tenant');
    }
    
    return await apiRequest(
      'DELETE',
      `/api/tenants/${tenantIdToUse}/users/${userId}`,
      {}
    );
  };
  
  // Mutation para crear usuario - SOLUCIÓN DIRECTA
  const createUserMutation = useMutation({
    // Usando una función directamente en lugar de una referencia
    mutationFn: async (data: FormValues) => {
      try {
        // Forzar el uso de la ruta correcta independientemente de otras lógicas
        if (!tenantId) {
          throw new Error("No se pudo determinar el ID del proyecto. Esta página solo debe usarse dentro del contexto de un proyecto.");
        }
        
        // Utilizar directamente fetch en lugar de apiRequest para máximo control
        console.log('LLAMANDO DIRECTAMENTE AL ENDPOINT CORRECTO');
        
        const numericTenantId = Number(tenantId);
        const url = `/api/tenants/${numericTenantId}/users`;
        
        // No incluimos tenantId en el cuerpo
        const cleanData = {
          username: data.username,
          name: data.name,
          password: data.password,
          role: data.role
        };
        
        console.log('URL exacta:', url);
        console.log('Datos enviados:', { ...cleanData, password: '****' });
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(cleanData),
          credentials: 'include'
        });
        
        const responseData = await response.json();
        
        if (!response.ok) {
          throw new Error(responseData.message || 'Error al crear usuario');
        }
        
        return responseData;
      } catch (error: any) {
        console.error("Error detallado:", error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: 'Usuario creado',
        description: 'El usuario ha sido creado correctamente',
      });
      form.reset();
      // Invalidar consulta para refrescar la lista
      if (tenantId) {
        queryClient.invalidateQueries({ queryKey: ['/api/tenants', tenantId, 'users'] });
      } else {
        queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Error al crear el usuario',
        variant: 'destructive',
      });
    },
  });
  
  // Mutation para editar usuario
  const updateUserMutation = useMutation({
    mutationFn: ({ userId, data }: { userId: number, data: EditFormValues }) => 
      updateUser(userId, data),
    onSuccess: () => {
      toast({
        title: 'Usuario actualizado',
        description: 'El usuario ha sido actualizado correctamente',
      });
      setEditDialogOpen(false);
      // Invalidar consulta para refrescar la lista
      if (tenantId) {
        queryClient.invalidateQueries({ queryKey: ['/api/tenants', tenantId, 'users'] });
      } else {
        queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Error al actualizar el usuario',
        variant: 'destructive',
      });
    },
  });
  
  // Mutation para eliminar usuario
  const deleteUserMutation = useMutation({
    mutationFn: (userId: number) => deleteUser(userId),
    onSuccess: () => {
      toast({
        title: 'Usuario eliminado',
        description: 'El usuario ha sido eliminado correctamente',
      });
      setDeleteDialogOpen(false);
      // Invalidar consulta para refrescar la lista
      if (tenantId) {
        queryClient.invalidateQueries({ queryKey: ['/api/tenants', tenantId, 'users'] });
      } else {
        queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Error al eliminar el usuario',
        variant: 'destructive',
      });
    },
  });

  // Handler para abrir el diálogo de edición
  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    editForm.reset({
      username: user.username,
      name: user.name,
      password: '', // No incluimos la contraseña por seguridad
      role: user.role as 'admin' | 'user',
    });
    setEditDialogOpen(true);
  };
  
  // Handler para abrir el diálogo de eliminación
  const handleDeleteUser = (user: User) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };
  
  // Handler para editar usuario
  const handleEditSubmit = (data: EditFormValues) => {
    if (!selectedUser) return;
    updateUserMutation.mutate({ 
      userId: selectedUser.id, 
      data
    });
  };
  
  // Handler para confirmar eliminación
  const handleDeleteConfirm = () => {
    if (!selectedUser) return;
    deleteUserMutation.mutate(selectedUser.id);
  };

  // Simplificado para maximizar compatibilidad
  const onSubmit = (data: FormValues) => {
    setLoading(true);
    
    // Usamos directamente los datos del formulario sin modificaciones
    // La lógica de tenantId está ahora en la función createUser
    console.log('Enviando datos directamente a createUser');
    createUserMutation.mutate(data);
    
    setLoading(false);
  };

  // Función para construir las URLs basadas en tenantSlug
  const getUrl = (path: string) => {
    if (tenantSlug) {
      return `/tenant/${tenantSlug}${path === '/' ? '' : path}`;
    }
    return path;
  };

  // Función para desplazarse hacia el formulario
  const scrollToForm = () => {
    // Busca el elemento y hace scroll
    const formElement = document.querySelector('.user-creation-form');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-6 bg-pattern">
      {/* Header */}
      <HeaderWithAuth tenantSlug={tenantSlug} />
      
      {/* Botón flotante para agregar usuario */}
      <button 
        onClick={scrollToForm}
        className="floating-add-button"
        aria-label="Agregar nuevo usuario"
      >
        <UserPlus />
      </button>
      
      <div className="max-w-5xl w-full mx-auto mt-24">
        <div className="main-container-glass p-6 md:p-8 rounded-lg">
          {/* Header del contenido */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
            <div>
              <h1 className="text-2xl font-bold text-brand mb-2">
                Gestión de Usuarios
              </h1>
              <p className="text-gray-600">
                Administra los usuarios y sus permisos
              </p>
            </div>
            <div className="mt-4 md:mt-0">
              <Button 
                onClick={() => form.reset()}
                variant="outline" 
                className="mr-2"
              >
                <UserPlus className="mr-2 h-4 w-4" />
                Nuevo Usuario
              </Button>
              
              <Button 
                onClick={() => {
                  setLocation(getUrl('/'));
                }}
                variant="outline"
              >
                Volver
              </Button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Formulario de creación */}
            <div className="bg-white p-6 rounded-lg shadow-sm user-creation-form">
              <div className="flex items-center text-lg font-semibold mb-4">
                <UserPlus className="mr-2 h-5 w-5 text-brand" />
                Crear Nuevo Usuario
              </div>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre de Usuario</FormLabel>
                        <FormControl>
                          <Input placeholder="usuario123" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre Completo</FormLabel>
                        <FormControl>
                          <Input placeholder="Juan Pérez" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contraseña</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="******" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rol</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona un rol" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="admin">Administrador</SelectItem>
                            <SelectItem value="user">Usuario</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={loading || createUserMutation.isPending}
                  >
                    {(loading || createUserMutation.isPending) ? 'Creando...' : 'Crear Usuario'}
                  </Button>
                </form>
              </Form>
            </div>
            
            {/* Lista de usuarios */}
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <div className="flex items-center text-lg font-semibold mb-4">
                <UsersIcon className="mr-2 h-5 w-5 text-brand" />
                Usuarios Existentes
              </div>
              
              {isLoading ? (
                <div className="text-center py-8 text-gray-500">
                  Cargando usuarios...
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No hay usuarios registrados
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Usuario
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Rol
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Creado
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {Array.isArray(users) && users.map((user: User) => (
                        <tr key={user.id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center bg-brand bg-opacity-10 rounded-full">
                                <User className="h-5 w-5 text-brand" />
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">
                                  {user.name}
                                </div>
                                <div className="text-sm text-gray-500">
                                  @{user.username}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              user.role === 'admin' 
                                ? 'bg-blue-100 text-blue-800' 
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {user.role === 'admin' && (
                                <Shield className="mr-1 h-3 w-3" />
                              )}
                              {user.role === 'admin' ? 'Administrador' : 'Usuario'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {user.createdAt ? format(new Date(user.createdAt), 'PPP', { locale: es }) : 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => handleEditUser(user)}
                                  className="cursor-pointer"
                                >
                                  <Edit className="mr-2 h-4 w-4" />
                                  Editar
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDeleteUser(user)}
                                  className="cursor-pointer text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Eliminar
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Diálogo de edición de usuario */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px] bg-white border-2 shadow-lg">
          <DialogHeader>
            <DialogTitle className="text-gray-900">Editar Usuario</DialogTitle>
            <DialogDescription className="text-gray-600">
              Modifica los datos del usuario {selectedUser?.name}.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleEditSubmit)} className="space-y-4 py-4">
              <FormField
                control={editForm.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre de Usuario</FormLabel>
                    <FormControl>
                      <Input placeholder="usuario123" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre Completo</FormLabel>
                    <FormControl>
                      <Input placeholder="Juan Pérez" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Nueva Contraseña 
                      <span className="ml-1 text-xs text-gray-500 font-normal">
                        (Dejar en blanco para mantener la actual)
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="Nueva contraseña" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rol</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="bg-white border border-gray-300">
                          <SelectValue placeholder="Selecciona un rol" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg z-[999]" position="popper">
                        <SelectItem value="admin" className="cursor-pointer hover:bg-gray-100">Administrador</SelectItem>
                        <SelectItem value="user" className="cursor-pointer hover:bg-gray-100">Usuario</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setEditDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit"
                  disabled={updateUserMutation.isPending}
                >
                  {updateUserMutation.isPending ? 'Guardando...' : 'Guardar Cambios'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Diálogo de confirmación para eliminar usuario */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-white border-2 shadow-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-gray-900">¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600">
              Esta acción no se puede deshacer. Se eliminará permanentemente el usuario 
              <span className="font-semibold">
                {selectedUser ? ` ${selectedUser.name}` : ''}
              </span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={deleteUserMutation.isPending}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {deleteUserMutation.isPending ? 'Eliminando...' : 'Eliminar Usuario'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}