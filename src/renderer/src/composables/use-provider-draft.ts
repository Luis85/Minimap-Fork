import { computed, onMounted, ref, toRaw } from 'vue'
import type { ProviderPreferences, SavePreferences } from '../../../shared/provider-settings'
import type { SettingValues } from '../../../shared/settings'
import { disables } from '../settings/provider-disable'
import { useProviderSettingsStore } from '../stores/provider-settings'
import { useSettingsStore } from '../stores/settings'

/** Was beim Laden oder Speichern schiefging; `stale` bietet „Neu laden“ an. */
type DraftProblem = 'stale' | 'invalid' | 'failed'

/** Was der gespeicherte Stand ohne `last` und `file` ist: `expected` für die Prüfung auf Änderungen von anderswo. */
function expectedOf(value: ProviderPreferences): SavePreferences['expected'] {
  const { file: _file, last: _last, ...input } = value
  return input
}

/** Der Entwurf aus dem gespeicherten Stand; nicht gesetzte Rechte gelten als erlaubt. */
function draftOf(value: ProviderPreferences): SavePreferences {
  const expected = expectedOf(value)
  const copy = structuredClone(expected)
  if (copy.policy) {
    copy.policy.autonomous ??= true
    copy.policy.handoffs ??= true
  }
  return { ...copy, expected, confirm: false }
}

/**
 * Entwurf der Anbieter auf der Seite Einstellungen (app-rahmen/76, sofort gespeichert seit app-rahmen/86,
 * Entscheidung 4): lädt beim Einhängen `ProviderPreferences` und die Tastenkürzel. `save` schreibt, was sich seit dem
 * Laden geändert hat (`changed`); wann, entscheidet der Abschnitt (`use-provider-autosave.ts`). Schaltet der Entwurf
 * etwas ab, fragt `save` erst (`confirming`); dasselbe, wenn der Hauptprozess `confirm-disable` meldet.
 *
 * Eine Änderung während des Schreibens geht nicht verloren: `save` merkt sie sich, behält sie im Entwurf, rückt
 * `expected` auf den neu gespeicherten Stand und schreibt danach noch einmal, auch wenn der Abschnitt schon ausgehängt
 * ist. Nur ohne Änderung steht danach ein neuer Entwurf aus dem gespeicherten Stand da.
 */
export function useProviderDraft() {
  const store = useProviderSettingsStore()
  const settings = useSettingsStore()
  const draft = ref<SavePreferences>()
  const actions = ref<SettingValues['providerActions']>({})
  const problem = ref<DraftProblem>()
  const saving = ref(false)
  const confirming = ref(false)
  /** Entwurf und Kürzel ohne `expected` und `confirm`: was die Seite ändern kann. */
  const content = computed(() => {
    if (!draft.value) return ''
    const { expected: _expected, confirm: _confirm, ...fields } = draft.value
    return JSON.stringify([fields, actions.value])
  })
  /** Der Stand von `content`, der gespeichert ist. */
  const baseline = ref('')
  /** Ohne Entwurf gibt es nichts zu schreiben. */
  const changed = computed(() => !!draft.value && content.value !== baseline.value)
  /** Kam während des Schreibens ein `save`, schreibt der Entwurf danach noch einmal. */
  let again = false

  function start(value: ProviderPreferences): void {
    draft.value = draftOf(value)
    actions.value = { ...settings.values.providerActions }
    baseline.value = content.value
  }

  /** Lädt den gespeicherten Stand und legt den Entwurf neu an; auch „Neu laden“ nach `stale` und „Abbrechen“. */
  async function load(): Promise<void> {
    problem.value = undefined
    confirming.value = false
    try {
      const value = await store.load()
      if (value) start(value)
      else problem.value = 'failed'
    } catch {
      problem.value = 'failed'
    }
  }

  async function write(confirmed: boolean): Promise<void> {
    const sent = content.value
    const input = structuredClone(toRaw(draft.value!))
    const shortcuts = structuredClone(toRaw(actions.value))
    const reason = await store.save({ ...input, confirm: confirmed })
    if (reason === 'confirm-disable') {
      confirming.value = true
      return
    }
    confirming.value = false
    if (reason) {
      problem.value = reason === 'stale' ? 'stale' : reason === 'invalid-options' ? 'invalid' : 'failed'
      return
    }
    settings.set('providerActions', shortcuts)
    if (!store.current) return
    if (content.value === sent) return start(store.current)
    // Geändert während des Schreibens: Die Änderung bleibt, `expected` folgt dem neuen Stand.
    draft.value!.expected = expectedOf(store.current)
    baseline.value = sent
  }

  async function attempt(confirmed: boolean): Promise<void> {
    saving.value = true
    problem.value = undefined
    try {
      await write(confirmed)
    } catch {
      problem.value = 'failed'
    } finally {
      saving.value = false
    }
  }

  /** Ob nach dem Schreiben noch einmal geschrieben wird: nur ohne Problem und ohne offene Rückfrage. */
  function takeAgain(): boolean {
    const rerun = again && !problem.value && !confirming.value
    again = false
    return rerun
  }

  /** Schreibt den Entwurf, wenn er sich geändert hat; mit `confirmed` nach der Rückfrage. */
  async function save(confirmed = false): Promise<void> {
    if (!changed.value) return
    if (saving.value) return void (again = true)
    if (!confirmed && disables(draft.value!, store.current)) return void (confirming.value = true)
    await attempt(confirmed)
    if (takeAgain()) await save()
  }

  onMounted(load)

  return { draft, actions, problem, saving, confirming, changed, content, load, save }
}

export type ProviderDraft = ReturnType<typeof useProviderDraft>
