import { useEffect, useRef } from 'react';

interface WebchatScriptProps {
  scriptContent?: string;
}

export function WebchatScript({ scriptContent }: WebchatScriptProps) {
  const scriptsRef = useRef<HTMLScriptElement[]>([]);

  useEffect(() => {
    if (!scriptContent) return;
    
    // Limpiar cualquier script previo
    scriptsRef.current.forEach(script => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    });
    scriptsRef.current = [];

    try {
      // Crear un parser de HTML para extraer los scripts
      const parser = new DOMParser();
      const dom = parser.parseFromString(`<div>${scriptContent}</div>`, 'text/html');
      const scriptTags = dom.querySelectorAll('script');
      
      // Procesar cada etiqueta script individualmente
      scriptTags.forEach(originalScript => {
        const script = document.createElement('script');
        
        // Copiar todos los atributos (src, id, etc.)
        Array.from(originalScript.attributes).forEach(attr => {
          script.setAttribute(attr.name, attr.value);
        });
        
        // Si tiene contenido inline, copiarlo
        if (originalScript.textContent) {
          script.textContent = originalScript.textContent;
        }
        
        // Guardar referencia para poder limpiarlo después
        scriptsRef.current.push(script);
        
        // Añadir a la página
        document.body.appendChild(script);
      });
    } catch (error) {
      console.error('Error al cargar el script de webchat:', error);
    }
    
    // Limpiar cuando el componente se desmonte
    return () => {
      scriptsRef.current.forEach(script => {
        if (document.body.contains(script)) {
          document.body.removeChild(script);
        }
      });
    };
  }, [scriptContent]);
  
  // Este componente no renderiza nada visible
  return null;
}