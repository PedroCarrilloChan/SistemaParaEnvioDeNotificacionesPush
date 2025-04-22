import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { LogOut, User, Settings, Users } from "lucide-react";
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

interface AdminInfo {
  id: number;
  username: string;
  name?: string;
  isSuperAdmin: boolean;
}

export function SaaSHeader() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [admin, setAdmin] = useState<AdminInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAdminInfo = async () => {
      try {
        setIsLoading(true);
        const response = await fetch("/api/saas/me", {
          credentials: "include",
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.admin) {
            setAdmin({
              id: data.admin.id,
              username: data.admin.username,
              name: data.admin.name || data.admin.username,
              isSuperAdmin: true,
            });
          }
        }
      } catch (error) {
        console.error("Error fetching admin info:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAdminInfo();
  }, []);

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (response.ok) {
        setAdmin(null);
        toast({
          title: "Sesión cerrada",
          description: "Has cerrado sesión correctamente.",
        });
        setLocation("/saas/login");
      } else {
        throw new Error("Error al cerrar sesión");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo cerrar la sesión",
      });
    }
  };

  return (
    <header className="w-full saas-header py-3 px-4 md:px-6 flex justify-between items-center">
      <div className="flex items-center space-x-4">
        <Link href="/saas/tenants" className="flex items-center">
          <Logo size="medium" />
          <span className="ml-2 font-bold text-white text-lg">Admin Panel</span>
        </Link>
      </div>

      <div className="flex items-center space-x-4">
        {admin ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="relative h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 text-white"
              >
                <User className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <div className="flex items-center justify-start gap-2 p-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-smartpasses-blue/10">
                  <User className="h-4 w-4 text-smartpasses-blue" />
                </div>
                <div className="flex flex-col space-y-0.5">
                  <p className="text-sm font-medium">{admin.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {admin.username}
                  </p>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/saas/tenants" className="cursor-pointer w-full">
                  <Users className="mr-2 h-4 w-4" />
                  <span>Gestión de Tenants</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/saas/profile" className="cursor-pointer w-full">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Configuración</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600 focus:text-red-600"
                onClick={handleLogout}
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>Cerrar sesión</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : isLoading ? (
          <div className="h-10 w-10 rounded-full bg-slate-200 animate-pulse"></div>
        ) : (
          <Button
            variant="ghost"
            onClick={() => setLocation("/saas/login")}
            className="text-white hover:text-white hover:bg-white/20"
          >
            Iniciar sesión
          </Button>
        )}
      </div>
    </header>
  );
}