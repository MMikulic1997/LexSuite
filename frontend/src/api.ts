const TOKEN_KEY = "lexsuite_token";

export function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  // Merge caller-supplied headers, letting them override defaults
  const mergedHeaders = { ...headers, ...(options.headers as Record<string, string> || {}) };

  return fetch(url, { ...options, headers: mergedHeaders }).then((res) => {
    if (res.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = "/login";
    }
    return res;
  });
}
