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
      const scriptTags = Array.from(dom.querySelectorAll('script'));
      
      // Separar scripts con src (externos) y scripts inline
      const externalScripts = scriptTags.filter(script => script.hasAttribute('src'));
      const inlineScripts = scriptTags.filter(script => !script.hasAttribute('src'));
      
      // Función para cargar un script
      const loadScript = (originalScript: HTMLScriptElement, isExternal: boolean) => {
        return new Promise<void>((resolve) => {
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
          
          // Configurar el evento de carga para scripts externos
          if (isExternal) {
            script.onload = () => resolve();
            script.onerror = () => {
              console.error('Error al cargar script externo:', script.src);
              resolve(); // Resolvemos aunque haya error para continuar
            };
          } else {
            // No hay evento load para scripts inline
            resolve();
          }
          
          // Añadir a la página
          document.body.appendChild(script);
          
          // Para scripts inline, no necesitamos esperar evento
          if (!isExternal) {
            resolve();
          }
        });
      };
      
      // Cargar scripts en secuencia, primero los externos y luego los inline
      const loadScriptsSequentially = async () => {
        // Primero cargar todos los scripts externos
        for (const script of externalScripts) {
          await loadScript(script, true);
        }
        
        // Luego cargar los scripts inline que dependen de los externos
        for (const script of inlineScripts) {
          await loadScript(script, false);
        }
      };
      
      loadScriptsSequentially().catch(error => {
        console.error('Error al cargar secuencialmente los scripts:', error);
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