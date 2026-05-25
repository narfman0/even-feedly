import { AppView, type AppState, type StoreAction } from './types'

const initialState: AppState = {
  view: AppView.LOADING,
  categories: [],
  selectedCategoryIndex: 0,
  articles: [],
  selectedArticleIndex: 0,
  articlePages: [],
  currentArticlePage: 0,
  isLoading: false,
  error: null,
}

function reducer(state: AppState, action: StoreAction): AppState {
  switch (action.type) {
    case 'SET_VIEW':
      return { ...state, view: action.view, error: null }
    case 'SET_CATEGORIES':
      return { ...state, categories: action.categories, selectedCategoryIndex: 0 }
    case 'SET_ARTICLES':
      return { ...state, articles: action.articles, selectedArticleIndex: 0 }
    case 'SELECT_CATEGORY':
      return { ...state, selectedCategoryIndex: action.index }
    case 'SELECT_ARTICLE':
      return { ...state, selectedArticleIndex: action.index }
    case 'SET_ARTICLE_PAGES':
      return { ...state, articlePages: action.pages, currentArticlePage: 0 }
    case 'SET_ARTICLE_PAGE':
      return { ...state, currentArticlePage: action.page }
    case 'SET_LOADING':
      return { ...state, isLoading: action.loading }
    case 'SET_ERROR':
      return { ...state, error: action.error, isLoading: false }
    case 'MARK_READ':
      return {
        ...state,
        articles: state.articles.map(a => (a.id === action.entryId ? { ...a, unread: false } : a)),
      }
    case 'MARK_SAVED':
      return state
    default:
      return state
  }
}

type Listener = () => void

class Store {
  private state: AppState = { ...initialState }
  private listeners: Listener[] = []

  getState(): AppState {
    return this.state
  }

  dispatch(action: StoreAction): void {
    this.state = reducer(this.state, action)
    this.listeners.forEach(l => l())
  }

  subscribe(listener: Listener): () => void {
    this.listeners.push(listener)
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener)
    }
  }
}

export const store = new Store()
