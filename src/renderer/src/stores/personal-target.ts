import { computed, shallowRef, watch } from 'vue'
import { defineStore } from 'pinia'
import { sameFolder, pathPlatformFor } from '../../../shared/path-containment'
import type { PersonalTarget } from '../../../shared/pull-requests'
import { api } from '../app/api'
import { usePluginStates } from '../composables/use-plugin-states'
import { m } from '../composables/use-i18n'
import { useEnvironmentStore } from './environment'
import { useCheckoutSelectionStore } from './checkout-selection'
import { useViewStore } from './view'
import { useWorkContextAssignmentsStore } from './work-context-assignments'
import { useWorkContextSessionsStore } from './work-context-sessions'
import { useWorkContextsStore } from './work-contexts'
import { usePullRequestsStore } from './pull-requests'
import { usePrDraftsStore } from './pr-drafts'
import { readableFailure } from '../errors/readable-error'
import type { StartSessionResult } from '../../../shared/session'
import { useDialogsStore } from './dialogs'
import { useNoticesStore } from './notices'

interface Destination {
  path: string
  contextId?: string | undefined
  prId?: string | undefined
}
type Choice = Destination | undefined | null

/** undefined behält den bisherigen Start (ohne Git). null blockiert ihn, insbesondere bei verlorener Kopie. */
export const usePersonalTargetStore = defineStore('personal-target', () => {
  const environment = useEnvironmentStore()
  const { running } = usePluginStates()
  const root = computed(() => environment.environment?.path)
  const enabled = computed(() => !!root.value && running.value.has('pull-requests'))
  const current = shallowRef<PersonalTarget>()
  const unavailable = shallowRef('')
  const failed = shallowRef(false)
  const platform = pathPlatformFor(api.host.id)
  watch(
    [root, enabled],
    () => {
      failed.value = false
      current.value = undefined
      unavailable.value = ''
      pending = undefined
    },
    { flush: 'sync' }
  )
  let pending: { root: string; request: Promise<Choice> } | undefined
  const isPersonal = (path: string) =>
    !!current.value?.pr.worktree && sameFolder(path, current.value.pr.worktree, platform)

  async function load(at: string): Promise<Choice> {
    try {
      const reply = await api.pullRequests.personal()
      if (root.value !== at || !enabled.value) return null
      unavailable.value = ''
      if ('reason' in reply) {
        if (reply.reason === 'unsupported') unavailable.value = at
        current.value = undefined
        failed.value = reply.reason !== 'unsupported'
        return failed.value ? null : undefined
      }
      const { pr } = reply.value
      if (!pr.worktree || !pr.contextId || pr.closed || pr.merged) {
        failed.value = true
        return null
      }
      const first = current.value?.pr.id !== pr.id
      current.value = reply.value
      failed.value = false
      if (first) {
        const contexts = useWorkContextsStore()
        if (contexts.loaded) void contexts.load().catch(() => undefined)
        void useWorkContextAssignmentsStore().load()
      }
      return { path: pr.worktree, contextId: pr.contextId, prId: pr.id }
    } catch {
      if (root.value === at) failed.value = true
      return null
    }
  }
  function refresh() {
    const at = root.value
    if (!enabled.value || !at) return Promise.resolve(undefined)
    if (pending?.root === at) return pending.request
    const request = load(at).finally(() => {
      if (pending?.request === request) pending = undefined
    })
    pending = { root: at, request }
    return request
  }

  function chosenContext() {
    const view = useViewStore().view
    if (view.kind === 'workContext') return view.id
    if (view.kind === 'pullRequests') return usePullRequestsStore().selected?.contextId ?? undefined
    return undefined
  }
  function contextPath(id: string): Destination | undefined {
    const prs = usePullRequestsStore()
    const selected =
      useViewStore().view.kind === 'pullRequests' ? prs.selected?.id : usePrDraftsStore().selected.get(id)
    const linked = prs.items.filter((p) => p.contextId === id && !p.closed && !p.merged && p.worktree)
    const pr = linked.find((p) => p.id === selected) ?? linked[0]
    if (pr?.worktree) return { path: pr.worktree, contextId: id, prId: pr.id }
    const assigned = useWorkContextAssignmentsStore()
      .of(id)
      .find((row) => row.status === 'present')
    if (assigned) return { path: assigned.path, contextId: id }
    return undefined
  }
  const preferred = computed(() => {
    if (!enabled.value) return
    const selection = useCheckoutSelectionStore()
    if (selection.preview) return selection.preview
    const id = chosenContext()
    return id ? contextPath(id)?.path : (selection.explicit ?? current.value?.pr.worktree ?? undefined)
  })

  function warning() {
    useNoticesStore().showNotice(m().workContexts.personal.title, m().workContexts.personal.unavailable)
    return null
  }
  async function checked(at: string): Promise<Choice> {
    const target = await refresh()
    if (target === null) return warning()
    if (!target) return undefined
    if (!current.value || root.value !== at || !enabled.value) return null
    const { sync, pr } = current.value
    if (sync === 'busy') return warning()
    if (sync === 'current' || sync === 'advanced') return target
    const labels = m().workContexts.personal
    const confirmed = await useDialogsStore().confirm({
      title: pr.branch ?? labels.title,
      body: labels[sync],
      action: labels.continueHere,
      preferCancel: true
    })
    return confirmed && root.value === at && current.value?.pr.id === pr.id ? target : null
  }

  /** Erst vor einer neuen Arbeit auffrischen. Eine bereits geöffnete Session bleibt an ihren Ort gebunden. */
  async function destination(path?: string, id?: string): Promise<Choice> {
    const at = root.value
    if (!at || !enabled.value) return undefined
    const selection = useCheckoutSelectionStore()
    const contextId = id ?? chosenContext()
    const explicit = path ?? (contextId ? undefined : (selection.preview ?? selection.explicit))
    if (explicit && !isPersonal(explicit)) {
      const selected = contextId ? contextPath(contextId) : undefined
      if (selected && sameFolder(selected.path, explicit, platform)) return selected
      return { path: explicit, contextId: id }
    }
    if (!explicit && contextId && contextId !== current.value?.pr.contextId) {
      const result = contextPath(contextId)
      if (result) return result
      const check = await refresh()
      if (check === undefined) return undefined
      if (check?.contextId === contextId) return checked(at)
      return warning()
    }
    const result = await checked(at)
    if (explicit && (!result || !sameFolder(result.path, explicit, platform))) return null
    return result
  }

  async function attach(session: string, target: Destination) {
    if (!target.contextId) return true
    const contexts = useWorkContextSessionsStore()
    if (!(await contexts.choose(session, target.contextId)) || contexts.blocks(session)) return false
    if (!target.prId) return true
    const prs = usePullRequestsStore()
    await prs.load()
    if (prs.problem) return false
    const pr = prs.items.find((item) => item.id === target.prId)
    if (!pr || pr.closed || pr.merged || pr.worktree !== target.path || pr.contextId !== target.contextId) return false
    return pr.sessions?.includes(session) || prs.change({ kind: 'link-session', id: pr.id, session })
  }
  function shell(start: (worktree?: { worktree: string }) => void) {
    if (!enabled.value || unavailable.value === root.value) return start()
    void destination().then((choice) => {
      if (choice === null) return
      if (!choice || choice.path === root.value) start()
      else start({ worktree: choice.path })
    })
  }
  type Input = Parameters<typeof api.newSession.start>[0]
  function terminalChoice(request: Input['request']) {
    if (!managed.value || request?.folder || request?.worktree?.kind === 'new') return undefined
    return destination(request?.worktree?.path)
  }
  async function startTerminal(input: Input, valid: () => boolean): Promise<StartSessionResult> {
    const choose = terminalChoice(input.request)
    const choice = choose ? await choose : undefined
    if (choice === null || (choose && !valid()))
      return { ok: false, failure: { kind: 'worktree-cancelled', message: m().workContexts.personal.unavailable } }
    if (choice && !input.request?.worktree && choice.path !== root.value) {
      input.request = {
        folder: '',
        name: '',
        prompt: '',
        remember: false,
        ...input.request,
        worktree: { kind: 'existing', path: choice.path }
      }
    }
    const result = await api.newSession
      .start(input)
      .catch((error: unknown) => ({ ok: false as const, failure: readableFailure(error) }))
    if (result.ok && choice?.contextId)
      void attach(result.sessionId, choice)
        .then((linked) => {
          if (!linked) warning()
        })
        .catch(warning)
    return result
  }
  const managed = computed(() => enabled.value && unavailable.value !== root.value)
  return {
    startTerminal,
    projectRoot: root,
    enabled,
    managed,
    current,
    failed,
    preferred,
    refresh,
    destination,
    attach,
    isPersonal,
    shell
  }
})
