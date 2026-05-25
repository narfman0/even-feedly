import type { AppState } from '../state/types'
import { AppView } from '../state/types'
import type { GlassesRenderer } from '../glasses/renderer'
import { statusBar } from './statusBar'
import { MAX_BODY_LINES } from '../glasses/containers'

export function renderCategoryList(state: AppState, renderer: GlassesRenderer): void {
  const { categories, selectedCategoryIndex, isLoading } = state

  if (isLoading) {
    renderer.updateAll('FEEDLY', 'Loading feeds…', statusBar(AppView.CATEGORY_LIST))
    return
  }

  if (state.error) {
    renderer.updateAll('FEEDLY  •  error', state.error, statusBar(AppView.CATEGORY_LIST))
    return
  }

  if (!categories.length) {
    renderer.updateAll('FEEDLY', 'No feeds found.', statusBar(AppView.CATEGORY_LIST))
    return
  }

  // Virtual scroll window around the cursor
  const half = Math.floor(MAX_BODY_LINES / 2)
  const start = Math.max(0, Math.min(selectedCategoryIndex - half, categories.length - MAX_BODY_LINES))
  const window = categories.slice(start, start + MAX_BODY_LINES)

  const lines = window.map((cat, i) => {
    const globalIdx = start + i
    const cursor = globalIdx === selectedCategoryIndex ? '>' : ' '
    const label = cat.label.length > 50 ? cat.label.slice(0, 49) + '…' : cat.label
    return `${cursor} ${label}`
  })

  const header = `FEEDLY  •  ${categories.length} feeds`
  renderer.updateAll(header, lines.join('\n'), statusBar(AppView.CATEGORY_LIST))
}
