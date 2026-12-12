import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { NativeReason } from '../../../shared/sessions/native-values'
import type { NativeConnection, NativeCapabilities } from '../../../shared/sessions/native-provider'
import type { Session } from '../../../shared/session'
import { useNativeStartStore } from '../stores/native-start'
import { NO_WORKTREE } from '../sessions/worktree-choice'
import { api } from '../app/api'
import { useMessages } from './use-i18n'
import type { TemplateAgent } from '../../../shared/workflow/template-agent'
import { supportsChat } from '../sessions/native-options'

type Folder = { key: string; path: string; busy: boolean }

function supportsTemplate(data: NativeCapabilities, rule: TemplateAgent) {
  if (!supportsChat(data)) return false
  if (rule.mode !== 'configured') return true
  const selected = data.models.find((item) => item.id === rule.model)
  if (!selected) return false
  return rule.effort === null || selected.efforts.includes(rule.effort)
}

function chosenFolder(folders: Folder[], initial: string | undefined, previous: string) {
  if (previous) return folders.find((item) => item.key === previous)
  if (!initial || initial === NO_WORKTREE) return folders[0]
  return folders.find((item) => item.path === initial)
}

/** Eine Anmeldung gehört zum Dialog. Der Auftrag gehört nach dem Start dem Hauptprozess. */
export function useNativeStart(initialFolder: string | undefined, provider: string, requirement?: TemplateAgent) {
  const config = requirement?.mode === 'configured' ? requirement : undefined
  const actions = useNativeStartStore()
  const t = useMessages()
  const words = computed(() => t.value.sessionDialogs.newSession.native)
  const connection = ref<NativeConnection['state']>()
  const models = ref<string[]>([])
  const model = ref('')
  const folders = ref<Folder[]>([])
  const folder = ref('')
  const pending = ref(false)
  const accepted = ref(false)
  const locked = computed(() => pending.value || accepted.value)
  const error = ref('')
  let generation = 0
  type Opened = { folder: string; id: Session['id']; commandId?: string }
  let opened: Opened | undefined
  const reason = ref<NativeReason>()
  function explanation(reason: NativeReason | undefined) {
    const labels = words.value
    if (reason === 'missing-folder') return labels.folderUnavailable
    if (reason === 'not-entitled') return labels.noAccess
    if (reason === 'rate-limited') return labels.quota
    if (reason === 'expired') return labels.expired
    if (reason === 'revoked') return labels.revoked
    if (reason === 'unclear') return t.value.nativeChat.lost
  }
  const ownsLogin = ref(false)
  const canStart = computed(() => !pending.value && connection.value === 'ready' && !!folder.value && !!model.value)
  const status = computed(() => {
    const labels = words.value
    const detail = explanation(reason.value)
    if (detail) return detail
    switch (connection.value) {
      case 'signing-in':
        return labels.signingIn
      case 'sign-in-required':
        return labels.login
      case 'missing':
        return labels.missing
      case 'incompatible':
        return labels.incompatible
      case 'unavailable':
        return labels.unavailable
      case 'ready':
        return labels.ready
      case undefined:
        return labels.checking
    }
  })
  function chooseModel(data: NativeCapabilities) {
    if (!data.profiles.includes('read-only')) return false
    if (requirement && !supportsTemplate(data, requirement)) {
      error.value = t.value.providerSettings.incompatibleTemplate
      return false
    }
    models.value = data.models.map((item) => item.id)
    const wanted = config?.model ?? model.value
    model.value = models.value.includes(wanted) ? wanted : (models.value[0] ?? '')
    return !!model.value
  }
  function chooseFolder(items: Folder[]) {
    folders.value = items
    const selected = chosenFolder(items, initialFolder, folder.value)
    folder.value = selected?.key ?? ''
    return items.length > 0
  }
  async function loadChoices(current: number) {
    const [available, locations] = await Promise.all([api.native.capabilities(provider), api.native.folders()])
    if (current !== generation) return
    connection.value = 'unavailable'
    if ('reason' in available) {
      report(available.reason)
      return
    }
    if ('reason' in locations) {
      report(locations.reason)
      return
    }
    if (chooseModel(available.value) && chooseFolder(locations.value)) connection.value = 'ready'
  }

  async function check(method: 'connection' | 'signIn' | 'cancelSignIn' = 'connection') {
    const current = ++generation
    error.value = ''
    reason.value = undefined
    ownsLogin.value = method === 'signIn'
    connection.value = method === 'signIn' ? 'signing-in' : undefined
    try {
      const answer = await actions.connect(method, provider)
      if (current !== generation) return
      ownsLogin.value = false
      if (answer.state !== 'ready') {
        reason.value = answer.reason
        connection.value = answer.state
        return
      }
      await loadChoices(current)
    } catch {
      if (generation === current) {
        ownsLogin.value = false
        connection.value = 'unavailable'
      }
    }
  }

  function report(failure: NativeReason) {
    if (['revoked', 'expired', 'not-entitled', 'signed-out', 'wrong-account'].includes(failure)) {
      opened = undefined
      reason.value = failure
      connection.value = 'sign-in-required'
    } else if (connection.value !== 'ready' || failure === 'missing-folder') {
      reason.value = failure
      connection.value = 'unavailable'
    } else error.value = explanation(failure) ?? words.value.startFailed
  }
  async function send(item: Opened, prompt: string) {
    item.commandId ??= crypto.randomUUID()
    const result = await actions.start(item.id, item.commandId, prompt, model.value, config?.effort ?? null)
    if ('reason' in result) {
      if (result.reason !== 'unclear') delete item.commandId
      report(result.reason)
      return false
    }
    return true
  }
  async function prepare(name: string, prompt: string) {
    const key = folder.value
    if (opened?.folder !== key) {
      opened = undefined
      const reply = await actions.open(key, provider)
      if ('reason' in reply) {
        report(reply.reason)
        return undefined
      }
      opened = { folder: key, id: reply.value.snapshot.sessionId }
    }
    const sessionId = opened.id
    if (!accepted.value) {
      if (name && 'reason' in (await actions.rename(sessionId, name))) return undefined
      if (prompt && !(await send(opened, prompt))) return undefined
      accepted.value = true
    }
    const list = await api.native.overview()
    return list.sessions.find((item) => item.id === sessionId)
  }

  const startFailure = computed(() => (accepted.value ? words.value.overviewFailed : words.value.startFailed))
  async function start(name: string, prompt: string): Promise<Session | undefined> {
    if (!canStart.value) return
    pending.value = true
    error.value = ''
    try {
      const item = await prepare(name.trim(), prompt.trim())
      if (!item && !error.value && connection.value === 'ready') error.value = startFailure.value
      return item
    } catch {
      error.value = startFailure.value
      return undefined
    } finally {
      pending.value = false
    }
  }

  onMounted(() => void check())
  onBeforeUnmount(() => {
    generation++
    if (ownsLogin.value) void actions.connect('cancelSignIn', provider).catch(() => undefined)
  })
  return {
    words,
    ownsLogin,
    connection,
    models,
    model,
    folders,
    folder,
    status,
    locked,
    accepted,
    error,
    check,
    start,
    canStart
  }
}
