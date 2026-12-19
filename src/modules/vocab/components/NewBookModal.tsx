import { useState } from 'react'
import { X } from 'lucide-react'

interface NewBookModalProps {
  onClose: () => void
  onCreate: (input: {
    name: string
    description: string
    words: { word: string; meaning: string }[]
  }) => Promise<void> | void
}

interface ParsedLine {
  word: string
  meaning: string
}

function parseWordLines(text: string): { words: ParsedLine[]; invalid: string[] } {
  const words: ParsedLine[] = []
  const invalid: string[] = []
  const seen = new Set<string>()

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^[-•]\s*/, '')
    if (!line) continue

    const match = line.match(/^(\S+)[\t,，]\s*(.+)$/) ?? line.match(/^(\S+)\s+(.+)$/)
    if (!match) {
      invalid.push(line)
      continue
    }

    const word = match[1].trim()
    const meaning = match[2].trim()
    if (!word || !meaning) {
      invalid.push(line)
      continue
    }

    const key = word.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    words.push({ word, meaning })
  }

  return { words, invalid }
}

export function NewBookModal({ onClose, onCreate }: NewBookModalProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    if (submitting) return
    if (name.trim().length < 2) {
      setError('词本名称至少 2 个字符')
      return
    }

    const { words, invalid } = parseWordLines(text)
    if (words.length === 0) {
      setError('至少添加一个单词，格式：单词 释义')
      return
    }
    if (invalid.length > 0) {
      setError(`有 ${invalid.length} 行格式不对：${invalid[0]}`)
      return
    }

    setError('')
    setSubmitting(true)
    try {
      await onCreate({ name: name.trim(), description: description.trim(), words })
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建失败，请稍后再试')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="animate-rise max-h-[88vh] w-full max-w-md overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">新建自定义词本</h2>
            <p className="mt-0.5 text-xs text-slate-400">把想背的词放进来，同样享受间隔复习</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-600">词本名称</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              data-testid="book-name-input"
              autoFocus
              placeholder="例如：我的高频词"
              className="h-12 w-full rounded-2xl border border-slate-200 px-4 text-[15px] text-slate-800 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-600">
              描述 <span className="font-normal text-slate-400">（可选）</span>
            </span>
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="例如：阅读里反复遇到的词"
              className="h-12 w-full rounded-2xl border border-slate-200 px-4 text-[15px] text-slate-800 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-600">单词列表</span>
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              data-testid="book-words-input"
              rows={7}
              placeholder={'每行一个单词，格式：单词 释义\nabandon 放弃；抛弃\naccess 通道；访问'}
              className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 text-sm leading-relaxed text-slate-800 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            />
            <span className="mt-1.5 block text-xs text-slate-400">
              支持空格、逗号或 Tab 分隔；重复单词会自动去重。
            </span>
          </label>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-600">
              {error}
            </p>
          )}
        </div>

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 flex-1 rounded-2xl bg-slate-100 text-sm font-medium text-slate-500 transition active:scale-[0.98]"
          >
            取消
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={submitting}
            data-testid="create-book-submit"
            className="h-11 flex-1 rounded-2xl bg-brand-600 text-sm font-medium text-white shadow-lg shadow-brand-600/25 transition active:scale-[0.98] disabled:bg-slate-300 disabled:shadow-none"
          >
            {submitting ? '创建中…' : '创建'}
          </button>
        </div>
      </div>
    </div>
  )
}
