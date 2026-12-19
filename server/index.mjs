import crypto from 'node:crypto'
import express from 'express'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { closeDb, db, dbPath, transaction } from './db.mjs'
import { seedDemoData, seedHabits } from './seed.mjs'
import {
  createSession,
  hashPassword,
  requireAuth,
  toPublicUser,
  verifyPassword,
} from './security.mjs'
import { addDays, toDateKey } from './date.mjs'
import { avatarColorFor, bookColorFor, safeJsonParse } from './util.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = (() => {
  const value = Number(process.env.PORT ?? 3000)
  return Number.isInteger(value) && value > 0 ? value : 3000
})()
const HOST = process.env.HOST || '0.0.0.0'

app.disable('x-powered-by')
app.use(express.json({ limit: '2mb' }))

seedDemoData()

function fail(res, status, message) {
  return res.status(status).json({ error: message })
}

function parseHabit(row) {
  const doneDates = safeJsonParse(row.done_dates, [])
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    subtitle: row.subtitle,
    target: row.target,
    unit: row.unit,
    doneDates: Array.isArray(doneDates) ? doneDates : [],
  }
}

function parseBook(row) {
  const words = safeJsonParse(row.words_json, [])
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    isCustom: true,
    words: Array.isArray(words) ? words : [],
  }
}

function parseRecord(row) {
  return {
    id: row.id,
    date: row.date,
    steps: row.steps,
    target: row.target,
    source: row.source,
    evidence: row.evidence,
    passed: Boolean(row.passed),
    createdAt: row.created_at,
  }
}

function parseReadingRecord(row) {
  return {
    id: row.id,
    date: row.date,
    bookTitle: row.book_title,
    author: row.author,
    notes: row.notes,
    minutes: row.minutes,
    source: row.source,
    createdAt: row.created_at,
  }
}

/**
 * 在事务内完成某个习惯的今日打卡。
 * 调用方需保证 habit 属于 userId；重复打卡不会重复增加连续天数。
 */
function completeHabitForUser(userId, habit) {
  const today = toDateKey(new Date())
  const parsedDates = safeJsonParse(habit.done_dates, [])
  const doneDates = Array.isArray(parsedDates) ? parsedDates : []

  if (doneDates.includes(today)) {
    return {
      user: db.prepare('SELECT * FROM users WHERE id = ?').get(userId),
      alreadyDone: true,
    }
  }

  const allHabits = db.prepare('SELECT * FROM habits WHERE user_id = ?').all(userId)
  const alreadyCheckedInToday = allHabits.some((item) => {
    if (item.id === habit.id) return false
    const dates = safeJsonParse(item.done_dates, [])
    return Array.isArray(dates) && dates.includes(today)
  })

  doneDates.push(today)
  db.prepare('UPDATE habits SET done_dates = ? WHERE id = ?').run(
    JSON.stringify(doneDates),
    habit.id,
  )

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId)
  if (!alreadyCheckedInToday) {
    const yesterday = toDateKey(addDays(new Date(), -1))
    const nextStreak = user.last_checkin_date === yesterday ? user.streak + 1 : 1
    db.prepare(
      'UPDATE users SET streak = ?, total_checkins = total_checkins + 1, last_checkin_date = ? WHERE id = ?',
    ).run(nextStreak, today, user.id)
  } else {
    db.prepare('UPDATE users SET total_checkins = total_checkins + 1 WHERE id = ?').run(user.id)
  }

  return {
    user: db.prepare('SELECT * FROM users WHERE id = ?').get(userId),
    alreadyDone: false,
  }
}

function normalizeVocabState(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { selectedBookId: null, records: {} }
  }
  const selectedBookId = typeof value.selectedBookId === 'string' ? value.selectedBookId : null
  const records =
    value.records && typeof value.records === 'object' && !Array.isArray(value.records)
      ? value.records
      : {}
  return { selectedBookId, records }
}

