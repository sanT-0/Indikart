import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getAdminDashboard, getAdminMe, type AdminDashboard, type AdminMe } from './api'
import { can, type AdminArea, type AdminRole } from './rbac'

export const SESSION_COOKIE = 'indikart_admin_token'

export const requireToken = cache(async (): Promise<string> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) redirect('/login')
  return token
})

export const requireMe = cache(async (): Promise<AdminMe> => {
  const token = await requireToken()
  const me = await getAdminMe(token)
  if (!me) redirect('/login')
  return me
})

export async function requireArea(area: AdminArea): Promise<AdminMe> {
  const me = await requireMe()
  if (!can(me.role, area)) redirect('/?denied=1')
  return me
}

// True when the signed-in operator may mutate within an area (mirrors the
// backend write guards: notifications dispatch/retry is admin+ops only).
export async function canAct(area: AdminArea): Promise<boolean> {
  const me = await requireMe()
  if (!can(me.role, area)) return false
  if (area === 'notifications') return me.role === 'admin' || me.role === 'ops'
  return true
}

export const requireDashboard = cache(async (): Promise<AdminDashboard> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) redirect('/login')

  const data = await getAdminDashboard(token)
  if (!data) redirect('/login')
  return data
})
