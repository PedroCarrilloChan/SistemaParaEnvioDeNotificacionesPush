import { useEffect } from 'react';

interface WebchatScriptProps {
  scriptContent?: string;
}

export function WebchatScript({ scriptContent }: WebchatScriptProps) {
  useEffect(() => {
    if (!scriptContent) return;
    
    try {
      // Crear un elemento script
      const scriptElement = document.createElement('script');
      
      // Establecer el contenido del script
      scriptElement.textContent = scriptContent;
      
      // Añadir el script a la página
      document.body.appendChild(scriptElement);
      
      // Limpiar cuando el componente se desmonte
      return () => {
        document.body.removeChild(scriptElement);
      };
    } catch (error) {
      console.error('Error al cargar el script de webchat:', error);
    }
  }, [scriptContent]);
  
  // Este componente no renderiza nada visible
  return null;
}