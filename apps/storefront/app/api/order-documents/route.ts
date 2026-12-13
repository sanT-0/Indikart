// Streams the buyer's invoice PDF from the backend; email stays server-side.
export async function GET(req: Request) {
  const url = new URL(req.url)
  const id = url.searchParams.get('id') ?? ''
  const email = url.searchParams.get('email') ?? ''
  const base = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
  const key = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY

  if (!id || !email || !base || !key) return new Response('Not found', { status: 404 })

  const res = await fetch(
    `${base.replace(/\/$/, '')}/store/order-status/${encodeURIComponent(id)}/documents?email=${encodeURIComponent(email)}`,
    { headers: { 'x-publishable-api-key': key }, cache: 'no-store' }
  )
  if (!res.ok) return new Response('Not found', { status: res.status })

  return new Response(await res.arrayBuffer(), {
    headers: { 'content-type': 'application/pdf', 'content-disposition': 'inline' },
  })
}
