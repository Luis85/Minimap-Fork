/** Das Formular für eine neue Session, das den ganzen Platz bekommt, und was von einem Start gerade zu sehen ist. */
import { computed, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { Route } from '../route'
import type { HomeProject } from './use-home'
import { mainForm, type useNewSession } from './use-new-session'
import type { useOpened } from './use-opened'

interface Sheet {
  opened: Pick<ReturnType<typeof useOpened>, 'session' | 'form' | 'writing' | 'detail'>
  route: Readonly<Ref<Route>>
  rows: Readonly<Ref<RemoteRow[] | undefined>>
  /** Das Projekt, das die Listen zeigen; leer: alle. */
  filter: Readonly<Ref<string>>
  projects: Readonly<Ref<HomeProject[]>>
  /** Das Projekt des Hauptchats. */
  project: Readonly<Ref<string>>
  start: Pick<ReturnType<typeof useNewSession>, 'form' | 'starting' | 'problem' | 'drafts'>
}

export function useSheet({ route, rows, opened, filter, projects, project, start }: Sheet) {
  const { session, form, writing } = opened
  /** Bis zur ersten Liste steht nicht fest, ob es den Hauptchat schon gibt. */
  const sheet = computed(() => form.value ?? (writing.value === mainForm && rows.value ? mainForm : undefined))
  /** Der Hauptchat beginnt je Projekt mit einem neuen Formular. */
  const sheetKey = computed(() => (sheet.value === mainForm ? `${mainForm} ${project.value}` : (sheet.value ?? '')))
  /** Die Projekte zur Wahl, wo der Reiter „Chat“ den Hauptchat zeigt oder beginnt und nichts, was aus ihm hervorging. */
  const home = computed(() => {
    const atHome = route.value.tab === 'chat' && (!session.value || session.value.main !== undefined)
    const shown = sheet.value === undefined ? atHome : sheet.value === mainForm
    return shown ? { projects: projects.value, project: project.value } : undefined
  })
  /** Womit „Neue Session“ beginnt: dem gewählten Projekt, sonst dem des Hauptchats. */
  const named = computed(() => filter.value || projects.value.find(({ id }) => id === project.value)?.name)
  const own = computed(() => writing.value === start.form.value)
  /** Der Grund steht im Formular, zu dem er gehört, sonst über der Liste. */
  const problemHere = computed(() => (own.value ? start.problem.value : undefined))
  const startingHere = computed(() => own.value && start.starting.value)
  /** Der nicht abgeschickte Auftrag eines Formulars. */
  const written = (id: string): string => start.drafts.get(id) ?? ''
  /** Das Eingabefeld unter der Liste der Sessions; mit ihr steht auch das Projekt fest, mit dem es beginnt. */
  const composing = computed(() => !!rows.value && route.value.tab === 'sessions' && !opened.detail.value)
  return { composing, sheet, sheetKey, home, named, problemHere, startingHere, written }
}
