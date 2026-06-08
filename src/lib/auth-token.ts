export const GUEST_TOKEN_KEY = 'guest_token';

export function getGuestToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(GUEST_TOKEN_KEY);
}

export function setGuestToken(token: string | null) {
  if (!token) localStorage.removeItem(GUEST_TOKEN_KEY);
  else localStorage.setItem(GUEST_TOKEN_KEY, token);
}

export function authHeaders(): Record<string, string> {
  const token = getGuestToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
