import { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'wouter';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Shield, User as UserIcon, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface User {
  id: number;
  username: string;
  name: string;
  role: string;
  createdAt: string;
  tenantId: number;
}

interface Tenant {
  id: number;
  name: string;
  slug: string;
  active: boolean;
}

export default function TenantUsers() {
  const { id } = useParams<{ id: string }>();
  const tenantId = parseInt(id);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);

  // Fetch tenant info
  const { data: tenant, isLoading: isTenantLoading } = useQuery({
    queryKey: ['/api/saas/tenants', tenantId],
    queryFn: async () => {
      const response = await fetch(`/api/saas/tenants/${tenantId}`);
      if (!response.ok) {
        throw new Error('Error al cargar información del tenant');
      }
      return response.json();
    },
    refetchOnWindowFocus: false,
  });

  // Fetch tenant users
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['/api/tenants', tenantId, 'users'],
    enabled: !isNaN(tenantId),
    queryFn: async () => {
      const response = await fetch(`/api/tenants/${tenantId}/users`);
      if (!response.ok) {
        throw new Error('Error al cargar usuarios');
      }
      return response.json();
    },
    refetchOnWindowFocus: false,
  });

  // Redirect if needed
  useEffect(() => {
    if (redirectUrl) {
      window.location.href = redirectUrl;
    }
  }, [redirectUrl]);

  return (
    <div className="p-6 bg-white rounded-lg shadow max-w-[1200px] mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <Link href={`/saas/tenants/${tenantId}`}>
            <a className="flex items-center text-blue-500 hover:text-blue-700 mb-2">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Volver al Tenant
            </a>
          </Link>
          <h1 className="text-2xl font-bold mb-1">
            {isTenantLoading ? 'Cargando...' : `Usuarios de ${tenant?.name}`}
          </h1>
          <p className="text-gray-600">
            Gestión de usuarios para este tenant
          </p>
        </div>
        <div className="mt-4 md:mt-0">
          <Link href={`/tenant/${tenant?.slug}/usuarios`}>
            <a className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 inline-block">
              Ir a Gestión de Usuarios
            </a>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-gray-500">
          Cargando usuarios...
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No hay usuarios registrados en este tenant
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-lg shadow">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usuario
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rol
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Creado
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Array.isArray(users) && users.map((user: User) => (
                <tr key={user.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center bg-indigo-100 rounded-full">
                        <UserIcon className="h-5 w-5 text-indigo-600" />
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
  );
}