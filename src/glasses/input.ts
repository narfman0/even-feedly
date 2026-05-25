import { OsEventTypeList, type EvenAppBridge } from '@evenrealities/even_hub_sdk'

export type GlassesAction =
  | { type: 'TAP' }
  | { type: 'SWIPE_UP' }
  | { type: 'SWIPE_DOWN' }
  | { type: 'DOUBLE_TAP' }
  | { type: 'EXIT' }

export type ActionListener = (action: GlassesAction) => void

export function registerInputHandler(bridge: EvenAppBridge, listener: ActionListener): () => void {
  return bridge.onEvenHubEvent(event => {
    // Double-tap can arrive via either envelope — check first so it always exits.
    const sysType = event.sysEvent?.eventType ?? null
    const textType = event.textEvent?.eventType ?? null

    if (
      sysType === OsEventTypeList.DOUBLE_CLICK_EVENT ||
      textType === OsEventTypeList.DOUBLE_CLICK_EVENT
    ) {
      listener({ type: 'DOUBLE_TAP' })
      return
    }

    if (
      sysType === OsEventTypeList.SYSTEM_EXIT_EVENT ||
      sysType === OsEventTypeList.ABNORMAL_EXIT_EVENT
    ) {
      listener({ type: 'EXIT' })
      return
    }

    if (textType === OsEventTypeList.SCROLL_TOP_EVENT) {
      listener({ type: 'SWIPE_UP' })
      return
    }

    if (textType === OsEventTypeList.SCROLL_BOTTOM_EVENT) {
      listener({ type: 'SWIPE_DOWN' })
      return
    }

    // CLICK_EVENT is value 0 — protobuf omits zero fields on the wire, so eventType
    // arrives as undefined. Coerce undefined → 0 only when sysEvent is present.
    if (event.sysEvent) {
      const clickType = event.sysEvent.eventType ?? 0
      if (clickType === OsEventTypeList.CLICK_EVENT) {
        listener({ type: 'TAP' })
      }
    }
  })
}
