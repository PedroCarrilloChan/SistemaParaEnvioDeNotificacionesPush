import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { HeaderWithAuth } from "@/components/HeaderWithAuth";
import { Button } from "@/components/ui/button";
import { UserPlus, Users, UserCheck, Shield } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { Link, useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Definir el esquema para la creación de usuarios
const formSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  username: z.string().min(3, "El nombre de usuario debe tener al menos 3 caracteres")
    .max(20, "El nombre de usuario no puede tener más de 20 caracteres")
    .regex(/^[a-zA-Z0-9_]+$/, "Solo letras, números y guiones bajos"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
  role: z.enum(["user", "admin"], {
    required_error: "Debes seleccionar un rol",
  }),
});

// Tipos
type FormValues = z.infer<typeof formSchema>;

interface User {
  id: number;
  username: string;
  name: string;
  role: string;
  createdAt: string;
}

// Función para obtener todos los usuarios
const getAllUsers = async () => {
  const response = await apiRequest('GET', '/api/users');
  if (!response.ok) {
    throw new Error('Error al obtener usuarios');
  }
  return response.json();
};

export default function UserManagement() {
  const [activeTab, setActiveTab] = useState<"list" | "create">("list");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [_, setLocation] = useLocation();

  // Obtener la lista de usuarios
  const { data: users = [], isLoading: isLoadingUsers } = useQuery({
    queryKey: ['/api/users'],
    queryFn: getAllUsers
  });

  // Formulario para crear usuario
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
      name: "",
      role: "user",
    },
  });

  // Función para crear un nuevo usuario
  const createUser = async (data: FormValues) => {
    const response = await apiRequest('POST', '/api/auth/register', data);
    return response.json();
  };

  // Mutación para crear usuario
  const mutation = useMutation({
    mutationFn: createUser,
    onSuccess: (data) => {
      if (data.success) {
        toast({
          title: "¡Usuario creado!",
          description: "El usuario ha sido creado correctamente.",
          variant: "default",
        });
        // Limpiar el formulario
        form.reset({
          username: "",
          password: "",
          name: "",
          role: "user",
        });
        // Refrescar la lista de usuarios
        queryClient.invalidateQueries({ queryKey: ['/api/users'] });
        // Cambiar a la pestaña de lista
        setActiveTab("list");
      } else {
        toast({
          title: "Error",
          description: data.message || "No se pudo crear el usuario",
          variant: "destructive",
        });
      }
      setIsLoading(false);
    },
    onError: (error: any) => {
      console.error("Error al crear usuario:", error);
      toast({
        title: "Error",
        description: error.message || "Ha ocurrido un error al intentar crear el usuario",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  });

  // Manejar envío del formulario
  const onSubmit = (data: FormValues) => {
    setIsLoading(true);
    mutation.mutate(data);
  };

  // Formatear fecha
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return new Intl.DateTimeFormat('es-MX', options).format(date);
  };

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-6 bg-pattern">
      {/* Header */}
      <HeaderWithAuth />

      <div className="max-w-5xl w-full mx-auto mt-24">
        <div className="main-container-glass p-6 md:p-8 rounded-lg">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-brand mb-2">Administración de Usuarios</h1>
              <p className="text-gray-600">
                Gestiona los usuarios que tienen acceso al sistema
              </p>
            </div>
            <div className="mt-4 md:mt-0">
              <Link href="/" className="btn-secondary py-2 px-4 rounded-md flex items-center">
                Volver al Panel
              </Link>
            </div>
          </div>

          <Tabs 
            defaultValue="list" 
            className="w-full" 
            onValueChange={(value) => setActiveTab(value as "list" | "create")}
            value={activeTab}
          >
            <TabsList className="history-tabs mb-6 w-full grid grid-cols-2">
              <TabsTrigger value="list" className="py-2">
                <Users className="h-4 w-4 mr-2" />
                Lista de Usuarios
              </TabsTrigger>
              <TabsTrigger value="create" className="py-2">
                <UserPlus className="h-4 w-4 mr-2" />
                Crear Usuario
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="list">
              {isLoadingUsers ? (
                <div className="text-center py-8 text-gray-500">Cargando usuarios...</div>
              ) : Array.isArray(users) && users.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No hay usuarios registrados en el sistema
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Nombre</th>
                        <th>Usuario</th>
                        <th>Rol</th>
                        <th>Fecha de Creación</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.isArray(users) && users.map((user: User) => (
                        <tr key={user.id}>
                          <td>{user.id}</td>
                          <td>{user.name}</td>
                          <td>{user.username}</td>
                          <td>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              user.role === 'admin' 
                                ? 'bg-purple-100 text-purple-800' 
                                : 'bg-blue-100 text-blue-800'
                            }`}>
                              {user.role === 'admin' ? (
                                <>
                                  <Shield className="h-3 w-3 mr-1" />
                                  Administrador
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3 w-3 mr-1" />
                                  Usuario
                                </>
                              )}
                            </span>
                          </td>
                          <td>{user.createdAt ? formatDate(user.createdAt) : "N/A"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <Button
                  onClick={() => setActiveTab("create")}
                  className="btn-primary"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Crear Nuevo Usuario
                </Button>
              </div>
            </TabsContent>
            
            <TabsContent value="create">
              <div className="max-w-md mx-auto">
                <h2 className="text-xl font-semibold mb-4 flex items-center">
                  <UserPlus className="h-5 w-5 mr-2 text-brand" />
                  Registrar Nuevo Usuario
                </h2>
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre Completo</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Nombre completo del usuario" 
                              {...field} 
                              disabled={isLoading}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre de Usuario</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Nombre de usuario para login" 
                              {...field} 
                              disabled={isLoading}
                            />
                          </FormControl>
                          <FormDescription>
                            Solo letras, números y guiones bajos
                          </FormDescription>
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
                            <Input 
                              type="password" 
                              placeholder="Contraseña segura" 
                              {...field} 
                              disabled={isLoading}
                            />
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
                            disabled={isLoading}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecciona un rol" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="user">
                                <span className="flex items-center">
                                  <UserCheck className="h-4 w-4 mr-2 text-blue-500" />
                                  Usuario
                                </span>
                              </SelectItem>
                              <SelectItem value="admin">
                                <span className="flex items-center">
                                  <Shield className="h-4 w-4 mr-2 text-purple-500" />
                                  Administrador
                                </span>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Los administradores pueden crear nuevos usuarios
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="flex space-x-3 pt-2">
                      <Button 
                        type="button" 
                        variant="outline"
                        className="flex-1"
                        onClick={() => setActiveTab("list")}
                        disabled={isLoading}
                      >
                        Cancelar
                      </Button>
                      <Button 
                        type="submit" 
                        className="flex-1 btn-primary"
                        disabled={isLoading}
                      >
                        {isLoading ? "Creando..." : "Crear Usuario"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}