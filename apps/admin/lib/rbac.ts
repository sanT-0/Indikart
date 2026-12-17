export const ADMIN_ROLES = ['admin', 'ops', 'finance', 'support'] as const
export type AdminRole = (typeof ADMIN_ROLES)[number]

export type AdminArea =
  | 'overview'
  | 'orders'
  | 'export-ops'
  | 'rfqs'
  | 'products'
  | 'catalogue'
  | 'compliance'
  | 'shipping'
  | 'pricing'
  | 'vendors'
  | 'buyers'
  | 'suppliers'
  | 'payouts'
  | 'payments'
  | 'notifications'
  | 'reviews'
  | 'tickets'
  | 'content'
  | 'reports'
  | 'settings'
  | 'audit'

// Mirrors the backend route guards in packages/medusa/src/api/admin/*.
export const ROLE_AREAS: Record<AdminRole, AdminArea[]> = {
  admin: ['overview', 'orders', 'export-ops', 'rfqs', 'products', 'catalogue', 'compliance', 'shipping', 'pricing', 'vendors', 'buyers', 'suppliers', 'payouts', 'payments', 'notifications', 'reviews', 'tickets', 'content', 'reports', 'settings', 'audit'],
  ops: ['overview', 'orders', 'export-ops', 'rfqs', 'products', 'catalogue', 'compliance', 'shipping', 'pricing', 'vendors', 'buyers', 'suppliers', 'content', 'notifications', 'reviews', 'tickets'],
  finance: ['overview', 'orders', 'rfqs', 'payouts', 'payments', 'reports'],
  support: ['overview', 'orders', 'rfqs', 'vendors', 'buyers', 'suppliers', 'notifications', 'tickets'],
}

export function can(role: AdminRole, area: AdminArea): boolean {
  return ROLE_AREAS[role].includes(area)
}
