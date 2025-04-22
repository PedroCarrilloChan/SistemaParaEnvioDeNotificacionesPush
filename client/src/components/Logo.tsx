import React from "react";

export function Logo({ size = "medium" }: { size?: "small" | "medium" | "large" }) {
  const logoUrl = "https://walletclub.s3.us-east-1.amazonaws.com/logoSmartPasses.jpg";
  
  // Determinar el tamaño del logo basado en el parámetro size
  const sizeClasses = {
    small: "h-8 md:h-10",
    medium: "h-12 md:h-16",
    large: "h-20 md:h-24"
  };
  
  const sizeClass = sizeClasses[size];

  return (
    <div className="flex items-center">
      <div className="relative">
        <div className={`${sizeClass} flex items-center justify-center overflow-hidden`}>
          <img
            className="h-full object-contain relative z-10"
            src={logoUrl}
            alt="SmartPasses"
          />
        </div>
      </div>
    </div>
  );
}
