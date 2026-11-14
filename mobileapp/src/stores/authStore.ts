import { create } from 'zustand';
import type { Account } from '../models/account';

export type AuthStatus = 'authenticated' | 'anonymous';

export type AuthState = {
  account: Account | null;
  status: AuthStatus;
  revision: number;
  setSession(account: Account | null, status: AuthStatus): void;
};

export const useAuthStore = create<AuthState>((set) => ({
  account: null,
  status: 'anonymous',
  revision: 0,
  setSession: (account, status) => set((state) => ({
    account, status, revision: state.revision + 1,
  })),
}));
