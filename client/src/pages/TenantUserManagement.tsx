import { useState } from 'react';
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
import { User, UsersIcon, Shield, UserPlus } from 'lucide-react';
import { HeaderWithAuth } from '@/components/HeaderWithAuth';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { apiRequest } from '@/lib/queryClient';
import { useLocation } from 'wouter';

// Esquema de validación del formulario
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
});

type FormValues = z.infer<typeof formSchema>;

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

  // Form setup
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      name: '',
      password: '',
      role: 'user',
    },
  });

  // Función para crear usuario
  const createUser = async (data: FormValues) => {
    return await apiRequest({
      url: tenantId ? `/api/tenants/${tenantId}/users` : '/api/auth/register',
      method: 'POST',
      body: data,
    });
  };
  
  // Mutation para crear usuario
  const createUserMutation = useMutation({
    mutationFn: createUser,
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

  const onSubmit = (data: FormValues) => {
    setLoading(true);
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

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-6 bg-pattern">
      {/* Header */}
      <HeaderWithAuth tenantSlug={tenantSlug} />
      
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
                Reiniciar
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
            <div className="bg-white p-6 rounded-lg shadow-sm">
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
    </div>
  );
}