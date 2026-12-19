import type { AiProvider } from './types'

/** 默认使用公版书站点；用户可以在页面里换成自己有权访问的阅读网站 */
export const DEFAULT_READING_URL = 'https://www.gutenberg.org/'

export const AI_PROVIDERS: AiProvider[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  {
    id: 'qwen',
    name: '通义千问',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-plus',
  },
  {
    id: 'kimi',
    name: 'Kimi',
    baseUrl: 'https://api.moonshot.cn/v1',
    model: 'moonshot-v1-8k',
  },
  {
    id: 'zhipu',
    name: '智谱 GLM',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4-flash',
  },
  {
    id: 'custom',
    name: '自定义',
    baseUrl: '',
    model: '',
  },
]

export interface AiSettings {
  providerId: string
  baseUrl: string
  model: string
}

export const DEFAULT_AI_SETTINGS: AiSettings = {
  providerId: AI_PROVIDERS[0].id,
  baseUrl: AI_PROVIDERS[0].baseUrl,
  model: AI_PROVIDERS[0].model,
}

/** 只保存在浏览器 sessionStorage，不写入数据库 */
export const AI_KEY_SESSION_KEY = 'rigong:reading:aiKey'
