import {
  TextContainerProperty,
  CreateStartUpPageContainer,
  type EvenAppBridge,
} from '@evenrealities/even_hub_sdk'

export const DISPLAY_W = 576
export const DISPLAY_H = 288
export const HEADER_H = 38
export const FOOTER_H = 38
export const FOOTER_Y = DISPLAY_H - FOOTER_H
export const BODY_Y = HEADER_H
export const BODY_H = DISPLAY_H - HEADER_H - FOOTER_H
export const BODY_PAD = 4
export const BODY_BORDER = 0
export const INNER_W = DISPLAY_W - 2 * (BODY_PAD + BODY_BORDER)
export const INNER_H = BODY_H - 2 * (BODY_PAD + BODY_BORDER)
export const LINE_HEIGHT = 27
export const MAX_BODY_LINES = Math.floor(INNER_H / LINE_HEIGHT)

export async function initContainers(bridge: EvenAppBridge): Promise<void> {
  const header = new TextContainerProperty({
    xPosition: 0,
    yPosition: 0,
    width: DISPLAY_W,
    height: HEADER_H,
    borderWidth: 0,
    borderColor: 5,
    paddingLength: 4,
    containerID: 1,
    containerName: 'header',
    content: 'Even Feedly',
    isEventCapture: 0,
  })

  const body = new TextContainerProperty({
    xPosition: 0,
    yPosition: BODY_Y,
    width: DISPLAY_W,
    height: BODY_H,
    borderWidth: BODY_BORDER,
    borderColor: 5,
    paddingLength: BODY_PAD,
    containerID: 2,
    containerName: 'body',
    content: 'Loading...',
    isEventCapture: 1,
  })

  const footer = new TextContainerProperty({
    xPosition: 0,
    yPosition: FOOTER_Y,
    width: DISPLAY_W,
    height: FOOTER_H,
    borderWidth: 0,
    borderColor: 5,
    paddingLength: 4,
    containerID: 3,
    containerName: 'footer',
    content: '',
    isEventCapture: 0,
  })

  const result = await bridge.createStartUpPageContainer(
    new CreateStartUpPageContainer({ containerTotalNum: 3, textObject: [header, body, footer] }),
  )
  if (result !== 0) console.error('createStartUpPageContainer failed:', result)
}
