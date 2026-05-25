export interface FeedlyCategory {
  id: string
  label: string
}

export interface FeedlyEntry {
  id: string
  title?: string
  summary?: { content: string; direction: string }
  content?: { content: string; direction: string }
  origin?: { streamId: string; title: string }
  published: number
  unread: boolean
}

export interface FeedlyStream {
  id: string
  items: FeedlyEntry[]
  continuation?: string
}
