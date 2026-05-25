import type { AppState } from '../state/types'
import { AppView } from '../state/types'
import type { GlassesRenderer } from '../glasses/renderer'
import { statusBar } from './statusBar'
import { MAX_BODY_LINES } from '../glasses/containers'
import { truncateTitle } from '../utils/textFormat'

export function renderArticleList(state: AppState, renderer: GlassesRenderer): void {
  const { articles, selectedArticleIndex, categories, selectedCategoryIndex, isLoading } = state
  const catLabel = categories[selectedCategoryIndex]?.label ?? 'Feed'

  if (isLoading) {
    renderer.updateAll(`${catLabel}`, 'Loading articles…', statusBar(AppView.ARTICLE_LIST))
    return
  }

  if (state.error) {
    renderer.updateAll(`${catLabel}  •  error`, state.error, statusBar(AppView.ARTICLE_LIST))
    return
  }

  if (!articles.length) {
    renderer.updateAll(`${catLabel}`, 'All caught up!', statusBar(AppView.ARTICLE_LIST))
    return
  }

  const half = Math.floor(MAX_BODY_LINES / 2)
  const start = Math.max(0, Math.min(selectedArticleIndex - half, articles.length - MAX_BODY_LINES))
  const window = articles.slice(start, start + MAX_BODY_LINES)

  const lines = window.map((entry, i) => {
    const globalIdx = start + i
    const cursor = globalIdx === selectedArticleIndex ? '>' : ' '
    const unread = entry.unread ? '' : ' ✓'
    const title = truncateTitle(entry.title ?? '(no title)', 52)
    return `${cursor} ${title}${unread}`
  })

  const unreadCount = articles.filter(a => a.unread).length
  const header = `${catLabel}  •  ${unreadCount} unread`
  renderer.updateAll(header, lines.join('\n'), statusBar(AppView.ARTICLE_LIST))
}
