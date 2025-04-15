import React from "react";
import { Logo } from "@/components/Logo";
import { NotificationForm } from "@/components/NotificationForm";
import { CheckIcon, InfoIcon, Building2Icon } from "lucide-react";

export default function Home() {

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-6 bg-pattern">
      {/* Header iMexico */}
      <div className="w-full fixed top-0 left-0 nav-header py-3 px-6 shadow-md flex items-center justify-between z-10">
        <div className="flex items-center">
          <img 
            src="https://imexicorealestate.s3.us-east-2.amazonaws.com/Untitled+design+(5).png" 
            alt="iMexico Real Estate" 
            className="h-8"
            style={{ filter: "drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2))" }}
          />
          <h2 className="ml-4 text-lg font-semibold hidden md:block">Portal de Notificaciones</h2>
        </div>
        <div className="flex items-center space-x-4">
          <a 
            href="/historial" 
            className="flex items-center text-white hover:text-red-200 transition-colors px-3 py-1.5 rounded-md bg-red-500/20 backdrop-blur-sm"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
              <path d="M12 8v4l3 3"></path>
              <circle cx="12" cy="12" r="10"></circle>
            </svg>
            <span>Historial de Envíos</span>
          </a>
          <div className="text-sm text-white/80">
            Panel de Administración
          </div>
        </div>
      </div>

      <div 
        className="max-w-xl w-full rounded-lg p-6 md:p-8 mx-auto main-container-glass mt-16"
        style={{ 
          boxShadow: "0 15px 35px rgba(0, 0, 0, 0.15), 0 5px 15px rgba(0, 0, 0, 0.08)",
          transform: "translateY(-2px)" 
        }}>
        <Logo />
        
        <h1 className="text-2xl md:text-3xl font-bold mb-6 text-brand text-center">
          Notificaciones Push
        </h1>
        
        <div 
          className="bg-brand p-4 rounded-lg mb-6 text-white relative"
          style={{
            boxShadow: "0 8px 20px rgba(0, 0, 0, 0.25), 0 3px 8px rgba(0, 0, 0, 0.15)",
            transform: "translateY(0)",
            zIndex: 1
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
        
        <NotificationForm />
      </div>

      {/* Footer with brand */}
      <div className="mt-8 text-sm text-gray-600 flex items-center">
        <Building2Icon className="h-4 w-4 mr-2" />
        <span>© {new Date().getFullYear()} iMexico Real Estate - Sistema de Notificaciones</span>
      </div>
    </div>
  );
}
