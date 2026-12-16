import { create } from 'zustand';

import type { AuthSession } from './types';

type AuthStatus = 'restoring' | 'anonymous' | 'authenticated';

type AuthStore = {
  status: AuthStatus;
  session: AuthSession | null;
  setSession: (session: AuthSession) => void;
  setStatus: (status: AuthStatus) => void;
  clearSession: () => void;
};

export const useAuthStore = create<AuthStore>((set) => ({
  status: 'restoring',
  session: null,
  setSession: (session) => set({ session, status: 'authenticated' }),
  setStatus: (status) => set({ status }),
  clearSession: () => set({ session: null, status: 'anonymous' }),
}));
