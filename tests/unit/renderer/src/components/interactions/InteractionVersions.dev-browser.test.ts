// agent-driven-interactions/61: „Dev-Browser öffnen“ im Interaktionsrahmen; den Kopf einer Terminal-Session prüft
// tests/unit/renderer/src/components/studio/DevBrowserEntry.test.ts.
import { flushPromises } from '@vue/test-utils'
import { expect, it } from 'vitest'
import InteractionVersions from '@src/renderer/src/components/interactions/InteractionVersions.vue'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useStudioStore } from '@src/renderer/src/stores/studio'
import type { FrameItem } from '@src/shared/interactions/frame'
import { emptyStudio } from '@src/shared/studio/model'
import { session } from '@tests/unit/builders'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { sid } from '@tests/fakes/session-id'

it('im Interaktionsrahmen: eine Frage der alten ID nach /bg zeigt den Einstieg mit dem Grund der neuen Session (A15)', async () => {
  const item: FrameItem = {
    interactionId: 'i1',
    version: 1,
    sessionId: sid('s1'),
    state: 'pending',
    block: 'choice',
    question: { id: 'optionId', options: [{ id: 'pilot', label: 'Pilotteam' }] }
  }
  const { wrapper } = mountWithApp(InteractionVersions, { api: createFakeApi(), props: { item } })
  useSessionsStore().sessions = [session({ id: 's2', replaces: ['s1'], providerId: 'codex' })]
  const prototype = {
    kind: 'editable' as const,
    file: 'pr-01m9fht620fjwa6c2v.json',
    version: 'v',
    openNotes: 0,
    session: sid('s2'),
    id: 'pr-01m9fht620fjwa6c2v',
    name: 'Kunden',
    createdAt: '2026-12-12T09:00:00Z',
    source: { kind: 'file' as const, path: 'docs/a.html' }
  }
  useStudioStore().snapshot = { ...emptyStudio(), revision: 1, prototypes: [prototype] }
  await flushPromises()
  expect(wrapper.find('[data-test="dev-browser-open"]').exists()).toBe(true)
  expect(wrapper.get('[data-test="dev-browser-off"]').text()).toBe('für diesen Anbieter noch nicht')
})
