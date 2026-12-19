import { formatCurrency } from '@indikart/ui/utils'

export function quoteMoney(
  quote: {
    total_inr: number | string
    display_currency: string
    fx_rate_to_inr: number | string
  },
  locale = 'en-IN'
): string {
  const rate = Number(quote.fx_rate_to_inr) || 1
  const amount = Number(quote.total_inr) / rate / 100
  return formatCurrency(amount, quote.display_currency || 'INR', locale)
}

export function rfqBadgeVariant(status: string): 'success' | 'warning' | 'error' | 'secondary' {
  if (status === 'converted' || status === 'accepted') return 'success'
  if (status === 'rejected' || status === 'cancelled' || status === 'expired') return 'error'
  if (status === 'quoted' || status === 'negotiating' || status === 'in_review') return 'warning'
  return 'secondary'
}
