/** Die Ansicht „Releases“ im Board, mit Epic, zwei Features, sechs Tickets und einem Stand der Release-Dateien. */
import { flushPromises } from '@vue/test-utils'
import type { ReleaseFile } from '@src/shared/releases/change'
import type { ReleaseFolderProblem } from '@src/shared/releases/change'
import type { Language } from '@src/shared/i18n'
import type { Ticket } from '@src/shared/workflow/model'
import { feature, snapshot } from '@tests/unit/builders'
import { mountWithApp } from '@tests/unit/mount'
import { numbered } from '@tests/unit/release-builders'
import { useWorkflowNavigationStore } from '@src/renderer/src/stores/workflow-navigation'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import WorkflowView from '@src/renderer/src/components/workflow/WorkflowView.vue'
import { config } from '../workflow-fixture'

export const boardTickets = (): Ticket[] => [
  numbered('updates/01', { title: 'Updates suchen', status: 'resolved' }),
  numbered('updates/02', { title: 'Updates laden' }),
  numbered('updates/03', { title: 'Updates verwerfen', status: 'wontfix' }),
  numbered('farm/01', { title: 'Felder', status: 'resolved' }),
  numbered('farm/02', { title: 'Tiere', blockedBy: ['updates/02'] }),
  numbered('farm/03', { title: 'Wetter', status: 'wontfix' })
]

const boardOf = (tickets: Ticket[]) =>
  snapshot({
    features: [
      feature({ id: 'updates', title: 'Updates', epic: 'launch' }),
      feature({ id: 'farm', title: 'Farm', epic: 'launch' })
    ],
    tickets
  })

/** Öffnet die Releases und schickt den Stand `files`; ohne ihn ist noch keiner gemeldet. */
export async function openReleases(
  files?: readonly ReleaseFile[],
  options: { problem?: ReleaseFolderProblem; language?: Language } = {}
) {
  const mounted = mountWithApp(WorkflowView, { attach: true, language: options.language ?? 'de' })
  const { api, wrapper } = mounted
  const board = useWorkflowStateStore()
  board.config = { ...config, epics: [{ id: 'launch', title: 'Launch', description: '', features: [] }] }
  board.snapshot = boardOf(boardTickets())
  useWorkflowNavigationStore().showReleases()
  await flushPromises()

  let revision = 0
  const send = async (next: readonly ReleaseFile[], problem: ReleaseFolderProblem | null = null): Promise<void> => {
    api.emit('releases.state', { revision: ++revision, files: next, problem })
    await flushPromises()
  }
  const showTickets = async (tickets: Ticket[]): Promise<void> => {
    board.snapshot = boardOf(tickets)
    await flushPromises()
  }
  if (files) await send(files, options.problem ?? null)
  const button = (text: string) => wrapper.findAll('button').find((one) => one.text().startsWith(text))
  /** Der sichtbare Text mit einfachen Leerzeichen. */
  const textOf = (selector: string): string => wrapper.get(selector).text().replace(/\s+/g, ' ')
  return { ...mounted, send, showTickets, button, textOf }
}