function getOrCreateVocabState(userId) {
  const row = db.prepare('SELECT state_json FROM vocab_states WHERE user_id = ?').get(userId)
  if (!row) {
    const state = { selectedBookId: null, records: {} }
    db.prepare('INSERT OR IGNORE INTO vocab_states (user_id, state_json) VALUES (?, ?)').run(
      userId,
      JSON.stringify(state),
    )
    return state
  }
  return normalizeVocabState(safeJsonParse(row.state_json, null))
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, name: 'rigong', time: new Date().toISOString() })
})

app.post('/api/auth/register', (req, res) => {
  const name = String(req.body?.name ?? '').trim()
  const password = String(req.body?.password ?? '')

  if (name.length < 2 || name.length > 16) {
    return fail(res, 400, '昵称需要 2-16 个字符')
  }
  if (password.length < 6) {
    return fail(res, 400, '密码至少 6 位')
  }

  const existing = db.prepare('SELECT id FROM users WHERE name = ?').get(name)
  if (existing) {
    return fail(res, 409, '这个昵称已经被注册了，换一个试试')
  }

  const id = `u_${crypto.randomUUID()}`
  const { hash, salt } = hashPassword(password)
  const joinedAt = new Date().toISOString()

  try {
    transaction(() => {
      db.prepare(
        `INSERT INTO users
         (id, name, password_hash, password_salt, avatar_color, joined_at, streak, total_checkins, last_checkin_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(id, name, hash, salt, avatarColorFor(name), joinedAt, 0, 0, null)
      seedHabits(id)
      db.prepare('INSERT INTO vocab_states (user_id, state_json) VALUES (?, ?)').run(
        id,
        JSON.stringify({ selectedBookId: null, records: {} }),
      )
    })
  } catch (error) {
    if (String(error?.message ?? '').includes('UNIQUE')) {
      return fail(res, 409, '这个昵称已经被注册了，换一个试试')
    }
    throw error
  }

  const token = createSession(id)
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  res.status(201).json({ token, user: toPublicUser(user) })
})

app.post('/api/auth/login', (req, res) => {
  const name = String(req.body?.name ?? '').trim()
  const password = String(req.body?.password ?? '')
  const user = db.prepare('SELECT * FROM users WHERE name = ?').get(name)

  if (!user || !verifyPassword(password, user.password_hash, user.password_salt)) {
    return fail(res, 401, '昵称或密码不正确')
  }

  const token = createSession(user.id)
  res.json({ token, user: toPublicUser(user) })
})

app.post('/api/auth/logout', requireAuth, (req, res) => {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(req.token)
  res.json({ ok: true })
})

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: toPublicUser(req.user) })
})

app.get('/api/habits', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM habits WHERE user_id = ? ORDER BY rowid')
    .all(req.user.id)
  res.json({ habits: rows.map(parseHabit) })
})

app.post('/api/habits/:habitId/complete', requireAuth, (req, res) => {
  const result = transaction(() => {
    const habit = db
      .prepare('SELECT * FROM habits WHERE id = ? AND user_id = ?')
      .get(req.params.habitId, req.user.id)
    if (!habit) return { notFound: true }
    return completeHabitForUser(req.user.id, habit)
  })

  if (result.notFound) return fail(res, 404, '没有找到这个习惯')
  res.json({ user: toPublicUser(result.user) })
})

app.get('/api/leaderboard', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      'SELECT id, name, avatar_color, streak FROM users ORDER BY streak DESC, joined_at ASC LIMIT 20',
    )
    .all()
  res.json({
    entries: rows.map((row) => ({
      id: row.id,
      name: row.name,
      avatarColor: row.avatar_color,
      streak: row.streak,
      isMe: row.id === req.user.id,
    })),
  })
})

app.get('/api/vocab', requireAuth, (req, res) => {
  const state = getOrCreateVocabState(req.user.id)
  const rows = db
    .prepare('SELECT * FROM custom_books WHERE user_id = ? ORDER BY created_at ASC, rowid ASC')
    .all(req.user.id)
  res.json({ state, customBooks: rows.map(parseBook) })
})

app.put('/api/vocab/state', requireAuth, (req, res) => {
  const body = req.body ?? {}
  const selectedBookId =
    body.selectedBookId === null || typeof body.selectedBookId === 'string'
      ? body.selectedBookId
      : null
  const records = body.records

  if (!records || typeof records !== 'object' || Array.isArray(records)) {
    return fail(res, 400, '背单词进度格式不正确')
  }

  const state = { selectedBookId, records }
  db.prepare(
    `INSERT INTO vocab_states (user_id, state_json) VALUES (?, ?)
     ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json`,
  ).run(req.user.id, JSON.stringify(state))
  res.json({ state })
})

app.post('/api/vocab/books', requireAuth, (req, res) => {
  const name = String(req.body?.name ?? '').trim()
  const description = String(req.body?.description ?? '').trim()
  const rawWords = req.body?.words

  if (name.length < 2) return fail(res, 400, '词本名称至少 2 个字符')
  if (name.length > 30) return fail(res, 400, '词本名称最多 30 个字符')
  if (!Array.isArray(rawWords) || rawWords.length === 0) {
    return fail(res, 400, '至少添加一个单词')
  }
  if (rawWords.length > 1000) return fail(res, 400, '词本最多 1000 个单词')

  const seen = new Set()
  const words = []
  for (const item of rawWords) {
    const word = String(item?.word ?? '').trim()
    const meaning = String(item?.meaning ?? '').trim()
    if (!word || !meaning) {
      return fail(res, 400, '单词格式不正确：每行需要「单词 释义」')
    }
    if (word.length > 80 || meaning.length > 200) {
      return fail(res, 400, '单词或释义太长了')
    }
    const key = word.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    words.push({ id: `custom-${key}-${words.length}`, word, phonetic: '', meaning })
  }
  if (words.length === 0) return fail(res, 400, '至少添加一个单词')

  const id = `custom-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`
  const color = bookColorFor(name)
  const finalDescription = description || `自定义词本 · ${words.length} 词`
  const createdAt = new Date().toISOString()

  transaction(() => {
    db.prepare(
      `INSERT INTO custom_books (id, user_id, name, description, color, words_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, req.user.id, name, finalDescription, color, JSON.stringify(words), createdAt)

    const state = getOrCreateVocabState(req.user.id)
    state.selectedBookId = id
    db.prepare(
      `INSERT INTO vocab_states (user_id, state_json) VALUES (?, ?)
       ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json`,
    ).run(req.user.id, JSON.stringify(state))
  })

  res.status(201).json({
    book: {
      id,
      name,
      description: finalDescription,
      color,
      isCustom: true,
      words,
    },
  })
})

app.delete('/api/vocab/books/:bookId', requireAuth, (req, res) => {
  const book = db
    .prepare('SELECT id FROM custom_books WHERE id = ? AND user_id = ?')
    .get(req.params.bookId, req.user.id)
  if (!book) return fail(res, 404, '词本不存在')

  transaction(() => {
    db.prepare('DELETE FROM custom_books WHERE id = ? AND user_id = ?').run(
      req.params.bookId,
      req.user.id,
    )
    const state = getOrCreateVocabState(req.user.id)
    if (state.selectedBookId === req.params.bookId) {
      state.selectedBookId = null
      db.prepare('UPDATE vocab_states SET state_json = ? WHERE user_id = ?').run(
        JSON.stringify(state),
        req.user.id,
      )
    }
  })

  res.json({ ok: true })
})

app.get('/api/steps/records', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      'SELECT * FROM steps_records WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 100',
    )
    .all(req.user.id)
  res.json({ records: rows.map(parseRecord) })
})

