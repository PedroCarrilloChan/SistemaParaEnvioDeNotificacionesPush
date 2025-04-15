import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface LogoProps {
  logoUrl: string;
  setLogoUrl: (url: string) => void;
}

export function Logo({ logoUrl, setLogoUrl }: LogoProps) {
  const [inputUrl, setInputUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogoUpload = () => {
    setError(null);
    if (!inputUrl.trim()) {
      setError("Please enter a URL");
      return;
    }

    setIsLoading(true);
    const img = new Image();
    img.onload = () => {
      setLogoUrl(inputUrl);
      setIsLoading(false);
    };
    img.onerror = () => {
      setError("Failed to load image. Please check the URL.");
      setIsLoading(false);
    };
    img.src = inputUrl;
  };

  return (
    <div className="text-center">
      <div className="relative mx-auto mb-5">
        <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-primary-800/40 backdrop-blur-md flex items-center justify-center mx-auto overflow-hidden shadow-lg border-4 border-white/20">
          {logoUrl ? (
            <img 
              className={`w-full h-full object-cover ${isLoading ? 'opacity-50' : ''}`}
              src={logoUrl}
              alt="Business logo"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-800/50 text-white text-sm font-medium">
              <span>Business Logo</span>
            </div>
          )}
        </div>
        
        <div className="mt-4 mb-6">
          <label htmlFor="logo-url" className="block text-sm font-medium text-gray-700 mb-1">
            Logo URL
          </label>
          <div className="flex items-center gap-2">
            <Input
              id="logo-url"
              type="text"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder="https://example.com/logo.png"
              className="bg-white/90"
            />
            <Button 
              onClick={handleLogoUpload} 
              disabled={isLoading}
              className="bg-primary hover:bg-primary/90"
            >
              {isLoading ? "Loading..." : "Upload"}
            </Button>
          </div>
          {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
        </div>
      </div>
    </div>
  );
}
