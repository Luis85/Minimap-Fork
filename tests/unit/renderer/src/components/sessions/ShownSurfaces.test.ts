import { expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { useShownSurfacesStore } from '@src/renderer/src/composables/use-shown-surface'
import { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import NativeDraftReferences from '@src/renderer/src/components/sessions/NativeDraftReferences.vue'
import NativeSubmitted from '@src/renderer/src/components/sessions/NativeSubmitted.vue'
import SessionTreeTip from '@src/renderer/src/components/sessions/SessionTreeTip.vue'
import TerminalLinkLayer from '@src/renderer/src/components/terminal/TerminalLinkLayer.vue'
import { mountWithApp } from '@tests/unit/mount'
import type { TreeNode } from '@src/renderer/src/sessions/session-tree'
import { sid } from '@tests/fakes/session-id'

it('meldet Namen und Miniatur eines Anhangs mit seinem tatsächlichen Pfad', async () => {
  const sessionId = sid('test')
  const { wrapper, api } = mountWithApp(NativeDraftReferences, { props: { sessionId } })
  const { surfaces } = useShownSurfacesStore()
  const draft = useNativeChatStore().draftFor(sessionId)
  expect(surfaces.size).toBe(0)
  vi.mocked(api.pathOfFile).mockReturnValue('/privat/bild.png')
  draft.attachments.push(new File(['Test'], 'bild.png', { type: 'image/png' }))
  draft.references.push({ kind: 'attachment', name: 'bild.png' })
  await nextTick()
  expect(wrapper.get('.attachment').text()).toBe('bild.png')
  expect(wrapper.find('.attachment img').exists()).toBe(true)
  expect([...surfaces.values()]).toEqual([{ paths: ['/privat/bild.png'] }])
  wrapper.unmount()
  expect(surfaces.size).toBe(0)
})

it('meldet den Namen eines gesendeten Anhangs auch ohne bekannten Dateipfad', () => {
  const { wrapper } = mountWithApp(NativeSubmitted, {
    props: { references: [{ kind: 'attachment', name: 'bild.png' }] }
  })
  const { surfaces } = useShownSurfacesStore()
  expect(wrapper.text()).toContain('bild.png')
  expect(surfaces.size).toBe(1)
  wrapper.unmount()
  expect(surfaces.size).toBe(0)
})

it('meldet den Hinweis des Sessionbaums nur bis zum Schließen', () => {
  const node: TreeNode = {
    kind: 'shell',
    key: 'sh:1',
    shell: { id: '1', title: 'Beispiel', ended: false },
    title: 'Beispiel',
    children: []
  }
  const { wrapper } = mountWithApp(SessionTreeTip, { props: { node, top: 0, left: 0 } })
  const { surfaces } = useShownSurfacesStore()
  expect(wrapper.get('[role=tooltip]').text()).toContain('Beispiel')
  expect(surfaces.size).toBe(1)
  wrapper.unmount()
  expect(surfaces.size).toBe(0)
})

it('meldet den Linkhinweis im Terminal nur solange er sichtbar ist', async () => {
  const { wrapper } = mountWithApp(TerminalLinkLayer, { props: { tip: undefined, question: undefined } })
  const { surfaces } = useShownSurfacesStore()
  expect(surfaces.size).toBe(0)
  await wrapper.setProps({ tip: { uri: 'https://example.invalid/a', x: 10, y: 15 } })
  expect(surfaces.size).toBe(1)
  await wrapper.setProps({ tip: undefined })
  expect(surfaces.size).toBe(0)
  wrapper.unmount()
})
