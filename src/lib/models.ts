/**
 * The models an admin can make available, by region. Names, providers and model
 * ids: the live Models screen. Which region each belongs to, and what starts on: sample.
 */
export type RegionId = 'eu' | 'usa' | 'china'

export type Model = { id: string; name: string; provider: string; modelId: string; region: RegionId; chat: boolean; tag?: string; active: boolean }

export const REGIONS: { id: RegionId; name: string }[] = [
  { id: 'eu', name: 'EU models' },
  { id: 'usa', name: 'USA models' },
  { id: 'china', name: 'Chinese models' },
]

export const initialRegionsOn: Record<RegionId, boolean> = { eu: true, usa: true, china: false }

const chat = (id: string, name: string, provider: string, modelId: string, region: RegionId, active = true, tag?: string): Model => ({ id, name, provider, modelId, region, chat: true, tag, active })
const tool = (id: string, name: string, modelId: string, tag: string): Model => ({ id, name, provider: 'Azure', modelId, region: 'usa', chat: false, tag, active: true })

export const initialModels: Model[] = [
  chat('opus', 'Claude Opus 5', 'Anthropic (Bedrock)', 'eu.anthropic.claude-opus-5', 'eu'),
  chat('sonnet', 'Claude Sonnet 5', 'Anthropic (Bedrock)', 'eu.anthropic.claude-sonnet-5', 'eu'),
  chat('luna', 'GPT-6 Luna', 'Azure', 'gpt-6-luna', 'usa', true, 'studio'),
  chat('terra', 'GPT-5.6 Terra', 'Azure', 'gpt-5.6-terra', 'usa', false),
  tool('embed-large', 'Text Embedding 3 Large', 'text-embedding-3-large', 'embedding'),
  tool('embed-ada', 'Text Embedding ADA 002', 'text-embedding-ada-002', 'embedding'),
  tool('embed-small', 'Text Embedding 3 Small', 'text-embedding-3-small', 'embedding'),
  tool('image', 'gpt-image-1.5', 'gpt-image-1.5', 'image'),
  chat('qwen', 'Qwen 3.8 Flash Next', 'TensorX', 'qwen/qwen3.8-flash-next', 'china'),
  chat('deepseek-41', 'DeepSeek V4.1 Flash', 'TensorX', 'deepseek/deepseek-v4.1-flash-1017', 'china', true, 'studio'),
  chat('deepseek-4', 'DeepSeek V4 Flash', 'TensorX', 'deepseek/deepseek-v4-flash-0731', 'china'),
]
