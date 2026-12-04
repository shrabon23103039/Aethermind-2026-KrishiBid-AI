import type { AuthResult, Role, UserDto } from '@krishibid/shared';
import { create } from 'zustand';

const STORAGE_KEY = 'krishibid_demo_user';
const now = new Date().toISOString();

export const DEMO_USERS: Record<Role, UserDto> = {
  farmer: {
    id: 'demo-farmer-1',
    name: 'মোঃ রহিম উদ্দিন (Demo Farmer)',
    phone: '01711000001',
    role: 'farmer',
    district: 'Bogura',
    locale: 'bn',
    createdAt: now,
  },
  buyer: {
    id: 'demo-buyer-1',
    name: 'তানভীর আহমেদ (Demo Buyer)',
    phone: '01811000002',
    role: 'buyer',
    district: 'Dhaka',
    locale: 'bn',
    createdAt: now,
  },
  admin: {
    id: 'demo-admin-1',
    name: 'প্রশাসক (Demo Admin)',
    phone: '01911000003',
    role: 'admin',
    district: 'Dhaka',
    locale: 'bn',
    createdAt: now,
  },
  superadmin: {
    id: 'demo-admin-1',
    name: 'সুপার অ্যাডমিন (Demo Admin)',
    phone: '01911000003',
    role: 'superadmin',
    district: 'Dhaka',
    locale: 'bn',
    createdAt: now,
  },
};

interface AuthState {
  user: UserDto | null;
  initialising: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  demoLogin: (role: Role) => Promise<void>;
  logout: () => Promise<void>;
  restore: () => Promise<void>;
}

function readStoredUser(): UserDto | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserDto) : null;
  } catch {
    return null;
  }
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  initialising: true,

  login: async (identifier, _password) => {
    const lower = identifier.toLowerCase();
    const role: Role = lower.includes('admin')
      ? 'admin'
      : lower.includes('buyer')
        ? 'buyer'
        : 'farmer';
    const user = DEMO_USERS[role];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    set({ user });
  },

  demoLogin: async (role) => {
    const user = DEMO_USERS[role] ?? DEMO_USERS.farmer;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    set({ user });
  },

  logout: async () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ user: null });
  },

  restore: async () => {
    const user = readStoredUser();
    set({ user, initialising: false });
  },
}));

export function getDemoAuthResult(role: Role): AuthResult {
  return {
    accessToken: `demo-token-${role}`,
    expiresIn: 3600,
    user: DEMO_USERS[role],
  };
}
