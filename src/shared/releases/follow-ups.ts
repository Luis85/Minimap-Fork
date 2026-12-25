/**
 * Die Meldungen eines veröffentlichten Releases (D27, Festlegung 12): die Änderung, die ein Ticket in `follow_ups`
 * einträgt oder herausnimmt. Rein; geschrieben wird mit `releases.save` nach dem Diff (D8).
 */
import type { ReleaseChange, ReleaseFile } from './change'

/** Was mit dem Ticket `ticket` (`<bereich>/NN`) geschieht. */
export interface FollowUpStep {
  readonly ticket: string
  readonly action: 'assign' | 'remove'
}

/** Eine Änderung nur an `followUps`; die Liste ist eine eigene Kopie, wie der Vertrag sie nimmt. */
interface FollowUpChange extends ReleaseChange {
  readonly fields: { readonly followUps: string[] }
}

/**
 * Die Änderung an der Datei; keine, wenn sie ungültig oder nicht veröffentlicht ist, das Ticket schon dasteht oder
 * schon fehlt. Entfernen nimmt jede Nennung: Von Hand kann ein Ticket zweimal dastehen.
 */
export function followUpChange(file: ReleaseFile, { ticket, action }: FollowUpStep): FollowUpChange[] {
  const { fileName, hash, read } = file
  if (read.state === 'invalid' || hash === null || read.release.status !== 'released') return []
  const now = read.release.followUps
  if (now.includes(ticket) === (action === 'assign')) return []
  const followUps = action === 'assign' ? [...now, ticket] : now.filter((id) => id !== ticket)
  return [{ fileName, hash, fields: { followUps } }]
}
