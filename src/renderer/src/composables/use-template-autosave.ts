/**
 * Sofort speichern im Abschnitt „Workflow › Vorlagen“ der Einstellungen (app-rahmen/90, Entscheidung 4; Critique
 * Runde 2, F2): Eine geänderte Vorlage schreibt sich nach der Frist in ihre Datei, beim Verlassen des Abschnitts
 * sofort (`useSaveSoon`). Eine eingebaute wird dabei zur eigenen Datei; vor der ersten Datei überhaupt fragt der
 * Abschnitt, ob die übrigen Vorgaben mitkommen. Wer den Abschnitt verlässt, solange die Frage offen ist, bekommt die
 * vorgeschlagene Antwort „Ja, mit anlegen“: So geht die Änderung nicht verloren, und jeder Einstieg bietet weiter an,
 * was er bisher anbot.
 *
 * Eine neue Vorlage wartet, bis ihr Namensfeld verlassen ist (`nameCommitted`): Bis dahin folgt ihre ID dem Namen.
 * Wer eine andere Vorlage wählt oder eine neue anlegt, schreibt die offene erst; nur was sich nicht schreiben lässt,
 * fragt vor dem Verwerfen. Ein Schreiben, das während eines anderen fällig wird, folgt ihm.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { SessionTemplate } from '../../../shared/workflow/templates'
import { autosaveReady, heldWord } from '../workflow/template-drafts'
import type { SeedChoice } from '../workflow/template-form'
import { useMessages } from './use-i18n'
import { useSaveSoon } from './use-save-soon'
import type { useTemplateDrafts } from './use-template-drafts'

type Drafts = ReturnType<typeof useTemplateDrafts>

export function useTemplateAutosave(drafts: Drafts) {
  const t = useMessages()
  /** Eine neue Vorlage, deren Namensfeld noch nicht verlassen ist. */
  const naming = ref(false)
  let leaving = false
  let again = false

  const ready = (): boolean =>
    autosaveReady(
      {
        dirty: drafts.dirty.value,
        problem: drafts.problem.value,
        conflict: !!drafts.conflict.value,
        asking: !!drafts.seedAsk.value,
        naming: naming.value
      },
      leaving
    )

  /** Schreibt, wenn es soll; läuft schon ein Schreiben, folgt dieses ihm. */
  async function write(): Promise<void> {
    if (drafts.busy.value) return void (again = true)
    if (ready()) await drafts.save()
    // Beim Verlassen stellte das Schreiben die Frage nach den Vorgaben: die vorgeschlagene Antwort.
    if (leaving && drafts.seedAsk.value) await drafts.save('yes')
    if (!again) return
    again = false
    await write()
  }

  // Vor `useSaveSoon`: Dessen Schreiben beim Aushängen weiß so, dass der Abschnitt verlassen wird.
  onBeforeUnmount(() => {
    leaving = true
    // Die Frage ist offen, die Frist längst vorbei: Ohne Antwort ginge die Änderung verloren.
    if (drafts.seedAsk.value) void write()
  })
  const saver = useSaveSoon(() => void write())
  watch(drafts.draft, () => drafts.dirty.value && saver.soon())

  /** Das Namensfeld einer neuen Vorlage ist verlassen: Ab jetzt steht ihre ID fest. */
  function nameCommitted(): void {
    naming.value = false
    if (drafts.dirty.value) saver.soon()
  }

  /** Die Antwort auf die Frage nach den Vorgaben; was währenddessen fällig wurde, folgt ihr. */
  async function answer(choice: SeedChoice): Promise<void> {
    saver.cancel()
    await drafts.save(choice)
    if (!again) return
    again = false
    await write()
  }

  /** Erst die offene Vorlage schreiben, dann `action`; was offen bleibt, fragt `request` vor dem Verwerfen. */
  async function afterWrite(action: () => void): Promise<void> {
    saver.cancel()
    if (ready()) await write()
    // Das Schreiben stellte die Frage nach den Vorgaben: erst sie beantworten.
    if (!drafts.seedAsk.value) action()
  }

  function choose(template: SessionTemplate): void {
    void afterWrite(() => drafts.choose(template))
  }

  function openNew(): void {
    void afterWrite(() =>
      drafts.request(() => {
        drafts.openNew()
        naming.value = true
      })
    )
  }

  const held = computed(() => heldWord(drafts.dirty.value, drafts.problem.value, t.value.settingsPage.notSaved))

  return { nameCommitted, answer, choose, openNew, held }
}
