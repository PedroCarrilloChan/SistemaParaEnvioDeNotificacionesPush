import React, { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { ClockIcon, UserPlus, LogOut, User, Users } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";

interface UserInfo {
  id: number;
  username: string;
  name: string;
  role: string;
}

interface TenantInfo {
  id: number;
  name: string;
  slug: string;
  branding?: {
    primaryColor: string;
    logoUrl: string;
  };
}

interface HeaderWithAuthProps {
  tenantSlug?: string;
}

export function HeaderWithAuth({ tenantSlug }: HeaderWithAuthProps) {
  const [currentPath] = useLocation();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await fetch('/api/auth/user');
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.user) {
            setUser(data.user);
          }
        }
      } catch (error) {
        console.error("Error fetching user info:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);
  
  // Cargar información del tenant si estamos en un tenant
  useEffect(() => {
    if (tenantSlug) {
      const fetchTenant = async () => {
        try {
          const response = await fetch(`/api/tenants/${tenantSlug}/status`);
          if (response.ok) {
            const data = await response.json();
            if (data.success && data.tenant) {
              setTenant(data.tenant);
              
              // Configurar colores si hay branding
              if (data.tenant.branding && data.tenant.branding.primaryColor) {
                document.documentElement.style.setProperty(
                  '--primary', 
                  data.tenant.branding.primaryColor
                );
              }
            }
          }
        } catch (error) {
          console.error("Error fetching tenant info:", error);
        }
      };

      fetchTenant();
    }
  }, [tenantSlug]);

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
      });
      
      if (response.ok) {
        toast({
          title: "Sesión cerrada",
          description: "Has cerrado sesión correctamente",
        });
        setUser(null);
        setLocation("/login");
      } else {
        toast({
          title: "Error",
          description: "No se pudo cerrar la sesión",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error logging out:", error);
      toast({
        title: "Error",
        description: "Ha ocurrido un error al cerrar sesión",
        variant: "destructive",
      });
    }
  };

  // Determinar las URLs basadas en el modo (tenant o normal)
  const getUrl = (path: string) => {
    if (tenantSlug) {
      return `/tenant/${tenantSlug}${path === '/' ? '' : path}`;
    }
    return path;
  };
  
  // Verificar si estamos en la ruta de historial
  const isHistoryPath = () => {
    if (tenantSlug) {
      return currentPath === `/tenant/${tenantSlug}/historial`;
    }
    return currentPath === "/historial";
  };
  
  // Verificar si estamos en la ruta de inicio
  const isHomePath = () => {
    if (tenantSlug) {
      return currentPath === `/tenant/${tenantSlug}`;
    }
    return currentPath === "/";
  };

  return (
    <div className="w-full fixed top-0 left-0 nav-header py-3 px-6 shadow-md flex items-center justify-between z-10" 
         style={{ backgroundColor: tenant?.branding?.primaryColor || 'var(--primary)' }}>
      <div className="flex items-center">
        <div className="bg-white rounded-full w-12 h-12 flex items-center justify-center shadow-md overflow-hidden">
          {tenant?.branding?.logoUrl ? (
            <img 
              src={tenant.branding.logoUrl} 
              alt={tenant.name} 
              className="w-9 h-9 object-scale-down"
              style={{ margin: '4px' }}
            />
          ) : (
            <img 
              src="https://imexicorealestate.s3.us-east-2.amazonaws.com/Untitled+design+(5).png" 
              alt="Logo" 
              className="w-9 h-9 object-scale-down"
              style={{ margin: '4px' }}
            />
          )}
        </div>
        {tenant && (
          <span className="ml-3 text-white font-medium">{tenant.name}</span>
        )}
      </div>
      
      <div className="flex items-center space-x-3">
        {user && (
          <>
            {!isHistoryPath() && (
              <Link 
                href={getUrl("/historial")}
                className="flex items-center text-white hover:text-red-200 transition-colors px-3 py-1.5 rounded-md bg-red-500/20 backdrop-blur-sm"
              >
                <ClockIcon className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Historial de Envíos</span>
                <span className="sm:hidden">Historial</span>
              </Link>
            )}
            
            {!isHomePath() && (
              <Link 
                href={getUrl("/")}
                className="flex items-center text-white hover:text-red-200 transition-colors px-3 py-1.5 rounded-md bg-red-500/20 backdrop-blur-sm"
              >
                <span>Inicio</span>
              </Link>
            )}
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="bg-white/10 border-0 text-white hover:bg-white/20">
                  <User className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">{user.name}</span>
                  <span className="sm:hidden">Usuario</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <div className="px-3 py-2 text-sm font-medium">
                  <div>{user.name}</div>
                  <div className="text-xs text-gray-500">{user.username}</div>
                  {tenant && (
                    <div className="text-xs text-primary mt-1">
                      Tenant: {tenant.name}
                    </div>
                  )}
                </div>
                <DropdownMenuSeparator />
                
                {user.role === "admin" && (
                  <>
                    {tenantSlug ? (
                      <>
                        <Link href={getUrl("/usuarios")}>
                          <DropdownMenuItem>
                            <Users className="h-4 w-4 mr-2" />
                            <span>Administrar usuarios</span>
                          </DropdownMenuItem>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link href="/registrar">
                          <DropdownMenuItem>
                            <UserPlus className="h-4 w-4 mr-2" />
                            <span>Registrar usuario</span>
                          </DropdownMenuItem>
                        </Link>
                        <Link href="/usuarios">
                          <DropdownMenuItem>
                            <Users className="h-4 w-4 mr-2" />
                            <span>Administrar usuarios</span>
                          </DropdownMenuItem>
                        </Link>
                      </>
                    )}
                  </>
                )}
                
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="h-4 w-4 mr-2" />
                  <span>Cerrar sesión</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>
    </div>
  );
}