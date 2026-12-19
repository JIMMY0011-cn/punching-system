import crypto from 'node:crypto'
import { db } from './db.mjs'

const KEY_LENGTH = 64
const SESSION_DAYS = 30

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, KEY_LENGTH).toString('hex')
  return { hash, salt }
}

export function verifyPassword(password, hash, salt) {
  const candidate = crypto.scryptSync(password, salt, KEY_LENGTH)
  const expected = Buffer.from(hash, 'hex')
  if (candidate.length !== expected.length) return false
  return crypto.timingSafeEqual(candidate, expected)
}

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex')
  const now = new Date()
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  db.prepare(
    'INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
  ).run(token, userId, now.toISOString(), expiresAt.toISOString())
  return token
}

export function getSessionUser(token) {
  const row = db
    .prepare(
      `SELECT u.*, s.token AS session_token, s.expires_at AS session_expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`,
    )
    .get(token)

  if (!row) return null
  if (new Date(row.session_expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
    return null
  }
  return row
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!token) {
    return res.status(401).json({ error: '请先登录' })
  }

  const user = getSessionUser(token)
  if (!user) {
    return res.status(401).json({ error: '登录已过期，请重新登录' })
  }

  req.user = user
  req.token = token
  next()
}

export function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    avatarColor: user.avatar_color,
    joinedAt: user.joined_at,
    streak: user.streak,
    totalCheckins: user.total_checkins,
    lastCheckinDate: user.last_checkin_date ?? null,
  }
}
