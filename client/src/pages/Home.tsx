import { useState } from "react";
import { Logo } from "@/components/Logo";
import { NotificationForm } from "@/components/NotificationForm";
import { CheckIcon, InfoIcon } from "lucide-react";

export default function Home() {
  const [logoUrl, setLogoUrl] = useState("");

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center p-4 md:p-6"
      style={{
        backgroundImage: "url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2064&auto=format&fit=crop')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed"
      }}
    >
      <div className="max-w-xl w-full rounded-2xl shadow-xl p-6 md:p-8 mx-auto bg-white/25 backdrop-blur-md border border-white/30">
        <Logo logoUrl={logoUrl} setLogoUrl={setLogoUrl} />
        
        <h1 className="text-2xl md:text-3xl font-bold mb-6 text-primary-800 text-center font-['Poppins']">
          Notificaciones Push
        </h1>
        
        <div className="bg-primary-800/40 backdrop-blur-md text-white p-4 rounded-xl mb-6 border border-white/10">
          <p className="text-sm md:text-base mb-3 flex items-start">
            <CheckIcon className="h-5 w-5 text-green-400 mr-2 flex-shrink-0 mt-0.5" />
            <span>Utiliza esta forma para mandar una notificación push a TODOS tus suscriptores.</span>
          </p>
          <p className="text-sm md:text-base mb-3 flex items-start">
            <CheckIcon className="h-5 w-5 text-green-400 mr-2 flex-shrink-0 mt-0.5" />
            <span>Se recomienda no usar más de 120 caracteres en tu mensaje.</span>
          </p>
          <p className="text-sm md:text-base mb-3 flex items-start">
            <CheckIcon className="h-5 w-5 text-green-400 mr-2 flex-shrink-0 mt-0.5" />
            <span>Esta notificación llega al instante de darle clic en "Submit".</span>
          </p>
          <p className="text-sm md:text-base mb-3 flex items-start">
            <CheckIcon className="h-5 w-5 text-green-400 mr-2 flex-shrink-0 mt-0.5" />
            <span>Una vez enviada NO se puede borrar.</span>
          </p>
          <p className="text-sm md:text-base flex items-start">
            <InfoIcon className="h-5 w-5 text-blue-400 mr-2 flex-shrink-0 mt-0.5" />
            <span>Se recomienda mandar 1 o 2 notificaciones por semana. Mandar muchas notificaciones puede ser incómodo para tus suscriptores.</span>
          </p>
        </div>
        
        <NotificationForm />
      </div>
    </div>
  );
}