app.post('/api/steps/records', requireAuth, (req, res) => {
  const body = req.body ?? {}
  const steps = Number(body.steps)
  const target = Number(body.target)
  const source = String(body.source ?? '')
  const date =
    typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
      ? body.date
      : toDateKey(new Date())
  const evidence = String(body.evidence ?? '').slice(0, 200)

  if (!Number.isInteger(steps) || steps <= 0 || steps > 100000) {
    return fail(res, 400, '步数不正确')
  }
  if (!Number.isInteger(target) || target <= 0 || target > 100000) {
    return fail(res, 400, '目标步数不正确')
  }
  if (!['huawei', 'apple', 'wechat'].includes(source)) {
    return fail(res, 400, '数据来源不正确')
  }

  const passed = steps >= target
  const id = `step-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`
  const createdAt = new Date().toISOString()

  db.prepare(
    `INSERT INTO steps_records
     (id, user_id, date, steps, target, source, evidence, passed, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, req.user.id, date, steps, target, source, evidence, passed ? 1 : 0, createdAt)

  res.status(201).json({
    record: { id, date, steps, target, source, evidence, passed, createdAt },
  })
})

app.get('/api/reading/records', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      'SELECT * FROM reading_records WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 50',
    )
    .all(req.user.id)
  res.json({ records: rows.map(parseReadingRecord) })
})

app.post('/api/reading/checkin', requireAuth, (req, res) => {
  const body = req.body ?? {}
  const source = body.source === 'online' ? 'online' : 'book'
  let bookTitle = String(body.bookTitle ?? '').trim().slice(0, 120)
  const author = String(body.author ?? '').trim().slice(0, 80)
  const notes = String(body.notes ?? '').trim().slice(0, 1000)
  const minutes = Number(body.minutes ?? 0)

  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) {
    return fail(res, 400, '阅读时长不正确')
  }
  if (!bookTitle) {
    if (source === 'online') bookTitle = '在线阅读'
    else return fail(res, 400, '请填写书名')
  }

  const habit = db
    .prepare('SELECT * FROM habits WHERE user_id = ? AND type = ?')
    .get(req.user.id, 'reading')
  if (!habit) return fail(res, 404, '没有找到阅读习惯')

  const date = toDateKey(new Date())
  const id = `read-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`
  const createdAt = new Date().toISOString()

  const result = transaction(() => {
    const currentHabit = db
      .prepare('SELECT * FROM habits WHERE id = ? AND user_id = ?')
      .get(habit.id, req.user.id)
    if (!currentHabit) return { notFound: true }
    if (source === 'online' && minutes < currentHabit.target) {
      return { tooShort: true, target: currentHabit.target }
    }

    db.prepare(
      `INSERT INTO reading_records
       (id, user_id, date, book_title, author, notes, minutes, source, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, req.user.id, date, bookTitle, author, notes, minutes, source, createdAt)
    return completeHabitForUser(req.user.id, currentHabit)
  })

  if (result.notFound) return fail(res, 404, '没有找到阅读习惯')
  if (result.tooShort) {
    return fail(res, 400, `在线阅读需要满 ${result.target} 分钟才能打卡`)
  }

  res.status(201).json({
    record: {
      id,
      date,
      bookTitle,
      author,
      notes,
      minutes,
      source,
      createdAt,
    },
    user: toPublicUser(result.user),
  })
})

