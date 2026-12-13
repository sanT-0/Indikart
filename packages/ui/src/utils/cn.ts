import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(
  amount: number,
  currency: string = 'USD',
  locale: string = 'en-US',
  options: Intl.NumberFormatOptions = {}
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'JPY' ? 0 : 2,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
    ...options,
  }).format(amount)
}

export function formatDate(
  date: Date | string,
  locale: string = 'en-US',
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }
): string {
  return new Intl.DateTimeFormat(locale, options).format(new Date(date))
}

// Single export-pricing rule so USD can never drift from INR.
export const INR_PER_USD = 84
export const EXPORT_UPLIFT = 1.6 // duties, insurance and export handling

/** paise in -> cents out, rounded to whole cents. */
export function exportPriceUsd(priceInr: number): number {
  return Math.round((priceInr / INR_PER_USD) * EXPORT_UPLIFT)
}
