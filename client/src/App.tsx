import { Switch, Route, useLocation } from "wouter";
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
import TenantsList from "@/pages/SaaS/TenantsList";
import TenantConfig from "@/pages/SaaS/TenantConfig";
import SuperAdminSetup from "@/pages/SaaS/SuperAdminSetup";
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
        // En el futuro, esta ruta debería verificar si el usuario es super-admin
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
  }, [setLocation]);

  if (isAuthenticated === null) {
    return null;
  }

  if (isAuthenticated) {
    return <Component {...rest} />;
  }

  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/setup" component={Setup} />
      <Route path="/saas/setup" component={SuperAdminSetup} />
      
      {/* Rutas SaaS para administración de tenants */}
      <Route path="/saas/tenants" component={(props: any) => <ProtectedSaaSRoute component={TenantsList} {...props} />} />
      <Route path="/saas/tenants/:tenantId/config" component={(props: any) => <ProtectedSaaSRoute component={TenantConfig} {...props} />} />
      
      {/* Rutas de la aplicación original */}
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
