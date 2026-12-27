/** agenten-zugriff/75: Für die Aufnahme zählen auch in einer fremden Arbeitskopie angezeigte Dateien. */
import { expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { parse } from 'valibot'
import { mountWithApp } from '@tests/unit/mount'
import { nativeReview } from '@src/shared/sessions/native-review'
import { nativeEvent, nativeSnapshot } from '@src/shared/sessions/native-session'
import { nativeSessionId } from '@src/shared/sessions/native-values'
import { useShownFilesStore } from '@src/renderer/src/stores/shown-files'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import NativeActivity from '@src/renderer/src/components/sessions/NativeActivity.vue'
import NativeDecision from '@src/renderer/src/components/sessions/NativeDecision.vue'
import NativeReview from '@src/renderer/src/components/sessions/NativeReview.vue'
import NativeExploration from '@src/renderer/src/components/sessions/NativeExploration.vue'

const sessionId = parse(nativeSessionId, '027b2e9a-bffc-4d8c-89e2-10665685212b')
const run = { sessionId, sequence: 2, runId: 'run' }
const cwd = '/worktree'
const pending = { requestId: 'r', actionId: 'a', kind: 'file', subject: '/outside/file.txt' }

function check(root: string | undefined, ...paths: string[]) {
  useEnvironmentStore().environment = { name: 'Anderes Projekt', path: '/repo' }
  const entries = root ? [root, ...paths] : paths
  expect(useShownFilesStore().shown).toEqual({ other: true, entries, companionRoots: root ? [root] : null })
}

it('meldet den Text der geöffneten Prüfung über dessen Arbeitsordner und Dateipfad', async () => {
  const value = parse(nativeReview, {
    cwd,
    entry: 'src/app.ts',
    source: 'Inhalt',
    state: 'text',
    version: 'v',
    base: null,
    diff: null,
    patch: null,
    partial: false
  })
  const review = vi.fn().mockResolvedValue({ value })
  const { wrapper } = mountWithApp(NativeReview, { props: { sessionId, sequence: 2 }, api: { native: { review } } })
  await flushPromises()
  expect(wrapper.text()).toContain('Inhalt')
  check(cwd, '/worktree/src/app.ts')
  wrapper.unmount()
  expect(useShownFilesStore().shown.entries).toEqual([])
})

it('meldet Freigabe und Umbenennung samt Arbeitsordner, ohne den Patch zu übertragen', async () => {
  const snapshot = (subject: string) =>
    parse(nativeSnapshot, {
      ...run,
      phase: 'active',
      providerId: 'codex',
      threadId: 't',
      accountId: 'user',
      lastRun: null,
      config: { cwd, model: 'm', effort: null, profile: 'approval' },
      pending: [{ ...pending, subject }]
    })
  const { wrapper } = mountWithApp(NativeDecision, { props: { snapshot: snapshot(pending.subject) } })
  expect(wrapper.text()).toContain(pending.subject)
  check(cwd, pending.subject)
  await wrapper.setProps({ snapshot: snapshot('vor.ts → nach.ts\n+Inhalt') })
  expect(wrapper.text()).toContain('+Inhalt')
  check(cwd, '/worktree/vor.ts → nach.ts', '/worktree/vor.ts', '/worktree/nach.ts')
  await wrapper.setProps({ snapshot: snapshot('vor.ts → nach.ts') })
  check(cwd, '/worktree/vor.ts → nach.ts', '/worktree/vor.ts', '/worktree/nach.ts')
  await wrapper.setProps({ snapshot: snapshot('a.ts\n+Inhalt\nb.ts\n+Geheim') })
  check(cwd, '/worktree/a.ts')
})

function tool(fields: object) {
  return parse(nativeEvent, {
    ...run,
    kind: 'tool',
    tool: { actionId: 'a', action: 'file', status: 'completed', provenance: 'provider', ...fields }
  })
}

it('meldet auch eingeklappte Werkzeugziele außerhalb der Umgebung und den früheren Namen', async () => {
  const event = tool({ cwd, change: 'renamed', previous: 'alt', target: '/outside/neu', previewPath: 'ansicht' })
  const { wrapper } = mountWithApp(NativeActivity, { props: { event, cwd: '/repo' } })
  expect(wrapper.get('summary').text()).toContain('/outside/neu')
  check(cwd, '/outside/neu', '/worktree/alt', '/worktree/ansicht')
  await wrapper.setProps({
    event: tool({ action: 'command', target: 'privater Befehl', previewPath: 'C:/extern/file' })
  })
  check('/repo', 'C:/extern/file')
  await wrapper.setProps({ event: parse(nativeEvent, { ...run, kind: 'requested', request: pending }) })
  check('/repo', pending.subject)
})

it('reicht den Arbeitsordner auch bei gruppierter Aktivität an die Werkzeugzeile weiter', () => {
  const event = tool({ action: 'read', target: 'doc.md', previewPath: 'doc.md' })
  const items = [{ id: 'a', kind: 'event' as const, event, hadFailure: false }]
  mountWithApp(NativeExploration, { props: { items, cwd, copied: undefined } })
  check(cwd, '/worktree/doc.md')
})

it('ersetzt einen unbekannten Arbeitsordner nicht durch die Umgebung', () => {
  mountWithApp(NativeActivity, { props: { event: tool({ target: 'app.ts' }) } })
  check(undefined, 'app.ts')
})

it('lässt bei einer Codex-Freigabe im Verlauf die Aufnahme im unbeteiligten Projekt prüfbar', async () => {
  const request = { ...pending, subject: 'a.ts\n+Inhalt\nb.ts\n+Geheim' }
  const event = parse(nativeEvent, { ...run, kind: 'requested', request })
  const { wrapper } = mountWithApp(NativeActivity, { props: { event, cwd, provider: 'codex' } })
  check(cwd, '/worktree/a.ts')
  await wrapper.setProps({ provider: 'unbekannt' })
  check(undefined, cwd, '/worktree/a.ts')
  await wrapper.setProps({ provider: 'codex', cwd: undefined })
  check(undefined, 'a.ts')
})
