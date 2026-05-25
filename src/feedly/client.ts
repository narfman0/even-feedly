import { getAccessToken, refreshAccessToken } from './auth'
import type { FeedlyCategory, FeedlyEntry, FeedlyStream } from './types'

const BASE_URL = 'https://cloud.feedly.com'

async function apiFetch(path: string, opts: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken()
  if (!token) throw new Error('No access token')

  const res = await fetch(`${BASE_URL}${path}`, {
    ...opts,
    headers: {
      Authorization: `OAuth ${token}`,
      'Content-Type': 'application/json',
      ...(opts.headers ?? {}),
    },
  })

  if (res.status === 401) {
    await refreshAccessToken()
    const retryToken = await getAccessToken()
    return fetch(`${BASE_URL}${path}`, {
      ...opts,
      headers: {
        Authorization: `OAuth ${retryToken}`,
        'Content-Type': 'application/json',
        ...(opts.headers ?? {}),
      },
    })
  }

  return res
}

export async function getCategories(): Promise<FeedlyCategory[]> {
  const res = await apiFetch('/v3/categories')
  if (!res.ok) throw new Error(`getCategories failed: ${res.status}`)
  return res.json()
}

export async function getStream(
  streamId: string,
  opts: { count?: number; continuation?: string; unreadOnly?: boolean } = {},
): Promise<FeedlyStream> {
  const params = new URLSearchParams({
    streamId,
    count: String(opts.count ?? 20),
    ranked: 'newest',
  })
  if (opts.unreadOnly) params.set('unreadOnly', 'true')
  if (opts.continuation) params.set('continuation', opts.continuation)

  const res = await apiFetch(`/v3/streams/contents?${params}`)
  if (!res.ok) throw new Error(`getStream failed: ${res.status}`)
  return res.json()
}

export async function markAsRead(entryIds: string[]): Promise<void> {
  const res = await apiFetch('/v3/markers', {
    method: 'POST',
    body: JSON.stringify({ action: 'markAsRead', type: 'entries', entryIds }),
  })
  if (!res.ok) throw new Error(`markAsRead failed: ${res.status}`)
}

export async function markAsSaved(entryId: string): Promise<void> {
  const res = await apiFetch('/v3/markers', {
    method: 'POST',
    body: JSON.stringify({ action: 'markAsSaved', type: 'entries', entryIds: [entryId] }),
  })
  if (!res.ok) throw new Error(`markAsSaved failed: ${res.status}`)
}

export type { FeedlyCategory, FeedlyEntry, FeedlyStream }
