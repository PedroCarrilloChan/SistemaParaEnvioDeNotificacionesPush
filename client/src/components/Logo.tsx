import React from "react";

export function Logo() {
  const logoUrl = "https://imexicorealestate.s3.us-east-2.amazonaws.com/Untitled+design+(5).png";

  return (
    <div className="text-center">
      <div className="relative mx-auto mb-6">
        <div 
          className="w-24 h-24 md:w-32 md:h-32 rounded-full flex items-center justify-center mx-auto overflow-hidden bg-white"
          style={{
            boxShadow: "0 10px 25px rgba(0, 0, 0, 0.2), 0 4px 10px rgba(0, 0, 0, 0.1)",
            transform: "translateY(-5px)"
          }}
        >
          <img 
            className="w-3/4 h-3/4 object-contain"
            src={logoUrl}
            alt="iMexico Real Estate"
          />
        </div>
      </div>
    </div>
  );
}
