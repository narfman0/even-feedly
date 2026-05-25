import { getBridge } from './glasses/bridge'
import { initContainers, INNER_W, INNER_H } from './glasses/containers'
import { GlassesRenderer } from './glasses/renderer'
import { registerInputHandler } from './glasses/input'
import type { GlassesAction } from './glasses/input'
import { store } from './state/store'
import { AppView } from './state/types'
import type { AppState } from './state/types'
import { getCategories, getStream, markAsRead, markAsSaved } from './feedly/client'
import { hasToken } from './feedly/auth'
import { paginate } from './paginate'
import { formatArticleForGlasses } from './utils/textFormat'
import { getCachedCategories, setCachedCategories, getCachedStream, setCachedStream } from './utils/storage'
import { renderCategoryList } from './views/categoryList'
import { renderArticleList } from './views/articleList'
import { renderArticleReader } from './views/articleReader'

const bridge = await getBridge()
await initContainers(bridge)

const renderer = new GlassesRenderer(bridge)

// Render on every state change
store.subscribe(() => {
  renderCurrentView(store.getState())
})

function renderCurrentView(state: AppState): void {
  switch (state.view) {
    case AppView.LOADING:
      renderer.updateAll('Even Feedly', state.isLoading ? 'Loading…' : (state.error ?? 'Connecting…'), '')
      break
    case AppView.AUTH:
      renderer.updateAll('Even Feedly', 'Open the phone app\nto connect Feedly.', '')
      break
    case AppView.CATEGORY_LIST:
      renderCategoryList(state, renderer)
      break
    case AppView.ARTICLE_LIST:
      renderArticleList(state, renderer)
      break
    case AppView.ARTICLE_READER:
      renderArticleReader(state, renderer)
      break
  }
}

// Input routing
const unsubscribeInput = registerInputHandler(bridge, (action: GlassesAction) => {
  const state = store.getState()
  handleAction(action, state)
})

function handleAction(action: GlassesAction, state: AppState): void {
  switch (action.type) {
    case 'EXIT':
      unsubscribeInput()
      break

    case 'DOUBLE_TAP':
      if (state.view === AppView.CATEGORY_LIST) {
        bridge.shutDownPageContainer(0)
      } else if (state.view === AppView.ARTICLE_LIST) {
        store.dispatch({ type: 'SET_VIEW', view: AppView.CATEGORY_LIST })
      } else if (state.view === AppView.ARTICLE_READER) {
        store.dispatch({ type: 'SET_VIEW', view: AppView.ARTICLE_LIST })
      }
      break

    case 'SWIPE_UP':
      if (state.view === AppView.CATEGORY_LIST) {
        const prev = Math.max(0, state.selectedCategoryIndex - 1)
        store.dispatch({ type: 'SELECT_CATEGORY', index: prev })
      } else if (state.view === AppView.ARTICLE_LIST) {
        const prev = Math.max(0, state.selectedArticleIndex - 1)
        store.dispatch({ type: 'SELECT_ARTICLE', index: prev })
      } else if (state.view === AppView.ARTICLE_READER) {
        if (state.currentArticlePage > 0) {
          store.dispatch({ type: 'SET_ARTICLE_PAGE', page: state.currentArticlePage - 1 })
        } else {
          store.dispatch({ type: 'SET_VIEW', view: AppView.ARTICLE_LIST })
        }
      }
      break

    case 'SWIPE_DOWN':
      if (state.view === AppView.CATEGORY_LIST) {
        const next = Math.min(state.categories.length - 1, state.selectedCategoryIndex + 1)
        store.dispatch({ type: 'SELECT_CATEGORY', index: next })
      } else if (state.view === AppView.ARTICLE_LIST) {
        const next = Math.min(state.articles.length - 1, state.selectedArticleIndex + 1)
        store.dispatch({ type: 'SELECT_ARTICLE', index: next })
      } else if (state.view === AppView.ARTICLE_READER) {
        if (state.currentArticlePage < state.articlePages.length - 1) {
          store.dispatch({ type: 'SET_ARTICLE_PAGE', page: state.currentArticlePage + 1 })
        }
      }
      break

    case 'TAP':
      if (state.view === AppView.CATEGORY_LIST) {
        const cat = state.categories[state.selectedCategoryIndex]
        if (cat) loadArticles(cat.id)
      } else if (state.view === AppView.ARTICLE_LIST) {
        const entry = state.articles[state.selectedArticleIndex]
        if (entry) openArticle(entry.id)
      } else if (state.view === AppView.ARTICLE_READER) {
        const entry = state.articles[state.selectedArticleIndex]
        if (entry) {
          markAsSaved(entry.id).catch(err => console.error('markAsSaved failed:', err))
        }
      }
      break
  }
}

async function loadCategories(): Promise<void> {
  const cached = getCachedCategories()
  if (cached) {
    store.dispatch({ type: 'SET_CATEGORIES', categories: cached })
    store.dispatch({ type: 'SET_VIEW', view: AppView.CATEGORY_LIST })
  }

  try {
    store.dispatch({ type: 'SET_LOADING', loading: true })
    const cats = await getCategories()
    setCachedCategories(cats)
    store.dispatch({ type: 'SET_CATEGORIES', categories: cats })
    store.dispatch({ type: 'SET_VIEW', view: AppView.CATEGORY_LIST })
  } catch (e) {
    if (!cached) {
      store.dispatch({ type: 'SET_ERROR', error: 'Failed to load feeds' })
    }
  } finally {
    store.dispatch({ type: 'SET_LOADING', loading: false })
  }
}

