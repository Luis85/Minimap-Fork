import { defineStore } from 'pinia'
import { reactive } from 'vue'
import { api } from '../app/api'
import { useWorkContextsStore } from './work-contexts'
import { useWorkContextSessionsStore } from './work-context-sessions'
import { useNativeChatStore } from './native-chat'
import { useRightSidebarStore } from './right-sidebar'
import { canApprove, nextOptions, selectModel } from '../sessions/native-options'
import { pathPlatformFor, sameFolder } from '../../../shared/path-containment'
import type { PullRequest, PrCreate } from '../../../shared/pull-requests'
import type { SessionId } from '../../../shared/brands'
import { targets } from '../../../shared/provider-settings'

export interface PrDraft {
  prompt: string
  title: string
  description: string
  branch: string
  base: string
  tickets: string
  model?: string | undefined
  approval?: boolean | undefined
  provider: string
  busy: boolean
  error?: 'context' | 'create' | 'session' | 'checkout' | 'unknown' | 'conflict' | 'agent' | undefined
  context?: string
  created?: PullRequest
  session?: SessionId
  submitted?: boolean
}

/** Teilerfolge bleiben im Fenster am jeweiligen Entwurf. Eine unklare Sendung wird nie wiederholt. */
export const usePrDraftsStore = defineStore('pr-drafts', () => {
  const drafts = reactive(new Map<string, PrDraft>())
  const selected = reactive(new Map<string, string>())
  function get(key: string, provider = targets.claudeChat.instanceId) {
    if (!drafts.has(key))
      drafts.set(key, {
        prompt: '',
        title: '',
        description: '',
        branch: '',
        base: '',
        tickets: '',
        provider,
        busy: false
      })
    return drafts.get(key)!
  }
  async function active(id: string) {
    const context = await api.workContexts.read({ id })
    return 'value' in context && (context.value.state ?? 'active') === 'active'
  }
  async function matches(pr: PullRequest) {
    const listed = await api.pullRequests.list()
    if (!('value' in listed)) return false
    return listed.value.items.some(
      (item) =>
        item.id === pr.id &&
        item.branch === pr.branch &&
        item.worktree === pr.worktree &&
        item.contextId === pr.contextId &&
        !item.closed &&
        !item.merged
    )
  }
  async function create(draft: PrDraft, context: string | undefined, fields: Omit<PrCreate, 'contextId'>) {
    if (draft.created) return draft.created
    const id = context ?? draft.context ?? (await useWorkContextsStore().add(fields.title, [], 'feature'))?.id
    if (!id) {
      draft.error = 'context'
      return
    }
    draft.context = id
    const result = await api.pullRequests.create({ ...fields, contextId: id })
    if ('reason' in result) {
      draft.error = result.reason === 'conflict' ? 'conflict' : 'create'
      return
    }
    draft.created = result.value
    return draft.created
  }
  async function open(draft: PrDraft, path: string) {
    const folders = await api.native.folders()
    if ('reason' in folders) return
    const folder = folders.value.find((item) => sameFolder(item.path, path, pathPlatformFor(api.host.id)))
    if (!folder || (folder.busy && draft.approval)) return
    if (draft.session) return draft.session
    const reply = await api.native.open({ folder: folder.key, providerId: draft.provider })
    if ('reason' in reply) return
    draft.session = reply.value.snapshot.sessionId
    return draft.session
  }
  async function start(draft: PrDraft, contextId: string, path: string) {
    const capabilities = await api.native.capabilities(draft.provider)
    const options = 'value' in capabilities && nextOptions(capabilities.value)
    if (!options || !('value' in capabilities)) return false
    const model = capabilities.value.models.find((item) => item.id === draft.model)
    if (draft.model && !model) return false
    if (model) {
      options.model = model.id
      options.effort = selectModel(model, null).effort
    }
    if (draft.approval) {
      if (!canApprove(capabilities.value)) return false
      options.profile = 'approval'
    }
    const sessionId = await open(draft, path)
    if (!sessionId) return false
    const links = useWorkContextSessionsStore()
    if (!(await links.choose(sessionId, contextId)) || links.blocks(sessionId)) return false
    const session = (await api.native.overview()).sessions.find((item) => item.id === sessionId)
    if (!session || !sameFolder(session.cwd, path, pathPlatformFor(api.host.id))) return false
    const sidebar = useRightSidebarStore()
    await sidebar.showSession(session)
    if (sidebar.sessionId !== sessionId) return false
    draft.submitted = true
    const reply = await useNativeChatStore().start({
      sessionId,
      commandId: crypto.randomUUID(),
      prompt: draft.prompt.trim(),
      references: [],
      options
    })
    if ('reason' in reply) {
      draft.submitted = false
      return false
    }
    return true
  }
  async function submit(
    key: string,
    input: {
      pr?: PullRequest | undefined
      contextId?: string | undefined
      fields: Omit<PrCreate, 'contextId'>
      planningPath?: string | undefined
    }
  ) {
    const draft = get(key)
    if (draft.busy || draft.submitted || !draft.prompt.trim()) return
    draft.busy = true
    draft.error = undefined
    try {
      const resumed = !!draft.created
      const existingContext = input.pr?.contextId ?? input.contextId ?? draft.context
      if (existingContext && !(await active(existingContext))) {
        draft.error = 'checkout'
        return
      }
      const pr = input.planningPath ? undefined : (input.pr ?? (await create(draft, input.contextId, input.fields)))
      if (!input.planningPath && !pr) return
      const path = pr?.worktree ?? input.planningPath
      const id = pr?.contextId ?? input.contextId
      if (!id || !path || pr?.closed || pr?.merged || (pr && (input.pr || resumed) && !(await matches(pr)))) {
        draft.error = 'checkout'
        return
      }
      if (!(await start(draft, id, path))) {
        draft.error = 'session'
        return
      }
      if (pr) selected.set(id, pr.id)
      drafts.delete(key)
      return { id, pr }
    } catch {
      draft.error = draft.submitted ? 'unknown' : 'session'
      return
    } finally {
      draft.busy = false
    }
  }
  return { get, submit, selected }
})