app.post('/api/reading/ai/chat', requireAuth, async (req, res) => {
  const body = req.body ?? {}
  const baseUrl = String(body.baseUrl ?? '').trim().slice(0, 500)
  const apiKey = String(body.apiKey ?? '').trim().slice(0, 500)
  const model = String(body.model ?? '').trim().slice(0, 120)
  const bookTitle = String(body.bookTitle ?? '').trim().slice(0, 120)
  const author = String(body.author ?? '').trim().slice(0, 80)

  if (!/^https?:\/\//i.test(baseUrl)) {
    return fail(res, 400, 'API 地址需要以 http:// 或 https:// 开头')
  }
  if (!apiKey) return fail(res, 400, '请填写 API Key')
  if (!model) return fail(res, 400, '请填写模型名称')
  if (!bookTitle) return fail(res, 400, '请先填写书名')

  const rawMessages = Array.isArray(body.messages) ? body.messages : []
  const messages = rawMessages
    .filter(
      (item) =>
        item &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string',
    )
    .slice(-12)
    .map((item) => ({ role: item.role, content: item.content.slice(0, 4000) }))

  if (messages.length === 0) return fail(res, 400, '请先输入想和 AI 聊的内容')

  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl.replace(/\/+$/, '')}/chat/completions`
  const systemPrompt = `你是一个阅读陪伴助手。用户正在读《${bookTitle}》${author ? `（作者：${author}）` : ''}。请围绕这本书与用户交流：可以概括内容、分析人物和主题、提出思考题，也可以鼓励用户表达自己的观点。不要编造用户没有提供、你也不确定的书本细节；不确定时请直接说明。回答用中文，简洁、具体、有启发性。`

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        temperature: 0.7,
        max_tokens: 800,
      }),
      signal: AbortSignal.timeout(60000),
    })

    const data = await upstream.json().catch(() => null)
    if (!upstream.ok) {
      const rawMessage =
        data?.error?.message ?? data?.message ?? `AI 接口返回 ${upstream.status}`
      const safeMessage = String(rawMessage).replaceAll(apiKey, '***').slice(0, 300)
      return fail(res, 502, `AI 接口调用失败：${safeMessage}`)
    }

    const content = data?.choices?.[0]?.message?.content
    const reply =
      typeof content === 'string'
        ? content
        : Array.isArray(content)
          ? content
              .map((part) => (typeof part === 'string' ? part : (part?.text ?? '')))
              .join('')
          : ''

    if (!reply.trim()) return fail(res, 502, 'AI 接口没有返回内容')
    res.json({ reply })
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      return fail(res, 504, 'AI 接口响应超时，请稍后重试')
    }
    return fail(res, 502, 'AI 接口连接失败，请检查 API 地址和网络')
  }
})

app.use('/api', (_req, res) => {
  res.status(404).json({ error: '接口不存在' })
})

const distDir = path.join(__dirname, '..', 'dist')
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
}

app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api')) return next()
  const indexFile = path.join(distDir, 'index.html')
  if (fs.existsSync(indexFile)) return res.sendFile(indexFile)
  return res.status(503).send('前端还没有构建，请先在项目目录运行 pnpm build')
})

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error)
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: '请求格式不正确' })
  }
  console.error(error)
  res.status(500).json({ error: '服务器开小差了，请稍后再试' })
})

function lanAddresses() {
  const addresses = []
  for (const [name, interfaces] of Object.entries(os.networkInterfaces())) {
    for (const info of interfaces ?? []) {
      if (info.internal) continue
      if (info.family === 'IPv4' || info.family === 4) {
        addresses.push({ name, address: info.address })
      }
    }
  }

  // 真实网卡排在 WSL / 虚拟机 / VPN 网卡前面，方便直接复制正确的地址
  const virtualName = /wsl|vethernet|virtual|vmware|vbox|tailscale|zerotier/i
  return addresses.sort(
    (a, b) => Number(virtualName.test(a.name)) - Number(virtualName.test(b.name)),
  )
}

const server = app.listen(PORT, HOST, () => {
  console.log('')
  console.log('  日拱后端已启动')
  console.log(`  本机访问:   http://localhost:${PORT}`)
  const addresses = lanAddresses()
  if (addresses.length > 0) {
    for (const item of addresses) {
      console.log(`  局域网访问: http://${item.address}:${PORT}  (${item.name})`)
    }
  } else {
    console.log('  局域网访问: 未检测到可用的局域网 IPv4 地址')
  }
  console.log(`  数据库:     ${dbPath}`)
  console.log('')
  console.log('  同一 Wi-Fi / 局域网下的设备可以打开上面的局域网地址。')
  console.log('  如果打不开，请检查 Windows 防火墙是否允许 Node.js 的专用网络入站。')
  console.log('')
})

let shuttingDown = false
function shutdown() {
  if (shuttingDown) return
  shuttingDown = true
  server.close(() => {
    closeDb()
    process.exit(0)
  })
  setTimeout(() => {
    closeDb()
    process.exit(0)
  }, 1500).unref()
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
