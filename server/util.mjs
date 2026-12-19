const AVATAR_COLORS = ['#6366f1', '#f97316', '#10b981', '#ec4899', '#0ea5e9', '#8b5cf6']
const BOOK_COLORS = ['#8b5cf6', '#0ea5e9', '#f43f5e', '#22c55e', '#f59e0b', '#64748b']

function hashName(name) {
  let hash = 0
  for (const ch of name) {
    hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) % 9973
  }
  return hash
}

export function avatarColorFor(name) {
  return AVATAR_COLORS[hashName(name) % AVATAR_COLORS.length]
}

export function bookColorFor(name) {
  return BOOK_COLORS[hashName(name) % BOOK_COLORS.length]
}

export function safeJsonParse(value, fallback) {
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}
