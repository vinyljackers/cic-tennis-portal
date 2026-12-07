import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { NextFunction, Request, Response } from 'express'
import db from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SECRET_PATH = path.join(__dirname, '..', 'data', '.auth-secret')

function loadOrCreateSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET
  }
  try {
    if (fs.existsSync(SECRET_PATH)) {
      const saved = fs.readFileSync(SECRET_PATH, 'utf8').trim()
      if (saved.length >= 32) return saved
    }
    fs.mkdirSync(path.dirname(SECRET_PATH), { recursive: true })
    const generated = crypto.randomBytes(32).toString('hex')
    fs.writeFileSync(SECRET_PATH, generated, { mode: 0o600 })
    return generated
  } catch {
    return crypto.randomBytes(32).toString('hex')
  }
}

const AUTH_SECRET = loadOrCreateSecret()

// ─── Password Hashing (scrypt) ───────────────────────────────────────────────

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${derived}`
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored) return false
  if (stored.startsWith('scrypt$')) {
    const parts = stored.split('$')
    if (parts.length !== 3) return false
    const [, salt, hashHex] = parts
    try {
      const expected = Buffer.from(hashHex, 'hex')
      const derived = crypto.scryptSync(password, salt, expected.length)
      return expected.length === derived.length && crypto.timingSafeEqual(expected, derived)
    } catch {
      return false
    }
  }
  // Legacy plaintext fallback (caller upgrades immediately)
  const a = Buffer.from(password, 'utf8')
  const b = Buffer.from(stored, 'utf8')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

// ─── HS256 JWT ───────────────────────────────────────────────────────────────

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

function base64UrlDecode(input: string): Buffer {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4))
  return Buffer.from(input.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64')
}

export interface TokenPayload {
  sub: string
  role: string
  email: string
  iat: number
  exp: number
}

export function signToken(
  payload: { sub: string; role: string; email: string },
  expiresInSeconds = 7 * 24 * 3600,
): string {
  const now = Math.floor(Date.now() / 1000)
  const fullPayload: TokenPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  }
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = base64UrlEncode(JSON.stringify(fullPayload))
  const signingInput = `${header}.${body}`
  const sig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(signingInput)
    .digest()
  return `${signingInput}.${base64UrlEncode(sig)}`
}

export function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [header, body, sig] = parts
  const signingInput = `${header}.${body}`
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', AUTH_SECRET).update(signingInput).digest(),
  )
  const a = Buffer.from(sig, 'utf8')
  const b = Buffer.from(expectedSig, 'utf8')
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const parsed = JSON.parse(base64UrlDecode(body).toString('utf8')) as TokenPayload
    if (!parsed.sub || !parsed.exp || parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

// ─── Auth Types & Middleware ─────────────────────────────────────────────────

export interface AuthUser {
  id: string
  email: string
  full_name: string
  role: string
  vip_tier: string
  is_active: boolean
  club_ids: string[]
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser
    }
  }
}

export function isManagerRole(role: string): boolean {
  return role === 'manager' || role === 'owner'
}

export function isStaffRole(role: string): boolean {
  return role === 'coach' || role === 'manager' || role === 'owner'
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' })
    return
  }
  const token = header.slice(7).trim()
  const payload = verifyToken(token)
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired token' })
    return
  }

  const row = db
    .prepare('SELECT id, email, full_name, role, vip_tier, is_active FROM users WHERE id = ?')
    .get(payload.sub) as
    | {
        id: string
        email: string
        full_name: string
        role: string
        vip_tier: string
        is_active: number
      }
    | undefined

  if (!row) {
    res.status(401).json({ error: 'User not found' })
    return
  }

  if (row.is_active === 0) {
    res.status(403).json({ error: 'Account is deactivated' })
    return
  }

  const clubs = db
    .prepare('SELECT club_id FROM user_club_assignments WHERE user_id = ?')
    .all(row.id) as { club_id: string }[]

  req.user = {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    role: row.role,
    vip_tier: row.vip_tier,
    is_active: Boolean(row.is_active),
    club_ids: clubs.map((c) => c.club_id),
  }
  next()
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' })
      return
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' })
      return
    }
    next()
  }
}

// ─── Safe SQL Update Helper ──────────────────────────────────────────────────

export function buildSafeUpdate(
  body: Record<string, unknown>,
  allowedCols: readonly string[],
  boolCols: readonly string[] = [],
  jsonCols: readonly string[] = [],
): { sets: string; values: unknown[] } | null {
  if (!body || typeof body !== 'object') return null
  const fields = Object.keys(body).filter(
    (k) => allowedCols.includes(k) && body[k] !== undefined,
  )
  if (fields.length === 0) return null

  const sets = fields.map((f) => `${f} = ?`).join(', ')
  const values = fields.map((f) => {
    const val = body[f]
    if (boolCols.includes(f)) {
      return val ? 1 : 0
    }
    if (jsonCols.includes(f)) {
      return typeof val === 'string' ? val : JSON.stringify(val ?? [])
    }
    if (typeof val === 'boolean') {
      return val ? 1 : 0
    }
    return val
  })
  return { sets, values }
}
