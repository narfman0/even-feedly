import { waitForEvenAppBridge, type EvenAppBridge } from '@evenrealities/even_hub_sdk'

let bridgeInstance: EvenAppBridge | null = null

export async function getBridge(): Promise<EvenAppBridge> {
  if (!bridgeInstance) {
    bridgeInstance = await waitForEvenAppBridge()
  }
  return bridgeInstance
}
