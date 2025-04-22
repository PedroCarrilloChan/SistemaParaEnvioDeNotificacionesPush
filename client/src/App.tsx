import { Switch, Route, useLocation, useParams } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import History from "@/pages/History";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Setup from "@/pages/Setup";
import UserManagement from "@/pages/UserManagement";
import TenantUserManagement from "@/pages/TenantUserManagement";
import ProyectosList from "@/pages/SaaS/ProyectosList";
import ProyectoConfig from "@/pages/SaaS/ProyectoConfig";
import TenantForm from "@/pages/SaaS/TenantForm";
import ProyectoBranding from "@/pages/SaaS/ProyectoBranding";
import ProyectoAdminSetup from "@/pages/SaaS/ProyectoAdminSetup";
import TenantUsers from "@/pages/SaaS/TenantUsers";
import SuperAdminSetup from "@/pages/SaaS/SuperAdminSetup";
import SuperAdminLogin from "@/pages/SaaS/SuperAdminLogin";
import { useEffect, useState } from "react";

// Componente para proteger rutas que requieren autenticación
function ProtectedRoute({ component: Component, ...rest }: any) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [, setLocation] = useLocation();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/user');
        
        if (response.ok) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          // Usamos setLocation para redirigir con Wouter
          setTimeout(() => {
            setLocation("/login");
          }, 100);
        }
      } catch (error) {
        console.error("Error verificando autenticación:", error);
        setIsAuthenticated(false);
        // Usamos setLocation para redirigir con Wouter
        setTimeout(() => {
          setLocation("/login");
        }, 100);
      }
    };
    
    checkAuth();
  }, [setLocation]);

  // Mostrar nada mientras verifica autenticación
  if (isAuthenticated === null) {
    return null;
  }

  // Si está autenticado, renderizar el componente
  if (isAuthenticated) {
    return <Component {...rest} />;
  }

  // No debería llegar aquí porque ya redirigimos, pero por si acaso
  return null;
}

// Componente para proteger rutas que requieren super-admin
function ProtectedSaaSRoute({ component: Component, ...rest }: any) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [, setLocation] = useLocation();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Verificar si el usuario es super-admin
        const response = await fetch('/api/saas/me', {
          credentials: 'include'
        });
        
        if (response.ok) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          setLocation("/saas/login");
        }
      } catch (error) {
        console.error("Error verificando autenticación de super-admin:", error);
        setIsAuthenticated(false);
        setLocation("/saas/login");
      }
    };
    
    checkAuth();
  }, [setLocation]);

  if (isAuthenticated === null) {
    return null;
  }

  if (isAuthenticated) {
    return <Component {...rest} />;
  }

  return null;
}

