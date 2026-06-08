import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { getDeviceId, setDeviceId } from '@/lib/device-id';
import { setGuestToken } from '@/lib/auth-token';
import {
  createDeviceId,
  fetchAuthMe,
  guestLogin,
  updateAuthProfile,
  type GuestProfile,
} from '@/lib/api';

interface AuthStore {
  token: string | null;
  deviceId: string | null;
  user: GuestProfile | null;
  sessionReady: boolean;
  sessionError: string | null;
  initGuestSession: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveProfile: (patch: {
    name?: string;
    email?: string;
    phone?: string;
    shippingAddress?: GuestProfile['shippingAddress'];
  }) => Promise<boolean>;
  logout: () => void;
}

let initPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      token: null,
      deviceId: null,
      user: null,
      sessionReady: false,
      sessionError: null,

      initGuestSession: async () => {
        if (initPromise) return initPromise;

        initPromise = (async () => {
          try {
            let deviceId = getDeviceId() ?? get().deviceId;
            if (!deviceId) {
              const created = await createDeviceId();
              if (!created?.deviceId) throw new Error('device_create_failed');
              deviceId = created.deviceId;
              setDeviceId(deviceId);
            }

            const session = await guestLogin(deviceId);
            if (!session?.token) throw new Error('guest_login_failed');

            setGuestToken(session.token);
            set({
              token: session.token,
              deviceId,
              user: session.user,
              sessionReady: true,
              sessionError: null,
            });
          } catch {
            set({
              sessionReady: true,
              sessionError: 'Không thể khởi tạo phiên khách.',
            });
          } finally {
            initPromise = null;
          }
        })();

        return initPromise;
      },

      refreshProfile: async () => {
        const profile = await fetchAuthMe();
        if (profile) set({ user: profile });
      },

      saveProfile: async (patch) => {
        const profile = await updateAuthProfile(patch);
        if (!profile) return false;
        set({ user: profile });
        return true;
      },

      logout: () => {
        setGuestToken(null);
        set({ token: null, user: null, sessionReady: false });
        void get().initGuestSession();
      },
    }),
    {
      name: 'guest-auth-storage',
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({
        token: s.token,
        deviceId: s.deviceId,
        user: s.user,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.token) setGuestToken(state.token);
      },
    },
  ),
);
