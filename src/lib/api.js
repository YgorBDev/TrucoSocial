const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/$/, "");

export const isBackendEnabled = Boolean(API_BASE);

export async function apiRequest(path, options = {}) {
  if (!API_BASE) throw new Error("Configure VITE_API_URL para conectar ao backend e salvar os dados no banco.");
  let response;
  try {
    const isFormData = options.body instanceof FormData;
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Não foi possível conectar ao servidor. Verifique se o backend está em execução.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || `A solicitação falhou (${response.status}).`);
  }
  if (response.status === 204) return null;
  return response.json();
}
