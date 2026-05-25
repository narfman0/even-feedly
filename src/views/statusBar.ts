import { AppView } from '../state/types'

export function statusBar(view: AppView): string {
  switch (view) {
    case AppView.CATEGORY_LIST:
      return 'tap: open  •  swipe: scroll  •  2×: exit'
    case AppView.ARTICLE_LIST:
      return 'tap: read  •  swipe: scroll  •  2×: back'
    case AppView.ARTICLE_READER:
      return 'swipe: page  •  tap: save  •  2×: back'
    default:
      return ''
  }
}
