import React, { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { NotificationForm } from "@/components/NotificationForm";
import { CheckIcon, InfoIcon, Building2Icon } from "lucide-react";
import { HeaderWithAuth } from "@/components/HeaderWithAuth";

interface HomeProps {
  tenantSlug?: string;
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

export default function Home({ tenantSlug }: HomeProps) {
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  
  // Cargar información del tenant si estamos en modo tenant
  useEffect(() => {
    if (tenantSlug) {
      const fetchTenant = async () => {
        try {
          const response = await fetch(`/api/tenants/${tenantSlug}/status`);
          if (response.ok) {
            const data = await response.json();
            if (data.success && data.tenant) {
              setTenant(data.tenant);
            }
          }
        } catch (error) {
          console.error("Error fetching tenant info:", error);
        }
      };

      fetchTenant();
    }
  }, [tenantSlug]);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-6 bg-pattern">
      {/* Header with tenant */}
      <HeaderWithAuth tenantSlug={tenantSlug} />

      <div 
        className="max-w-xl w-full rounded-lg p-6 md:p-8 mx-auto main-container-glass mt-16"
        style={{ 
          boxShadow: "0 15px 35px rgba(0, 0, 0, 0.15), 0 5px 15px rgba(0, 0, 0, 0.08)",
          transform: "translateY(-2px)" 
        }}>
        {tenant?.branding?.logoUrl ? (
          <div className="flex justify-center mb-4">
            <div className="w-24 h-24 flex items-center justify-center rounded-full bg-white shadow-md overflow-hidden">
              <img 
                src={tenant.branding.logoUrl} 
                alt={tenant.name} 
                className="w-20 h-20 object-contain"
                style={{ maxWidth: '100%', maxHeight: '100%' }}
              />
            </div>
          </div>
        ) : (
          <Logo />
        )}
        
        <h1 className="text-2xl md:text-3xl font-bold mb-6 text-brand text-center">
          {tenant ? `Notificaciones de ${tenant.name}` : 'Notificaciones Push'}
        </h1>
        
        <div 
          className="bg-brand p-4 rounded-lg mb-6 text-white relative"
          style={{
            boxShadow: "0 8px 20px rgba(0, 0, 0, 0.25), 0 3px 8px rgba(0, 0, 0, 0.15)",
            transform: "translateY(0)",
            zIndex: 1,
            backgroundColor: tenant?.branding?.primaryColor || 'var(--primary)'
          }}
        >
          <p className="text-sm md:text-base mb-3 flex items-start">
            <CheckIcon className="h-5 w-5 text-red-300 mr-2 flex-shrink-0 mt-0.5" />
            <span>Utiliza esta forma para mandar una notificación push a TODOS tus suscriptores.</span>
          </p>
          <p className="text-sm md:text-base mb-3 flex items-start">
            <CheckIcon className="h-5 w-5 text-red-300 mr-2 flex-shrink-0 mt-0.5" />
            <span>Se recomienda no usar más de 120 caracteres en tu mensaje.</span>
          </p>
          <p className="text-sm md:text-base mb-3 flex items-start">
            <CheckIcon className="h-5 w-5 text-red-300 mr-2 flex-shrink-0 mt-0.5" />
            <span>Esta notificación llega al instante de darle clic en "Enviar Notificación".</span>
          </p>
          <p className="text-sm md:text-base mb-3 flex items-start">
            <CheckIcon className="h-5 w-5 text-red-300 mr-2 flex-shrink-0 mt-0.5" />
            <span>Una vez enviada NO se puede borrar.</span>
          </p>
          <p className="text-sm md:text-base flex items-start">
            <InfoIcon className="h-5 w-5 text-red-300 mr-2 flex-shrink-0 mt-0.5" />
            <span>Se recomienda mandar 1 o 2 notificaciones por semana. Mandar muchas notificaciones puede ser incómodo para tus suscriptores.</span>
          </p>
        </div>
        
        <NotificationForm tenantId={tenant?.id} tenantSlug={tenantSlug} />
      </div>

      {/* Footer with brand */}
      <div className="mt-8 text-sm text-gray-600 flex items-center">
        <Building2Icon className="h-4 w-4 mr-2" />
        <span>© {new Date().getFullYear()} {tenant?.name || 'Sistema de Notificaciones'}</span>
      </div>
    </div>
  );
}