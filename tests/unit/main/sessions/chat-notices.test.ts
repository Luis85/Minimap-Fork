/** Was beim Laden auffiel, erreicht das Fenster seiner Umgebung mit Namen und das Handy nur als Zahl (remote-control/375). */
import { expect, it } from 'vitest'
import { chatNotices } from '@src/main/sessions/chat-notices'
import { absolutePath } from '@src/shared/brands'

const all = [
  { id: 'eins', environment: '/repo', name: 'Export', reason: 'corrupt' },
  { id: 'zwei', environment: '/anders', name: 'Geheim', reason: 'corrupt' },
  { reason: 'unsure' }
] as const
const notices = chatNotices({ notices: () => all, adopt: () => ({ value: true }) })

it('nennt je Umgebung ihre Chats und was keiner zuzuordnen ist', () => {
  expect(notices.of(absolutePath('/repo'))).toEqual([{ name: 'Export', reason: 'corrupt' }, { reason: 'unsure' }])
})

it('zählt für das Handy je Art, ohne Namen und Ordner', () => {
  expect(notices.count()).toEqual({ corrupt: 2, unsure: 1 })
  expect(chatNotices({ notices: () => [], adopt: () => ({ value: true }) }).count()).toBeUndefined()
})
