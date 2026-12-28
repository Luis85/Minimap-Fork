/** Dialog und Antworten des Hauptprozesses für die Übergabe an einen neuen Chat (122). */
import { expect, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { session } from '@tests/unit/builders'
import type { SessionId } from '@src/shared/brands'
import NativeContinuation from '@src/renderer/src/components/sessions/NativeContinuation.vue'
import { useNativeContinuationStore } from '@src/renderer/src/stores/native-continuation'
import { useRightSidebarStore } from '@src/renderer/src/stores/right-sidebar'
import { useWorkContextDeletionStore } from '@src/renderer/src/stores/work-context-deletion'
import { useFakeApi } from '../../../api-module'
import { contract } from '@src/shared/contract'
import { conversation } from '@src/shared/contract/native'
import type { Continuation } from '@src/shared/work-contexts/continuations'
import type { DerivationSource } from '@src/shared/work-contexts/derivations'
import type { SessionLink } from '@src/shared/work-contexts/session-links'
import { deferred } from '@tests/support/deferred'
import { parse } from 'valibot'
import { createFakeApi, type FakeApi } from '../../../fake-api'

function sessionTargets(api: FakeApi, opened: string, basis: DerivationSource) {
  const other = crypto.randomUUID()
  const first = {
    id: basis.contextId,
    title: 'Ausgang',
    projectId: crypto.randomUUID(),
    revision: 2,
    created: 1,
    updated: 1
  }
  api.answer(contract.workContexts.list, () => ({ value: [first, { ...first, id: other, title: 'Neues Ziel' }] }))
  api.answer(contract.workContextContinuations.material, ({ id }) => ({
    value: {
      title: id === other ? 'Neues Ziel' : first.title,
      text: 'Grundtext',
      revision: 2,
      basis: { ...basis, contextId: id }
    }
  }))
  let links: SessionLink[] = []
  function setTarget(id?: string) {
    const target = { session: opened, instance: 'codex', account: 'one', origin: true, created: 1, updated: 1 }
    links = id ? [{ ...target, contextId: id, role: 'target' }] : []
  }
  api.answer(contract.workContexts.sessions, () => ({ value: { links, uses: [] } }))
  api.answer(contract.workContexts.attachSession, ({ contextId }) => {
    setTarget(contextId)
    return { value: true }
  })
  return { setTarget, other }
}

/** Ein weiterer Öffnungsversuch würde einen anderen Chat anlegen. */
export function answerSecondChat(api: FakeApi) {
  const sessionId = crypto.randomUUID()
  api.answer(contract.native.open, () => ({
    value: parse(conversation, {
      snapshot: {
        phase: 'free',
        sessionId,
        providerId: 'codex',
        accountId: 'one',
        threadId: sessionId,
        sequence: 0,
        lastRun: null
      },
      history: []
    })
  }))
}

/** Jede ausstehende Liste bleibt einzeln auflösbar und läuft durch den Vertrag. */
export function delayedContinuations(api: FakeApi) {
  const result = deferred<{ value: Continuation[] }>()
  api.answer(contract.workContextContinuations.list, () => result.promise)
  return result
}

export const opened = '0b2bcfa8-161a-4896-ae95-df56a14b722f' as SessionId
export const source = '0b2bcfa8-161a-4896-ae95-df56a14b7200'
export const contextId = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const derivationId = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f12'
export const chat = session({ id: opened, kind: 'native', providerId: 'codex', status: 'free', cwd: '/umgebung' })
export const basis = { contextId, revision: 2, sections: ['goal'], digest: '0123456789abcdef' }
export const bound: Continuation = {
  session: opened,
  source,
  contextId,
  derivationId,
  digest: '0123456789abcdef',
  text: 'Weiter',
  created: 1
}

export function prepared() {
  const shown = vi.spyOn(useRightSidebarStore(), 'showSession').mockResolvedValue()
  return { store: useNativeContinuationStore(), shown }
}
export const request = {
  source,
  instance: 'codex',
  cwd: '/umgebung',
  text: 'Weiter',
  context: { id: contextId, basis }
}

/** Baut die Übergabe mit echtem Fensterzustand und beantwortet die Anfragen am Vertrag. */
export function continuationFixture() {
  const api = useFakeApi(createFakeApi({ host: { id: 'linux' } }))
  setActivePinia(createPinia())
  const saved: { list: Continuation[] } = { list: [] }
  api.answer(contract.native.folders, () => ({ value: [{ key: 'f1', path: '/umgebung', busy: false }] }))
  api.answer(contract.native.open, () => ({
    value: parse(conversation, {
      snapshot: {
        phase: 'free',
        sessionId: opened,
        providerId: 'codex',
        accountId: 'one',
        threadId: opened,
        sequence: 0,
        lastRun: null
      },
      history: []
    })
  }))
  api.answer(contract.native.overview, () => ({ revision: 1, sessions: [chat] }))
  const { other, setTarget } = sessionTargets(api, opened, basis)
  api.answer(contract.workContextContinuations.list, () => ({ value: saved.list }))
  api.answer(contract.workContextContinuations.bind, () => {
    saved.list = [bound]
    return { value: true }
  })

  async function dialog() {
    const { wrapper } = mountWithApp(NativeContinuation, {
      api,
      attach: true,
      props: { source, providerId: 'codex', cwd: request.cwd }
    })
    const { store, shown } = prepared()
    useWorkContextDeletionStore().follow()
    await flushPromises()
    async function choose(id: string) {
      await wrapper.get('select.work-context').setValue(id)
      await flushPromises()
    }
    await choose(contextId)
    const text = 'Nur meine Anmerkungen'
    await wrapper.get('textarea').setValue(text)
    async function submit() {
      await wrapper.get('button.open').trigger('click')
      await flushPromises()
    }
    function expectRetained() {
      expect(shown).not.toHaveBeenCalled()
      expect(wrapper.emitted('close')).toBeUndefined()
      expect(wrapper.get('textarea').element.value).toBe(text)
    }
    return { wrapper, store, shown, text, choose, submit, expectRetained, setTarget }
  }

  /** Die Bindung ist schon geschrieben, während ihre Antwort oder die Übersicht noch unterwegs ist. */
  async function submittedDialog(wait: 'Bindung' | 'Übersicht') {
    const answer = deferred<void>()
    api.answer(contract.workContextContinuations.bind, async ({ id, text }) => {
      saved.list = [{ ...bound, contextId: id, text }]
      if (wait === 'Bindung') await answer.promise
      return { value: true } as const
    })
    api.answer(contract.native.overview, async () => {
      if (wait === 'Übersicht') await answer.promise
      return { revision: 1, sessions: [chat] }
    })
    const mounted = await dialog()
    await mounted.submit()
    expect(saved.list[0]?.text).toBe(mounted.text)
    async function removeAndRelease(deleted: string) {
      saved.list = saved.list.filter((item) => item.contextId !== deleted)
      if (deleted === contextId) setTarget()
      api.emit('workContextDeletion.deleted', { id: deleted, at: 1 })
      answer.resolve()
      await flushPromises()
    }
    return { ...mounted, other, removeAndRelease, release: answer.resolve }
  }

  return { api, saved, dialog, submittedDialog }
}

/** Hält eine Materialantwort über das Bestätigen oder Abbrechen der Löschfrage hinweg zurück. */
export function pendingLocalDeletion(api: FakeApi, removed: boolean) {
  const scope = {
    revision: 2,
    revisions: 2,
    milestones: 0,
    suggestions: 0,
    conflicts: 0,
    drafts: 0,
    links: 0,
    grants: 0,
    sessions: 1,
    derivations: 1,
    dependents: 0
  }
  api.answer(contract.workContextDeletion.scope, () => ({ value: scope }))
  api.answer(contract.workContextDeletion.remove, () => (removed ? { value: true } : { reason: 'stale' }))
  const material = { title: 'Ausgang', text: 'Grundtext', revision: 2, basis }
  const old = deferred<{ value: typeof material }>()
  api.answer(contract.workContextContinuations.material, () => old.promise)
  return { material, old }
}
