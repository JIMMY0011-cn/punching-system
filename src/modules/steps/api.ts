import { request } from '../../lib/api'
import type { StepsRecord } from './types'

export async function getStepsRecords(): Promise<StepsRecord[]> {
  const data = await request<{ records: StepsRecord[] }>('/steps/records')
  return data.records
}

/** 每次提交都留一条记录，供后续「打卡记录」页使用 */
export async function addStepsRecord(
  input: Omit<StepsRecord, 'id' | 'createdAt'>,
): Promise<StepsRecord> {
  const data = await request<{ record: StepsRecord }>('/steps/records', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return data.record
}
