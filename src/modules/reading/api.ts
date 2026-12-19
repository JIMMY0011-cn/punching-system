import { request } from '../../lib/api'
import type { User } from '../../lib/types'
import type { ChatMessage, ReadingRecord, ReadingSource } from './types'

export async function getReadingRecords(): Promise<ReadingRecord[]> {
  const data = await request<{ records: ReadingRecord[] }>('/reading/records')
  return data.records
}

export interface ReadingCheckinInput {
  bookTitle?: string
  author?: string
  notes?: string
  minutes: number
  source: ReadingSource
}

export interface ReadingCheckinResult {
  record: ReadingRecord
  user: User
}

export async function checkinReading(input: ReadingCheckinInput): Promise<ReadingCheckinResult> {
  return request<ReadingCheckinResult>('/reading/checkin', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export interface AiChatInput {
  baseUrl: string
  apiKey: string
  model: string
  bookTitle: string
  author: string
  messages: ChatMessage[]
}

export async function chatWithAi(input: AiChatInput): Promise<string> {
  const data = await request<{ reply: string }>('/reading/ai/chat', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return data.reply
}
