import crypto from 'node:crypto'
import { getAcademySetting } from './db.js'

export type PaymentProviderName = 'mollie' | 'stripe' | 'simulation'

export interface PaymentProviderConfig {
  provider: PaymentProviderName
  live: boolean
  supportedMethods: ('sepa' | 'wero' | 'ideal')[]
}

export function getActiveMollieKey(): string {
  return getAcademySetting('mollie_api_key') || process.env.MOLLIE_API_KEY || ''
}

export function getActiveStripeKey(): string {
  return getAcademySetting('stripe_secret_key') || process.env.STRIPE_SECRET_KEY || ''
}

function resolveActiveGateway(): { provider: PaymentProviderName; key: string } {
  const pref = getAcademySetting('payment_provider') || 'auto'
  const mollieKey = getActiveMollieKey()
  const stripeKey = getActiveStripeKey()

  if (pref === 'direct') {
    return { provider: 'simulation', key: '' }
  }
  if (pref === 'mollie') {
    return mollieKey ? { provider: 'mollie', key: mollieKey } : { provider: 'simulation', key: '' }
  }
  if (pref === 'stripe') {
    return stripeKey ? { provider: 'stripe', key: stripeKey } : { provider: 'simulation', key: '' }
  }
  if (mollieKey) return { provider: 'mollie', key: mollieKey }
  if (stripeKey) return { provider: 'stripe', key: stripeKey }
  return { provider: 'simulation', key: '' }
}

export function getPaymentProviderConfig(): PaymentProviderConfig {
  const { provider } = resolveActiveGateway()
  return {
    provider,
    live: provider !== 'simulation',
    supportedMethods: ['sepa', 'wero', 'ideal'],
  }
}

export async function createPaymentIntent(params: {
  amount: number
  description: string
  method: string
  metadata?: Record<string, string>
  redirectUrl?: string
}): Promise<{
  provider: PaymentProviderName
  externalId: string
  checkoutUrl?: string
  status: string
}> {
  const active = resolveActiveGateway()
  if (active.provider === 'mollie') {
    const mollieKey = active.key
    const res = await fetch('https://api.mollie.com/v2/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${mollieKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: {
          currency: 'EUR',
          value: params.amount.toFixed(2),
        },
        description: params.description,
        redirectUrl: params.redirectUrl || `${process.env.APP_URL || 'http://localhost:5173'}/billing`,
        metadata: params.metadata,
      }),
    })
    if (!res.ok) {
      throw new Error(`Mollie payment creation failed (${res.status})`)
    }
    const data = (await res.json()) as any
    return {
      provider: 'mollie',
      externalId: data.id,
      checkoutUrl: data._links?.checkout?.href,
      status: data.status || 'open',
    }
  }

  if (active.provider === 'stripe') {
    const stripeKey = active.key
    const body = new URLSearchParams({
      amount: String(Math.round(params.amount * 100)),
      currency: 'eur',
      description: params.description,
      'automatic_payment_methods[enabled]': 'true',
    })
    if (params.metadata) {
      for (const [k, v] of Object.entries(params.metadata)) {
        body.set(`metadata[${k}]`, v)
      }
    }
    const res = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    })
    if (!res.ok) {
      throw new Error(`Stripe payment intent failed (${res.status})`)
    }
    const data = (await res.json()) as any
    return {
      provider: 'stripe',
      externalId: data.id,
      status: data.status || 'requires_payment_method',
    }
  }

  return {
    provider: 'simulation',
    externalId: `sim_${crypto.randomUUID().slice(0, 16)}`,
    status: 'paid',
  }
}
