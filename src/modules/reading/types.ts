export type ReadingSource = 'online' | 'book'

export interface ReadingRecord {
  id: string
  date: string
  bookTitle: string
  author: string
  notes: string
  minutes: number
  source: ReadingSource
  createdAt: string
}

export interface AiProvider {
  id: string
  name: string
  baseUrl: string
  model: string
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}
