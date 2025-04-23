import { useEffect, useRef } from 'react';

interface WebchatScriptProps {
  scriptContent?: string;
}

export function WebchatScript({ scriptContent }: WebchatScriptProps) {
  const scriptsRef = useRef<HTMLScriptElement[]>([]);
  const elementsRef = useRef<HTMLElement[]>([]);

  useEffect(() => {
    if (!scriptContent) return;
    
    // Limpiar elementos previos
    const cleanup = () => {
      // Limpiar scripts
      scriptsRef.current.forEach(script => {
        if (document.body.contains(script)) {
          document.body.removeChild(script);
        }
      });
      scriptsRef.current = [];
      
      // Limpiar elementos HTML
      elementsRef.current.forEach(element => {
        if (document.body.contains(element)) {
          document.body.removeChild(element);
        }
      });
      elementsRef.current = [];
    };
    
    // Limpiar primero
    cleanup();

    try {
      // Usamos un div contenedor para todo el HTML no-script
      const container = document.createElement('div');
      container.style.display = 'contents'; // Para que no afecte el layout
      elementsRef.current.push(container);
      document.body.appendChild(container);
      
      // Crear un parser de HTML para extraer el contenido
      const parser = new DOMParser();
      const dom = parser.parseFromString(`<div>${scriptContent}</div>`, 'text/html');
      
      // Primero añadimos todos los elementos no-script
      const styleElements = Array.from(dom.querySelectorAll('style'));
      const divElements = Array.from(dom.querySelectorAll('div'));
      
      // Añadir estilos
      styleElements.forEach(style => {
        const newStyle = document.createElement('style');
        newStyle.textContent = style.textContent;
        container.appendChild(newStyle);
      });
      
      // Añadir divs
      divElements.forEach(div => {
        const newDiv = document.createElement('div');
        newDiv.innerHTML = div.innerHTML;
        // Copiar atributos
        Array.from(div.attributes).forEach(attr => {
          newDiv.setAttribute(attr.name, attr.value);
        });
        container.appendChild(newDiv);
      });
      
      // Ahora procesamos los scripts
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
            script.onload = () => {
              console.log('Script externo cargado:', script.src);
              resolve();
            };
            script.onerror = () => {
              console.error('Error al cargar script externo:', script.src);
              resolve(); // Resolvemos aunque haya error para continuar
            };
          }
          
          // Añadir a la página
          document.body.appendChild(script);
          
          // Para scripts inline, no necesitamos esperar evento
          if (!isExternal) {
            console.log('Script inline ejecutado');
            setTimeout(resolve, 100); // Damos un pequeño tiempo para que se ejecute
          }
        });
      };
      
      // Cargar scripts en secuencia, primero los externos y luego los inline
      const loadScriptsSequentially = async () => {
        console.log('Cargando scripts externos...');
        // Primero cargar todos los scripts externos
        for (const script of externalScripts) {
          await loadScript(script, true);
        }
        
        console.log('Cargando scripts inline...');
        // Luego cargar los scripts inline que dependen de los externos
        for (const script of inlineScripts) {
          await loadScript(script, false);
        }
        
        console.log('Todos los scripts cargados');
      };
      
      // Pequeño retraso para asegurarnos de que el DOM esté listo
      setTimeout(() => {
        loadScriptsSequentially().catch(error => {
          console.error('Error al cargar secuencialmente los scripts:', error);
        });
      }, 500);
    } catch (error) {
      console.error('Error al cargar el script de webchat:', error);
    }
    
    // Limpiar cuando el componente se desmonte
    return cleanup;
  }, [scriptContent]);
  
  // Este componente no renderiza nada visible
  return null;
}