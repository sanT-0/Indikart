import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getAdminDashboard, type AdminDashboard } from './api'

export const SESSION_COOKIE = 'indikart_admin_token'

export const requireToken = cache(async (): Promise<string> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) redirect('/login')
  return token
})

export const requireDashboard = cache(async (): Promise<AdminDashboard> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) redirect('/login')

  const data = await getAdminDashboard(token)
  if (!data) redirect('/login')
  return data
})