// Componente para manejar rutas específicas de proyecto - MEJORADO
function ProyectoRoute({ component: Component, ...rest }: any) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [tenantId, setTenantId] = useState<number | null>(null);
  const [, setLocation] = useLocation();
  const params = useParams<{ tenantSlug: string }>();
  const tenantSlug = params.tenantSlug;

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Verificar si el proyecto existe y está activo
        const tenantResponse = await fetch(`/api/tenants/${tenantSlug}/status`);
        
        if (!tenantResponse.ok) {
          console.error(`Proyecto ${tenantSlug} no encontrado o inactivo`);
          setIsAuthenticated(false);
          setLocation("/login");
          return;
        }
        
        // Obtener la información del tenant, incluyendo el ID
        try {
          const tenantData = await tenantResponse.json();
          console.log("Datos del proyecto obtenidos:", tenantData);
          
          if (tenantData?.success && tenantData?.tenant) {
            console.log(`ID del proyecto ${tenantSlug} obtenido:`, tenantData.tenant.id);
            setTenantId(Number(tenantData.tenant.id));
          } else if (tenantData && tenantData.id) {
            console.log(`ID del proyecto ${tenantSlug} obtenido (formato anterior):`, tenantData.id);
            setTenantId(Number(tenantData.id));
          } else {
            console.error("No se pudo obtener el ID del proyecto", tenantData);
          }
        } catch (err) {
          console.error("Error al procesar datos del proyecto:", err);
        }
        
        // Verificar si el usuario está autenticado
        const response = await fetch('/api/auth/user');
        
        if (response.ok) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          setLocation("/login");
        }
      } catch (error) {
        console.error("Error verificando autenticación:", error);
        setIsAuthenticated(false);
        setLocation("/login");
      }
    };
    
    checkAuth();
  }, [tenantSlug, setLocation]);

  if (isAuthenticated === null) {
    return null;
  }

  if (isAuthenticated) {
    console.log(`Renderizando componente con tenantSlug=${tenantSlug}, tenantId=${tenantId}`);
    return <Component tenantSlug={tenantSlug} tenantId={tenantId} {...rest} />;
  }

  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/setup" component={Setup} />
      <Route path="/saas/setup" component={SuperAdminSetup} />
      <Route path="/saas/login" component={SuperAdminLogin} />
      
      {/* Rutas SaaS para administración de proyectos */}
      <Route path="/saas/proyectos" component={(props: any) => <ProtectedSaaSRoute component={ProyectosList} {...props} />} />
      <Route path="/saas/proyectos/new" component={(props: any) => <ProtectedSaaSRoute component={TenantForm} {...props} />} />
      <Route path="/saas/proyectos/:id" component={(props: any) => <ProtectedSaaSRoute component={ProyectoConfig} {...props} />} />
      <Route path="/saas/proyectos/:id/edit" component={(props: any) => <ProtectedSaaSRoute component={TenantForm} {...props} />} />
      <Route path="/saas/proyectos/:id/branding" component={(props: any) => <ProtectedSaaSRoute component={ProyectoBranding} {...props} />} />
      <Route path="/saas/proyectos/:id/admin" component={(props: any) => <ProtectedSaaSRoute component={ProyectoAdminSetup} {...props} />} />
      <Route path="/saas/proyectos/:id/users" component={(props: any) => <ProtectedSaaSRoute component={TenantUsers} {...props} />} />
      
      {/* Mantener rutas antiguas para compatibilidad */}
      <Route path="/saas/tenants" component={(props: any) => <ProtectedSaaSRoute component={ProyectosList} {...props} />} />
      <Route path="/saas/tenants/new" component={(props: any) => <ProtectedSaaSRoute component={TenantForm} {...props} />} />
      <Route path="/saas/tenants/:id" component={(props: any) => <ProtectedSaaSRoute component={ProyectoConfig} {...props} />} />
      <Route path="/saas/tenants/:id/edit" component={(props: any) => <ProtectedSaaSRoute component={TenantForm} {...props} />} />
      <Route path="/saas/tenants/:id/branding" component={(props: any) => <ProtectedSaaSRoute component={ProyectoBranding} {...props} />} />
      <Route path="/saas/tenants/:id/admin" component={(props: any) => <ProtectedSaaSRoute component={ProyectoAdminSetup} {...props} />} />
      <Route path="/saas/tenants/:id/users" component={(props: any) => <ProtectedSaaSRoute component={TenantUsers} {...props} />} />
      
      {/* Rutas específicas para cada proyecto */}
      <Route path="/proyecto/:tenantSlug/login" component={Login} />
      <Route path="/proyecto/:tenantSlug" component={(props: any) => <ProyectoRoute component={Home} {...props} />} />
      <Route path="/proyecto/:tenantSlug/historial" component={(props: any) => <ProyectoRoute component={History} {...props} />} />
      <Route path="/proyecto/:tenantSlug/usuarios" component={(props: any) => <ProyectoRoute component={TenantUserManagement} {...props} />} />
      
      {/* Mantener rutas antiguas para compatibilidad */}
      <Route path="/tenant/:tenantSlug/login" component={Login} />
      <Route path="/tenant/:tenantSlug" component={(props: any) => <ProyectoRoute component={Home} {...props} />} />
      <Route path="/tenant/:tenantSlug/historial" component={(props: any) => <ProyectoRoute component={History} {...props} />} />
      <Route path="/tenant/:tenantSlug/usuarios" component={(props: any) => <ProyectoRoute component={TenantUserManagement} {...props} />} />
      
      {/* Rutas de la aplicación original (se mantienen para compatibilidad) */}
      <Route path="/" component={(props: any) => <ProtectedRoute component={Home} {...props} />} />
      <Route path="/historial" component={(props: any) => <ProtectedRoute component={History} {...props} />} />
      <Route path="/registrar" component={(props: any) => <ProtectedRoute component={Register} {...props} />} />
      <Route path="/usuarios" component={(props: any) => <ProtectedRoute component={UserManagement} {...props} />} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
