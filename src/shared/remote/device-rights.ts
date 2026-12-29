/** Was ein Gerät ohne das Recht für Freigaben nicht erfährt oder nicht wählen kann. */
import type { RemoteProvider, RemoteRow, RemoteView } from '.'

/** Die Anbieter für ein Gerät ohne das Recht für Freigaben: Es kann sie auch nicht im Voraus erteilen. */
export const asking = (providers: readonly RemoteProvider[]): RemoteProvider[] =>
  providers.map((provider) => ({
    ...provider,
    profiles: provider.profiles.filter((profile) => profile !== 'allow-all')
  }))

/** Ein Chat, wie dieses Gerät ihn sieht. */
export function viewFor(view: RemoteView, { control, start }: { control: boolean; start: boolean }): RemoteView {
  const shown = { ...view, control }
  if (!control) {
    delete shown.requests
    delete shown.allowsAll
    // Es dürfte nicht freigeben, was der Agent hier ohne Rückfrage täte.
    if (shown.unasked) {
      shown.writable = false
      delete shown.queues
    }
  } else delete shown.unasked
  // „Alles erlauben“ einschalten braucht beide Rechte (E329), wieder fragen lassen nur eines.
  if (!start && !shown.allowsAll) delete shown.allowsAll
  if (!start) delete shown.continueIn
  if (!start && !control) delete shown.runId
  // Seine nächste Nachricht begänne einen neuen Lauf.
  if (!start && shown.restarts) shown.writable = false
  return shown
}

/** Eine Zeile ohne die offene Anfrage; bei einer Idee steht sie auch als Frage da. */
export function withoutRequest({ asks, idea, ...row }: RemoteRow): RemoteRow {
  if (!idea) return row
  const { question, ...known } = idea
  return { ...row, idea: asks || question === undefined ? known : { ...known, question } }
}
