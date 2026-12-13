import { defineStore } from 'pinia'
import { api } from '../app/api'
import type { PreviewRequest } from '../../../shared/sessions/native-preview'
import type { Viewport, ViewportSize } from '../../../shared/browser'
import type { SessionId } from '../../../shared/brands'
import type { CommentRequest } from './browser-marking'

export const useNativePreview = defineStore('native-preview', () => {
  const last = new Map<SessionId, { address: string; viewport: Viewport }>()
  async function request(sessionId: SessionId, action: PreviewRequest['action']) {
    const reply = await api.native.preview({ sessionId, action })
    if ('value' in reply) return reply.value
    return undefined
  }
  async function screen(tabId: string, documentEpoch: number, size: ViewportSize): Promise<CommentRequest | undefined> {
    const area = { x: 0, y: 0, width: size.width, height: size.height }
    const capture = await api.browser.capture({ tabId, documentEpoch, rect: area })
    if ('reason' in capture) return
    return { kind: 'area', seq: 0, tabId, documentEpoch, capture, area }
  }
  return {
    request,
    screen,
    previous: (id: SessionId) => last.get(id),
    remember(id: SessionId, address: string, viewport: Viewport) {
      last.set(id, { address, viewport })
    }
  }
})
