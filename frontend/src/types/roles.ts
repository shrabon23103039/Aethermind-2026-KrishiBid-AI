export type Role = 'farmer' | 'buyer' | 'admin' | 'superadmin';

export const ROLES: readonly Role[] = ['farmer', 'buyer', 'admin', 'superadmin'] as const;

export const ROLE_SATISFIES: Record<Role, readonly Role[]> = {
  farmer: ['farmer'],
  buyer: ['buyer'],
  admin: ['admin', 'superadmin'],
  superadmin: ['superadmin'],
};

export const roleSatisfies = (required: Role, actual: Role | undefined): boolean =>
  Boolean(actual) && ROLE_SATISFIES[required].includes(actual!);

export type SupplierType = 'farmer' | 'retailer' | 'farm_owner' | 'trader';

export const SUPPLIER_TYPES: readonly SupplierType[] = [
  'farmer',
  'retailer',
  'farm_owner',
  'trader',
] as const;
