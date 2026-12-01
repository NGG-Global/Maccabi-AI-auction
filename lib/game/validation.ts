import type { Locale } from '@/lib/i18n/locale'
import { apiDict } from '@/lib/i18n/dict/api'

export interface BidValidationInput {
  amount: number
  walletBalance: number
  existingBidAmount: number | null
  roundStatus: string
}

export interface BidValidationResult {
  valid: boolean
  error?: string
}

/** The same checks as submit_bid; the error is in `locale` (Hebrew by default). */
export function validateBid(input: BidValidationInput, locale: Locale = 'he'): BidValidationResult {
  const { amount, walletBalance, existingBidAmount, roundStatus } = input
  const t = apiDict[locale].bid

  if (roundStatus !== 'open') {
    return { valid: false, error: t.round_not_open }
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    return { valid: false, error: t.invalid_amount }
  }
  if (amount > walletBalance) {
    return { valid: false, error: t.insufficient_balance }
  }
  if (existingBidAmount !== null && amount <= existingBidAmount) {
    return { valid: false, error: t.bid_not_higher }
  }

  return { valid: true }
}
