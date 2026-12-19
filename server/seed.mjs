import { db, transaction } from './db.mjs'
import { addDays, toDateKey } from './date.mjs'
import { hashPassword } from './security.mjs'

export const DEMO_USER_ID = 'demo-user'
export const DEMO_NAME = '小拱'
export const DEMO_PASSWORD = '123456'

/** 新用户注册时创建三个默认习惯，重复调用不会重复插入 */
export function seedHabits(userId) {
  const habits = [
    {
      id: `${userId}-vocab`,
      type: 'vocab',
      title: '背单词',
      subtitle: '每日 10 个新词 + 到期复习',
      target: 10,
      unit: '词',
    },
    {
      id: `${userId}-steps`,
      type: 'steps',
      title: '运动打卡',
      subtitle: '同步步数 · 目标 8000 步',
      target: 8000,
      unit: '步',
    },
    {
      id: `${userId}-reading`,
      type: 'reading',
      title: '阅读',
      subtitle: '在线阅读 20 分钟 / 记录在读的书 · AI 伴读',
      target: 20,
      unit: '分钟',
    },
  ]

  const insert = db.prepare(
    `INSERT OR IGNORE INTO habits
     (id, user_id, type, title, subtitle, target, unit, done_dates)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
  for (const habit of habits) {
    insert.run(habit.id, userId, habit.type, habit.title, habit.subtitle, habit.target, habit.unit, '[]')
  }
  return habits
}

function seedDemoUser() {
  const existing = db
    .prepare('SELECT id FROM users WHERE id = ? OR name = ?')
    .get(DEMO_USER_ID, DEMO_NAME)

  if (!existing) {
    const { hash, salt } = hashPassword(DEMO_PASSWORD)
    const joinedAt = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString()
    transaction(() => {
      db.prepare(
        `INSERT INTO users
         (id, name, password_hash, password_salt, avatar_color, joined_at, streak, total_checkins, last_checkin_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        DEMO_USER_ID,
        DEMO_NAME,
        hash,
        salt,
        '#6366f1',
        joinedAt,
        12,
        46,
        toDateKey(addDays(new Date(), -1)),
      )
      seedHabits(DEMO_USER_ID)
      db.prepare(
        'INSERT OR IGNORE INTO vocab_states (user_id, state_json) VALUES (?, ?)',
      ).run(DEMO_USER_ID, JSON.stringify({ selectedBookId: null, records: {} }))
    })
    return
  }

  if (existing.id !== DEMO_USER_ID) {
    console.warn(`[seed] 已存在名为「${DEMO_NAME}」的账号，跳过演示账号创建`)
    return
  }

  // 兼容半初始化的数据库：补齐习惯和背单词状态
  seedHabits(DEMO_USER_ID)
  db.prepare(
    'INSERT OR IGNORE INTO vocab_states (user_id, state_json) VALUES (?, ?)',
  ).run(DEMO_USER_ID, JSON.stringify({ selectedBookId: null, records: {} }))
}

function seedDemoPeers() {
  const peers = [
    { id: 'u-lin', name: '林小满', color: '#10b981', streak: 18, total: 54 },
    { id: 'u-chen', name: '陈一诺', color: '#f97316', streak: 9, total: 27 },
    { id: 'u-zhou', name: '周予安', color: '#0ea5e9', streak: 6, total: 18 },
    { id: 'u-song', name: '宋知夏', color: '#ec4899', streak: 4, total: 12 },
  ]

  for (const peer of peers) {
    const existing = db
      .prepare('SELECT id FROM users WHERE id = ? OR name = ?')
      .get(peer.id, peer.name)
    if (existing) continue

    const { hash, salt } = hashPassword(`peer-${peer.id}-${Math.random().toString(36).slice(2)}`)
    const joinedAt = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    db.prepare(
      `INSERT INTO users
       (id, name, password_hash, password_salt, avatar_color, joined_at, streak, total_checkins, last_checkin_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      peer.id,
      peer.name,
      hash,
      salt,
      peer.color,
      joinedAt,
      peer.streak,
      peer.total,
      toDateKey(addDays(new Date(), -1)),
    )
  }
}

/** 启动时调用：演示账号、三个习惯、排行榜里的几个同学 */
export function seedDemoData() {
  seedDemoUser()
  seedDemoPeers()
}
