import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getSupplierProfile, type SupplierProfile } from './api'

export const SESSION_COOKIE = 'indikartz_supplier_token'

export const requireSupplier = cache(async (): Promise<SupplierProfile> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) redirect('/login')

  let profile: SupplierProfile | null = null
  try {
    profile = await getSupplierProfile(token)
  } catch {
    redirect('/login?error=backend')
  }
  if (!profile) redirect('/login')
  return profile
})
