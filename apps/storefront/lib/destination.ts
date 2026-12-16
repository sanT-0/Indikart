export const DESTINATION_COOKIE = 'indikartz_destination'

/** Reads the selected destination country from the client cookie (defaults to IN). */
export function getDestinationCookie(): string {
  if (typeof document === 'undefined') return 'IN'
  const raw = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${DESTINATION_COOKIE}=`))
    ?.split('=')[1]
  const code = raw ? decodeURIComponent(raw).toUpperCase() : ''
  return /^[A-Z]{2}$/.test(code) ? code : 'IN'
}
