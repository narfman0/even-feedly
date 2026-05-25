import type { FeedlyCategory, FeedlyStream } from '../feedly/types'

const STREAM_TTL_MS = 5 * 60 * 1000
const CATEGORY_TTL_MS = 30 * 60 * 1000

interface CacheEntry<T> {
  data: T
  ts: number
}

function cacheKey(id: string) {
  return `feedly_cache_${id}`
}

function write<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify({ data, ts: Date.now() }))
  } catch {
    // storage quota exceeded — silently skip caching
  }
}

function read<T>(key: string, ttl: number): T | null {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  try {
    const entry: CacheEntry<T> = JSON.parse(raw)
    if (Date.now() - entry.ts > ttl) return null
    return entry.data
  } catch {
    return null
  }
}

export function getCachedStream(categoryId: string): FeedlyStream | null {
  return read<FeedlyStream>(cacheKey(categoryId), STREAM_TTL_MS)
}

export function setCachedStream(categoryId: string, stream: FeedlyStream): void {
  write(cacheKey(categoryId), stream)
}

export function getCachedCategories(): FeedlyCategory[] | null {
  return read<FeedlyCategory[]>(cacheKey('categories'), CATEGORY_TTL_MS)
}

export function setCachedCategories(categories: FeedlyCategory[]): void {
  write(cacheKey('categories'), categories)
}

export function clearAllCache(): void {
  const keys = Object.keys(localStorage).filter(k => k.startsWith('feedly_cache_'))
  keys.forEach(k => localStorage.removeItem(k))
}
