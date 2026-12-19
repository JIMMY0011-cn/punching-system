import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  KeyRound,
  LoaderCircle,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { readJson, writeJson } from '../../../lib/storage'
import { AI_KEY_SESSION_KEY, AI_PROVIDERS, DEFAULT_AI_SETTINGS } from '../ai'
import { chatWithAi } from '../api'
import type { ChatMessage } from '../types'

interface AiChatProps {
  bookTitle: string
  author: string
}

const QUICK_PROMPTS = [
  '用三句话概括这本书',
  '帮我分析书里的主要人物',
  '给我三个值得思考的问题',
]

const inputClass =
  'mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100'

export function AiChat({ bookTitle, author }: AiChatProps) {
  const [initialSettings] = useState(() => {
    const saved = readJson<Partial<{ providerId: string; baseUrl: string; model: string }> | null>(
      'reading:ai',
      null,
    )
    const providerId =
      typeof saved?.providerId === 'string' &&
      AI_PROVIDERS.some((provider) => provider.id === saved.providerId)
        ? saved.providerId
        : DEFAULT_AI_SETTINGS.providerId
    return {
      providerId,
      baseUrl: typeof saved?.baseUrl === 'string' ? saved.baseUrl : DEFAULT_AI_SETTINGS.baseUrl,
      model: typeof saved?.model === 'string' ? saved.model : DEFAULT_AI_SETTINGS.model,
    }
  })
  const [providerId, setProviderId] = useState(initialSettings.providerId)
  const [baseUrl, setBaseUrl] = useState(initialSettings.baseUrl)
  const [model, setModel] = useState(initialSettings.model)
  const [apiKey, setApiKey] = useState(() => {
    try {
      return sessionStorage.getItem(AI_KEY_SESSION_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [showSettings, setShowSettings] = useState(() => !apiKey)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const chatListRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    writeJson('reading:ai', { providerId, baseUrl, model })
  }, [providerId, baseUrl, model])

  useEffect(() => {
    try {
      if (apiKey) sessionStorage.setItem(AI_KEY_SESSION_KEY, apiKey)
      else sessionStorage.removeItem(AI_KEY_SESSION_KEY)
    } catch {
      // 隐私模式下 sessionStorage 可能不可用
    }
  }, [apiKey])

  useEffect(() => {
    const list = chatListRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, sending])

  const handleProviderChange = (nextId: string) => {
    setProviderId(nextId)
    const provider = AI_PROVIDERS.find((item) => item.id === nextId)
    if (!provider) return
    if (provider.id === 'custom') {
      setBaseUrl('')
      setModel('')
    } else {
      setBaseUrl(provider.baseUrl)
      setModel(provider.model)
    }
  }

  const sendMessage = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || sending) return
    if (!bookTitle.trim()) {
      setError('请先在「今天在读」里填写书名')
      return
    }
    if (!baseUrl.trim()) {
      setError('请填写 AI API 地址')
      setShowSettings(true)
      return
    }
    if (!model.trim()) {
      setError('请填写模型名称')
      setShowSettings(true)
      return
    }
    if (!apiKey.trim()) {
      setError('请填写 API Key')
      setShowSettings(true)
      return
    }

    setError('')
    const userMessage: ChatMessage = { role: 'user', content: trimmed }
    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setInput('')
    setSending(true)

    try {
      const reply = await chatWithAi({
        baseUrl: baseUrl.trim(),
        apiKey: apiKey.trim(),
        model: model.trim(),
        bookTitle: bookTitle.trim(),
        author: author.trim(),
        messages: nextMessages,
      })
      setMessages([...nextMessages, { role: 'assistant', content: reply }])
    } catch (err) {
      setMessages(messages)
      setInput(trimmed)
      setError(err instanceof Error ? err.message : 'AI 请求失败，请稍后再试')
    } finally {
      setSending(false)
    }
  }

  const clearConversation = () => {
    setMessages([])
    setError('')
  }

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Sparkles className="h-4 w-4" />
          </span>
          <h2 className="text-sm font-semibold text-slate-900">AI 伴读</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowSettings((value) => !value)}
          className="flex items-center gap-1 text-xs text-brand-600"
        >
          AI 设置
          {showSettings ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-400">
        选择接口并填入你自己的密钥，就可以围绕《{bookTitle.trim() || '这本书'}》聊天。
      </p>

      {showSettings && (
        <div className="mt-4 space-y-3 rounded-2xl bg-slate-50 p-4">
          <label className="block">
            <span className="text-xs text-slate-500">AI 接口</span>
            <select
              value={providerId}
              onChange={(event) => handleProviderChange(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            >
              {AI_PROVIDERS.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs text-slate-500">API 地址</span>
            <input
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.target.value)}
              placeholder="https://api.example.com/v1"
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className="text-xs text-slate-500">模型</span>
            <input
              value={model}
              onChange={(event) => setModel(event.target.value)}
              placeholder="例如：deepseek-chat"
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className="text-xs text-slate-500">API Key</span>
            <div className="relative mt-1.5">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                autoComplete="off"
                placeholder="sk-..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-16 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              />
              {apiKey && (
                <button
                  type="button"
                  onClick={() => setApiKey('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-[11px] text-slate-400 hover:bg-slate-100"
                >
                  清除
                </button>
              )}
            </div>
          </label>

          <p className="text-[11px] leading-relaxed text-slate-400">
            支持 OpenAI 兼容的 /chat/completions 接口。密钥只保存在当前标签页会话，经本机后端转发，不写入数据库。局域网演示版没有
            HTTPS，请勿在公共网络使用。
          </p>
        </div>
      )}

      <div
        ref={chatListRef}
        className="mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1"
      >
        {messages.length === 0 && (
          <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-xs leading-relaxed text-emerald-700">
            {bookTitle.trim()
              ? `想聊聊《${bookTitle.trim()}》吗？可以让我概括内容、分析人物，或者给你出几个思考题。`
              : '先在上面填写书名，再问我关于这本书的问题。'}
          </div>
        )}
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={
              message.role === 'user'
                ? 'ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2.5 text-sm leading-relaxed text-white'
                : 'mr-auto max-w-[85%] rounded-2xl rounded-bl-md bg-slate-100 px-3.5 py-2.5 text-sm leading-relaxed text-slate-700'
            }
          >
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
        ))}
        {sending && (
          <div className="mr-auto flex max-w-[85%] items-center gap-2 rounded-2xl rounded-bl-md bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            AI 正在思考…
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => void sendMessage(prompt)}
            disabled={sending || !bookTitle.trim()}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-600">
          {error}
        </p>
      )}

      <div className="mt-3 flex items-end gap-2">
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              void sendMessage(input)
            }
          }}
          rows={2}
          maxLength={1000}
          placeholder={bookTitle.trim() ? '问问 AI 关于这本书…' : '先填写书名，再开始聊天'}
          disabled={sending}
          className="min-h-[44px] flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100 disabled:opacity-60"
        />
        <button
          type="button"
          onClick={() => void sendMessage(input)}
          disabled={sending || !input.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white transition active:scale-[0.96] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          aria-label="发送"
        >
          {sending ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </div>

      {messages.length > 0 && (
        <button
          type="button"
          onClick={clearConversation}
          className="mt-3 flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-600"
        >
          <Trash2 className="h-3.5 w-3.5" />
          清空对话
        </button>
      )}
    </section>
  )
}
