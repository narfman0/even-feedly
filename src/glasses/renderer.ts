import { TextContainerUpgrade, type EvenAppBridge } from '@evenrealities/even_hub_sdk'

export class GlassesRenderer {
  private bridge: EvenAppBridge
  private queue: Promise<void> = Promise.resolve()

  constructor(bridge: EvenAppBridge) {
    this.bridge = bridge
  }

  private enqueue(fn: () => Promise<void>): void {
    this.queue = this.queue.then(fn).catch(err => console.error('render error:', err))
  }

  updateAll(header: string, body: string, footer: string): void {
    this.enqueue(async () => {
      await this.bridge.textContainerUpgrade(
        new TextContainerUpgrade({ containerID: 1, containerName: 'header', content: header }),
      )
      await this.bridge.textContainerUpgrade(
        new TextContainerUpgrade({ containerID: 2, containerName: 'body', content: body }),
      )
      await this.bridge.textContainerUpgrade(
        new TextContainerUpgrade({ containerID: 3, containerName: 'footer', content: footer }),
      )
    })
  }

  updateBody(body: string): void {
    this.enqueue(async () => {
      await this.bridge.textContainerUpgrade(
        new TextContainerUpgrade({ containerID: 2, containerName: 'body', content: body }),
      )
    })
  }
}
