import crypto from 'node:crypto'
import db, { getAcademySetting } from './db.js'

export interface SendEmailParams {
  to: string
  subject: string
  html: string
  text?: string
}

export function getActiveResendKey(): string {
  return getAcademySetting('resend_api_key') || process.env.RESEND_API_KEY || ''
}

export function isEmailConfigured(): boolean {
  return Boolean(getActiveResendKey())
}

export async function sendEmail(params: SendEmailParams): Promise<{ sent: boolean; provider: string }> {
  const apiKey = getActiveResendKey()
  const from =
    getAcademySetting('email_from') ||
    process.env.EMAIL_FROM ||
    'CIC Tennis Portal <noreply@cic-tennis.nl>'

  if (apiKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [params.to],
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
      })
      const status = res.ok ? 'sent' : `failed_${res.status}`
      logEmail(params.to, params.subject, 'resend', status)
      return { sent: res.ok, provider: 'resend' }
    } catch {
      logEmail(params.to, params.subject, 'resend', 'error')
      return { sent: false, provider: 'resend' }
    }
  }

  // Sandbox fallback
  console.log(`📧 [Email Sandbox] To: ${params.to} | Subject: ${params.subject}`)
  logEmail(params.to, params.subject, 'sandbox', 'logged')
  return { sent: true, provider: 'sandbox' }
}

function logEmail(recipient: string, subject: string, provider: string, status: string) {
  try {
    db.prepare(
      `INSERT INTO email_logs (id, recipient, subject, provider, status)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(crypto.randomUUID(), recipient, subject, provider, status)
  } catch {
    /* ignore if email_logs not ready */
  }
}
