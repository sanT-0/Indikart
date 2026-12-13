export const ADMIN_ROLES = ['admin', 'ops', 'finance', 'support'] as const
export type AdminRole = (typeof ADMIN_ROLES)[number]

export type AdminArea =
  | 'overview'
  | 'orders'
  | 'products'
  | 'vendors'
  | 'payouts'
  | 'content'
  | 'reports'
  | 'settings'
  | 'audit'

// Mirrors the backend route guards in packages/medusa/src/api/admin/*.
export const ROLE_AREAS: Record<AdminRole, AdminArea[]> = {
  admin: ['overview', 'orders', 'products', 'vendors', 'payouts', 'content', 'reports', 'settings', 'audit'],
  ops: ['overview', 'orders', 'products', 'vendors', 'content'],
  finance: ['overview', 'orders', 'payouts', 'reports'],
  support: ['overview', 'orders', 'vendors'],
}

export function can(role: AdminRole, area: AdminArea): boolean {
  return ROLE_AREAS[role].includes(area)
}