async function loadArticles(categoryId: string): Promise<void> {
  const cached = getCachedStream(categoryId)
  if (cached) {
    store.dispatch({ type: 'SET_ARTICLES', articles: cached.items })
    store.dispatch({ type: 'SET_VIEW', view: AppView.ARTICLE_LIST })
  }

  try {
    store.dispatch({ type: 'SET_LOADING', loading: true })
    const stream = await getStream(categoryId, { unreadOnly: true })
    setCachedStream(categoryId, stream)
    store.dispatch({ type: 'SET_ARTICLES', articles: stream.items })
    if (!cached) store.dispatch({ type: 'SET_VIEW', view: AppView.ARTICLE_LIST })
  } catch (e) {
    if (!cached) {
      store.dispatch({ type: 'SET_ERROR', error: 'Failed to load articles' })
    }
  } finally {
    store.dispatch({ type: 'SET_LOADING', loading: false })
  }
}

function openArticle(entryId: string): void {
  const state = store.getState()
  const entry = state.articles.find(a => a.id === entryId)
  if (!entry) return

  const text = formatArticleForGlasses(entry)
  const pages = paginate(text, { width: INNER_W, height: INNER_H })
  store.dispatch({ type: 'SET_ARTICLE_PAGES', pages: pages.length ? pages : ['(no content)'] })
  store.dispatch({ type: 'MARK_READ', entryId })
  store.dispatch({ type: 'SET_VIEW', view: AppView.ARTICLE_READER })

  markAsRead([entryId]).catch(err => console.error('markAsRead failed:', err))
}

// Boot
if (hasToken()) {
  await loadCategories()
} else {
  store.dispatch({ type: 'SET_VIEW', view: AppView.AUTH })
}

// Companion phone UI mirror
setupCompanionUI()

function setupCompanionUI(): void {
  const app = document.querySelector<HTMLDivElement>('#app')
  if (!app) return

  app.innerHTML = `
    <main style="margin:auto;padding:24px;max-width:680px;box-sizing:border-box;font-family:system-ui,sans-serif;">
      <header style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <h1 style="font-size:18px;font-weight:600;margin:0;">Even Feedly</h1>
        <span id="viewLabel" style="font-size:12px;color:#919191;"></span>
      </header>
      <pre id="mirror" style="background:#1a1a1a;border:1px solid #333;border-radius:8px;padding:20px;font-size:14px;line-height:1.6;white-space:pre-wrap;word-break:break-word;color:#e5e5e5;margin:0;min-height:120px;"></pre>
      <div style="margin-top:16px;display:flex;gap:12px;align-items:center;">
        <button id="authBtn" style="padding:8px 16px;border-radius:6px;border:1px solid #555;background:#222;color:#e5e5e5;cursor:pointer;font-size:13px;">
          ${hasToken() ? 'Disconnect Feedly' : 'Connect Feedly'}
        </button>
        <span id="authHint" style="font-size:12px;color:#919191;">
          ${hasToken() ? 'Token stored in browser.' : 'Paste your Feedly access token in the field below.'}
        </span>
      </div>
      ${!hasToken() ? `
        <div style="margin-top:12px;display:flex;gap:8px;">
          <input id="tokenInput" type="password" placeholder="Feedly access token" style="flex:1;padding:8px 12px;border-radius:6px;border:1px solid #555;background:#222;color:#e5e5e5;font-size:13px;" />
          <button id="saveTokenBtn" style="padding:8px 16px;border-radius:6px;border:none;background:#2563eb;color:#fff;cursor:pointer;font-size:13px;">Save</button>
        </div>
      ` : ''}
      <footer style="font-size:11px;color:#555;text-align:center;margin-top:20px;">
        tap: select · swipe: scroll · double-tap: back/exit
      </footer>
    </main>
  `

  const mirror = document.getElementById('mirror')!
  const viewLabel = document.getElementById('viewLabel')!

  store.subscribe(() => {
    const state = store.getState()
    viewLabel.textContent = state.view
    if (state.view === AppView.ARTICLE_READER && state.articlePages.length) {
      mirror.textContent = state.articlePages[state.currentArticlePage] ?? ''
    } else if (state.view === AppView.CATEGORY_LIST) {
      mirror.textContent = state.categories
        .map((c, i) => `${i === state.selectedCategoryIndex ? '>' : ' '} ${c.label}`)
        .join('\n')
    } else if (state.view === AppView.ARTICLE_LIST) {
      mirror.textContent = state.articles
        .map((a, i) => `${i === state.selectedArticleIndex ? '>' : ' '} ${a.title ?? '(no title)'}`)
        .join('\n')
    } else {
      mirror.textContent = state.error ?? (state.isLoading ? 'Loading…' : state.view)
    }
  })

  document.getElementById('authBtn')?.addEventListener('click', async () => {
    if (hasToken()) {
      const { clearTokens } = await import('./feedly/auth')
      clearTokens()
      window.location.reload()
    }
  })

  document.getElementById('saveTokenBtn')?.addEventListener('click', async () => {
    const input = document.getElementById('tokenInput') as HTMLInputElement
    const token = input?.value.trim()
    if (!token) return
    const { saveManualToken } = await import('./feedly/auth')
    saveManualToken(token)
    window.location.reload()
  })
}
