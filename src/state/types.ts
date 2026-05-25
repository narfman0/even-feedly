import type { FeedlyCategory, FeedlyEntry } from '../feedly/types'

export enum AppView {
  LOADING = 'LOADING',
  AUTH = 'AUTH',
  CATEGORY_LIST = 'CATEGORY_LIST',
  ARTICLE_LIST = 'ARTICLE_LIST',
  ARTICLE_READER = 'ARTICLE_READER',
}

export interface AppState {
  view: AppView
  categories: FeedlyCategory[]
  selectedCategoryIndex: number
  articles: FeedlyEntry[]
  selectedArticleIndex: number
  articlePages: string[]
  currentArticlePage: number
  isLoading: boolean
  error: string | null
}

export type StoreAction =
  | { type: 'SET_VIEW'; view: AppView }
  | { type: 'SET_CATEGORIES'; categories: FeedlyCategory[] }
  | { type: 'SET_ARTICLES'; articles: FeedlyEntry[] }
  | { type: 'SELECT_CATEGORY'; index: number }
  | { type: 'SELECT_ARTICLE'; index: number }
  | { type: 'SET_ARTICLE_PAGES'; pages: string[] }
  | { type: 'SET_ARTICLE_PAGE'; page: number }
  | { type: 'SET_LOADING'; loading: boolean }
  | { type: 'SET_ERROR'; error: string | null }
  | { type: 'MARK_READ'; entryId: string }
  | { type: 'MARK_SAVED'; entryId: string }
