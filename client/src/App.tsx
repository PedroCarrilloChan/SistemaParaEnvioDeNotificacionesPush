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
import TenantsList from "@/pages/SaaS/TenantsList";
import TenantConfig from "@/pages/SaaS/TenantConfig";
import TenantForm from "@/pages/SaaS/TenantForm";
import TenantBranding from "@/pages/SaaS/TenantBranding";
import TenantAdminSetup from "@/pages/SaaS/TenantAdminSetup";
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
          // Utilizamos window.location.href para una redirección más fiable en producción
          setTimeout(() => {
            window.location.href = "/login";
          }, 100);
        }
      } catch (error) {
        console.error("Error verificando autenticación:", error);
        setIsAuthenticated(false);
        // Utilizamos window.location.href para una redirección más fiable en producción
        setTimeout(() => {
          window.location.href = "/login";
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
          setTimeout(() => {
            window.location.href = "/saas/login";
          }, 100);
        }
      } catch (error) {
        console.error("Error verificando autenticación de super-admin:", error);
        setIsAuthenticated(false);
        setTimeout(() => {
          window.location.href = "/saas/login";
        }, 100);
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

// Componente para manejar rutas específicas de tenant
function TenantRoute({ component: Component, ...rest }: any) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [, setLocation] = useLocation();
  const params = useParams<{ tenantSlug: string }>();
  const tenantSlug = params.tenantSlug;

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Verificar si el tenant existe y está activo
        const tenantResponse = await fetch(`/api/tenants/${tenantSlug}/status`);
        
        if (!tenantResponse.ok) {
          setIsAuthenticated(false);
          setTimeout(() => {
            window.location.href = "/login";
          }, 100);
          return;
        }
        
        // Verificar si el usuario está autenticado
        const response = await fetch('/api/auth/user');
        
        if (response.ok) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          setTimeout(() => {
            window.location.href = "/login";
          }, 100);
        }
      } catch (error) {
        console.error("Error verificando autenticación:", error);
        setIsAuthenticated(false);
        setTimeout(() => {
          window.location.href = "/login";
        }, 100);
      }
    };
    
    checkAuth();
  }, [tenantSlug, setLocation]);

  if (isAuthenticated === null) {
    return null;
  }

  if (isAuthenticated) {
    return <Component tenantSlug={tenantSlug} {...rest} />;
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
      
      {/* Rutas SaaS para administración de tenants */}
      <Route path="/saas/tenants" component={(props: any) => <ProtectedSaaSRoute component={TenantsList} {...props} />} />
      <Route path="/saas/tenants/new" component={(props: any) => <ProtectedSaaSRoute component={TenantForm} {...props} />} />
      <Route path="/saas/tenants/:id" component={(props: any) => <ProtectedSaaSRoute component={TenantConfig} {...props} />} />
      <Route path="/saas/tenants/:id/edit" component={(props: any) => <ProtectedSaaSRoute component={TenantForm} {...props} />} />
      <Route path="/saas/tenants/:id/branding" component={(props: any) => <ProtectedSaaSRoute component={TenantBranding} {...props} />} />
      <Route path="/saas/tenants/:id/admin" component={(props: any) => <ProtectedSaaSRoute component={TenantAdminSetup} {...props} />} />
      <Route path="/saas/tenants/:id/users" component={(props: any) => <ProtectedSaaSRoute component={TenantUsers} {...props} />} />
      
      {/* Rutas específicas para cada tenant */}
      <Route path="/tenant/:tenantSlug" component={(props: any) => <TenantRoute component={Home} {...props} />} />
      <Route path="/tenant/:tenantSlug/historial" component={(props: any) => <TenantRoute component={History} {...props} />} />
      <Route path="/tenant/:tenantSlug/usuarios" component={(props: any) => <TenantRoute component={TenantUserManagement} {...props} />} />
      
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
