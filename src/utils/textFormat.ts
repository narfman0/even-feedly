import type { FeedlyEntry } from '../feedly/types'

export function stripHtml(html: string): string {
  const el = document.createElement('div')
  el.innerHTML = html
  return el.textContent ?? ''
}

export function normalizeWhitespace(text: string): string {
  return text.replace(/[\r\n\t]+/g, ' ').replace(/  +/g, ' ').trim()
}

export function truncateTitle(title: string, maxChars = 55): string {
  return title.length > maxChars ? title.slice(0, maxChars - 1) + '…' : title
}

export function formatArticleForGlasses(entry: FeedlyEntry): string {
  const raw = entry.content?.content ?? entry.summary?.content ?? entry.title ?? ''
  return normalizeWhitespace(stripHtml(raw))
}
