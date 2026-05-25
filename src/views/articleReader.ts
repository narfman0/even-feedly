import type { AppState } from '../state/types'
import { AppView } from '../state/types'
import type { GlassesRenderer } from '../glasses/renderer'
import { statusBar } from './statusBar'
import { truncateTitle } from '../utils/textFormat'

export function renderArticleReader(state: AppState, renderer: GlassesRenderer): void {
  const { articles, selectedArticleIndex, articlePages, currentArticlePage, isLoading } = state
  const entry = articles[selectedArticleIndex]

  if (isLoading || !articlePages.length) {
    renderer.updateAll('Reading…', 'Loading article…', statusBar(AppView.ARTICLE_READER))
    return
  }

  if (!entry) {
    renderer.updateAll('Even Feedly', 'Article not found.', statusBar(AppView.ARTICLE_READER))
    return
  }

  const title = truncateTitle(entry.title ?? '(no title)', 45)
  const pageLabel = `${currentArticlePage + 1}/${articlePages.length}`
  const header = `${title}  •  ${pageLabel}`
  const body = articlePages[currentArticlePage] ?? ''

  renderer.updateAll(header, body, statusBar(AppView.ARTICLE_READER))
}
