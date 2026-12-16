import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getVendorDashboard, type VendorDashboard } from './api'

export const SESSION_COOKIE = 'indikart_vendor_token'

// `cache` dedupes the fetch between the layout and the page in one request.
export const requireDashboard = cache(async (): Promise<VendorDashboard> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) redirect('/login')

  let data: VendorDashboard | null = null
  try {
    data = await getVendorDashboard(token)
  } catch {
    redirect('/login?error=backend')
  }
  if (!data) redirect('/login')
  return data
})

export async function getVendorToken(): Promise<string | null> {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null
}
