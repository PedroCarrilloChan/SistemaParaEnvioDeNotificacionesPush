import React from "react";

export function Logo() {
  const logoUrl = "https://imexicorealestate.s3.us-east-2.amazonaws.com/Untitled+design+(5).png";

  return (
    <div className="text-center">
      <div className="relative mx-auto mb-6">
        <div 
          className="w-24 h-24 md:w-32 md:h-32 rounded-full flex items-center justify-center mx-auto overflow-hidden"
          style={{
            boxShadow: "0 10px 25px rgba(0, 0, 0, 0.2), 0 4px 10px rgba(0, 0, 0, 0.1)",
            transform: "translateY(-5px)",
            background: "#ffffff",
            border: "2px solid rgba(255, 255, 255, 0.8)"
          }}
        >
          <div className="w-3/4 h-3/4 flex items-center justify-center relative">
            <div 
              className="absolute inset-0 rounded-full"
              style={{ 
                background: "radial-gradient(circle at center, rgba(227, 62, 77, 0.05) 0%, transparent 70%)",
                filter: "blur(5px)"
              }} 
            />
            <img 
              className="w-full h-full object-contain relative z-10"
              src={logoUrl}
              alt="iMexico Real Estate"
            />
          </div>
        </div>
      </div>
      <h2 className="text-2xl font-semibold text-white mb-2" 
        style={{ 
          textShadow: "0px 2px 3px rgba(0, 0, 0, 0.8)",
          fontWeight: "600",
          letterSpacing: "0.5px"
        }}>
        Portal de Notificaciones
      </h2>
    </div>
  );
}
