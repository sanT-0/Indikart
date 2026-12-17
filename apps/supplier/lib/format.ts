import { formatCurrency, formatDate } from '@indikart/ui/utils'

export function money(amount: number | string, currency = 'inr'): string {
  const code = currency.toUpperCase()
  return formatCurrency(Number(amount) / 100, code, code === 'INR' ? 'en-IN' : 'en-US')
}

export function date(value: string): string {
  return formatDate(value, 'en-IN')
}
