export const DEVICE_ID_KEY = 'device_id';

export function getDeviceId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(DEVICE_ID_KEY);
}

export function setDeviceId(id: string) {
  localStorage.setItem(DEVICE_ID_KEY, id);
}
