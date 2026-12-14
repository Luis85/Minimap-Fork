import { computed, ref, onMounted, watch, type Ref } from 'vue'
import { efforts, models, type ClaudeDefaults, type FolderList } from '../../../shared/new-session'
import type { ProviderOffer } from '../../../shared/sessions/provider-offer'
import { targets, sameTarget } from '../../../shared/provider-settings'
import { api } from '../app/api'
import { useMessages } from './use-i18n'
import { differsFromStandard, newSessionOptions } from '../sessions/new-session-options'
import { optionSummary as summarize, type NewSessionInput } from '../sessions/new-session-form'
import { readableError, type ReadableError } from '../errors/readable-error'
import { reportError } from '../errors/report-error'
import { useEnvironmentStore } from '../stores/environment'
import { useNewSessionStore } from '../stores/new-session'
import type { DialogPreset } from '../sessions/dialog-preset'

export function useTerminalDraft(
  input: NewSessionInput,
  preset: DialogPreset | undefined,
  offer: Ref<ProviderOffer | undefined>,
  direct: Ref<boolean>
) {
  const t = useMessages()
  const environmentName = ref('')
  const folders = ref<FolderList>()
  const defaults = ref<ClaudeDefaults>({})
  /** Erst mit den gemerkten Werten darf der Dialog starten. */
  const ready = ref(false)
  const failure = ref<ReadableError>()
  const environments = useEnvironmentStore()
  /**
   * Mit Ticket-Vorgabe zählen Ticket und Auftrag: Modell, Aufwand und Rechte
   * stehen eingeklappt in einer Zeile, die sich aufklappen lässt (workflow-board/38).
   * Mit einem Prompt aus einer Vorlage ohne Ticket bleiben sie offen.
   */
  const optionsOpen = ref(!preset?.ticket || !!preset.agent)

  /** Werte für `claude`, in jeder Sprache gleich; nur die Beschriftung folgt ihr. */
  const options = computed(() => {
    const all = newSessionOptions(t.value, defaults.value)
    if (!offer.value || !('value' in offer.value) || direct.value) return all
    const models = offer.value.value.options.models
    const model = models.find((item) => item.id === input.model)
    return {
      ...all,
      models: all.models.filter((item) => !item.value || models.some((offered) => offered.id === item.value)),
      efforts: all.efforts.filter((item) => !item.value || !model || model.efforts.includes(item.value))
    }
  })

  // Die Einstellungen eines Projekts hängen am Startordner, der Effort auch am
  // Model. Erst wenn die gemerkte Wahl da ist, steht beides fest.
  watch([ready, () => input.folder, () => input.model], async ([isReady, folder, model], _previous, onCleanup) => {
    if (!isReady) return
    let outdated = false
    onCleanup(() => (outdated = true))
    defaults.value = {}
    const found = await api.newSession.claudeDefaults({ folder, model: model || undefined }).catch((error: unknown) => {
      reportError('Claude-Einstellungen lesen', error)
      return {}
    })
    if (!outdated) defaults.value = found
  })

  async function load(): Promise<void> {
    const [form, environment] = await Promise.all([api.newSession.form(), environments.load()])
    environmentName.value = environment?.name ?? ''
    input.folder = form.choices.folder
    input.model = models.find((model) => model === form.choices.model) ?? ''
    input.effort = form.choices.effort ?? ''
    input.permissionMode = form.choices.permissionMode ?? ''
    if (preset?.agent) {
      input.permissionMode = 'manual'
      const config = preset.agent
      if (config.mode === 'configured' && sameTarget(config.target, targets.background)) {
        input.model = models.find((model) => model === config.model) ?? ''
        input.effort = efforts.find((effort) => effort === config.effort) ?? ''
      }
    }
    ready.value = true
  }

  onMounted(() => {
    load().catch((error: unknown) => (failure.value = readableError(error)))
    api.newSession
      .folders()
      .then((list) => (folders.value = list))
      .catch((error: unknown) => (failure.value = readableError(error)))
  })

  /** Die eingeklappte Zeile: je Einstellung Name und Wahl, „Modell Standard“. */
  const optionSummary = computed(() => summarize(options.value, input, t.value.sessionDialogs.newSession.standardShort))
  /** Die gewählte Berechtigung mit ihrer Erklärung für die Zeile unter der Auswahl. */
  const pickedMode = computed(() =>
    options.value.permissionModes.find((option) => option.value === input.permissionMode)
  )
  /** „Alles erlauben“ bleibt auch eingeklappt rot sichtbar. */
  /** Starten erst, wenn die Vorgaben gelesen sind und Claude Code bereitsteht. */
  const invalidChoice = computed(
    () =>
      !options.value.models.some((item) => item.value === input.model) ||
      !options.value.efforts.some((item) => item.value === input.effort)
  )
  const bypass = computed(() => input.permissionMode === 'bypassPermissions')

  /** Weicht die Wahl im Dialog vom Standard ab, lässt sie sich zurücksetzen (U10). */
  const changed = computed(() =>
    differsFromStandard({
      folder: input.folder,
      model: input.model || undefined,
      effort: input.effort || undefined,
      permissionMode: input.permissionMode || undefined
    })
  )

  /** Zurück auf „Standard“, auch für den Schnellstart: Die gemerkte Wahl ist vergessen. */
  async function reset(): Promise<void> {
    input.folder = ''
    input.model = ''
    input.effort = ''
    input.permissionMode = ''
    await useNewSessionStore()
      .resetChoices()
      .catch((error: unknown) => (failure.value = readableError(error)))
  }

  return {
    options,
    folders,
    environmentName,
    ready,
    failure,
    optionSummary,
    pickedMode,
    invalidChoice,
    bypass,
    changed,
    reset,
    optionsOpen
  }
}
