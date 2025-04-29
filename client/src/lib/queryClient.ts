import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    try {
      // Intentar obtener el contenido como JSON
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await res.json();
        throw new Error(data.message || `Error del servidor: ${res.status}`);
      } else {
        // Si no es JSON, obtener como texto
        const text = await res.text();
        
        // Si es un error de "Service Unavailable", personalizar el mensaje
        if (text.includes('Service Unavailable')) {
          throw new Error('El servicio de base de datos no está disponible. Por favor, inténtalo más tarde.');
        } else {
          throw new Error(`${res.status}: ${text || res.statusText}`);
        }
      }
    } catch (error) {
      // Si hay un error al procesar la respuesta
      if (error instanceof Error) {
        throw error; // Reenviar el error si ya es una instancia de Error
      } else {
        throw new Error(`Error del servidor: ${res.status} ${res.statusText}`);
      }
    }
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey[0] as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
