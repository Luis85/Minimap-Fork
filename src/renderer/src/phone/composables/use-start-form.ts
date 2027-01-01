/**
 * Was jedes Eingabefeld für eine neue Session braucht: Projekt, Angebot des Rechners, die Auswahl daraus und ob sich
 * absenden lässt. Wohin die Session gehört, weiß die Ansicht (`NewSession.vue`, `SessionStart.vue`).
 */
import { computed, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import { choicePlace, forgetChoices, ideaPlace } from '../start/choice-place'
import { draftingWith, startingWith, type StartChoice } from '../start/start-choice'
import { useConnection } from './use-connection'
import { useOffer } from './use-offer'
import { usePhone } from './use-phone'
import { useStartChoice } from './use-start-choice'
import { useStartImages } from './use-start-images'

interface Form {
  /** Nur dieses Projekt; ohne wählt der Nutzer, anfangs steht `named` da. */
  fixed?: string | undefined
  named?: string | undefined
  /** Die Session, die der neue Chat fortsetzt. */
  source?: RemoteRow | undefined
  /** Er beginnt als Idee, wo eine entstehen kann. */
  idea?: boolean | undefined
  starting: () => boolean
  prompt: Readonly<Ref<string>>
  /** Zu welchem Formular die angehängten Bilder gehören (`use-new-session.ts`). */
  form: string
}

export function useStartForm({ fixed, named, source, idea, starting, prompt, form }: Form) {
  const { online } = useConnection()
  const { choices: kept } = usePhone().starts
  // Eine Wahl gehört zu ihrem Text: Ein leeres Formular beginnt mit den Vorgaben.
  if (!prompt.value.trim()) forgetChoices(kept, form)
  /** Das in „Neue Idee“ gewählte Projekt. */
  const wanted = computed(() => (idea ? kept.get(ideaPlace(named))?.project : undefined))
  const before = wanted.value
  const { allowed, projects, project, closed, unchosen, offer, failed, hint, load, ...at } = useOffer({
    ...{ fixed, named, before }
  })
  /** Das früher gewählte Projekt ist zu, und ein anderes steht da. */
  const moved = computed(
    () => wanted.value !== undefined && !!project.value && !!projects.value && project.value !== wanted.value
  )
  // Bis der Nutzer zustimmt, gilt die Wahl aus dem geschlossenen: So bleibt eine engere Berechtigung eng. „Alles erlauben“ kommt nie mit.
  const place = computed(() => {
    const [here, there] = [project.value, wanted.value ?? ''].map((id) => choicePlace(form, id, !!idea)) as [
      string,
      string
    ]
    return moved.value && kept.get(there)?.profile !== 'allow-all' ? there : here
  })
  const begin: Partial<StartChoice> = idea ? { folder: 'idea' } : startingWith(source)
  const {
    choice,
    differs,
    lapsed: unavailable,
    pick: take,
    accept: agree
  } = useStartChoice(offer, { ...{ at: place, begin }, exact: !!source, settled: !!fixed && !source })
  const lapsed = computed(() => ({
    parts: unavailable.value,
    project: moved.value ? nameOf(project.value) : undefined
  }))
  const isOpen = computed(() => !!unavailable.value.length || moved.value)
  function choose(id: string): void {
    kept.set(ideaPlace(named), { project: id })
    at.choose(id)
  }
  function accept(): void {
    if (moved.value) {
      kept.set(choicePlace(form, project.value, !!idea), { ...kept.get(place.value) })
      kept.set(ideaPlace(named), { project: project.value })
    }
    agree()
  }
  /** Steht noch ein Wechsel des Projekts zur Entscheidung, wäre offen, für welches die Wahl gilt (remote-control/466). */
  function pick(part: Partial<StartChoice>): void {
    if (!moved.value) take(part)
  }
  function nameOf(id: string): string | undefined {
    return projects.value?.find((one) => one.id === id)?.name
  }
  const drafting = computed(() => offer.value && draftingWith(offer.value, source?.provider))
  /** Was zur Wahl steht: Für eine Idee fehlt, wer nur lesen darf. */
  const shown = computed(() => (choice.value?.folder === 'idea' ? drafting.value : offer.value))
  /** Die Projekte zur Wahl; ist das der fortgesetzten Session geschlossen, keines. */
  const choices = computed(() => (closed.value ? [] : (projects.value ?? [])))
  const { images, attached } = useStartImages(form, offer, choice, project)
  const ready = computed(() => online.value && !starting() && !isOpen.value && !!choice.value && !!prompt.value.trim())
  /** Der Auftrag, wie er dasteht; nichts, solange etwas fehlt. */
  const order = () => {
    if (!ready.value || !choice.value) return undefined
    return { ...choice.value, project: project.value, prompt: prompt.value.trim(), ...attached() }
  }
  /** Für `StartPlace.vue`. */
  const folders = computed(() => ({
    projects: choices.value,
    project: project.value,
    named,
    worktree: !!offer.value?.worktree,
    drafts: !!drafting.value,
    shared: !!offer.value?.shared,
    folder: choice.value?.folder,
    unsettled: moved.value
  }))
  /** Der neue Chat begänne im Hauptordner, und dort arbeitet schon jemand. */
  const crowded = computed(() => !!offer.value?.shared && choice.value?.folder === 'main')
  /** Das Projekt beim Namen, sobald mehrere zur Wahl stehen. */
  const among = computed(() => (choices.value.length > 1 ? nameOf(project.value) : undefined))
  /** Erst ein Projekt wählen: Es ist keines gewählt, oder das gewählte ist zu. */
  const homeless = computed(() => !fixed && (closed.value || unchosen.value))
  return {
    allowed,
    offer,
    failed,
    hint,
    load,
    choose,
    choice,
    differs,
    lapsed,
    pick,
    accept,
    shown,
    place: folders,
    crowded,
    among,
    homeless,
    ready,
    order,
    images
  }
}
