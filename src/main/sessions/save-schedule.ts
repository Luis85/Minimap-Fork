/**
 * Wann das Register seine Änderungen sichert (remote-control/542). Die meisten stehen noch in derselben Runde in der Datei:
 * Danach startet ein Prozess oder gilt ein Schreibrecht, und ein Absturz darf sie nicht mehr verlieren. Was Minimap an
 * fremden Terminal-Sessions nur beobachtet, sichert es nebenher, denn dort wartete der Hauptthread je Session auf die
 * Platte, beim Anhängen von siebzehn Sessions siebzehnmal hintereinander.
 */
import type { SessionRecord } from '../../shared/sessions/session-record'

/**
 * Darf die Änderung bei einem Absturz fehlen? Ja, wenn der nächste Start sie ohnehin verwirft (Schreiber und Zaun eines
 * angehängten Terminals, `afterRestart`) oder die Liste des Anbieters sie wieder nennt (Status, Titel, eine neue fremde
 * Session). Nein für alles, was nur Minimap weiß: eigene Starts, eigene Terminals, Chats, Einzelturns und Kennungen.
 */
export function isObservation(before: SessionRecord | undefined, row: SessionRecord): boolean {
  const isForeign = ({ kind, holder, origin }: SessionRecord) =>
    kind === 'terminal' && holder === 'external' && !origin.singleTurn
  if (!isForeign(row)) return false
  if (!before) return row.own === false
  return isForeign(before) && row.own === before.own && row.backend.handles.length === before.backend.handles.length
}

/**
 * `now` sichert sofort, `behind` nebenher; `behind` antwortet mit `true`, wenn seither noch etwas dazukam. Eine Änderung,
 * die nicht warten darf, nimmt beim Sichern alle anderen mit.
 */
export function saveSchedule(now: () => void, behind: () => Promise<boolean>) {
  let isScheduled = false
  let isUrgent = false
  let isRunning = false
  async function runBehind() {
    isRunning = true
    try {
      let isMore = true
      while (isMore) isMore = await behind()
    } finally {
      isRunning = false
    }
  }
  function save() {
    const wasUrgent = isUrgent
    isScheduled = false
    isUrgent = false
    if (wasUrgent) now()
    else if (!isRunning) void runBehind()
  }
  return (observed: boolean) => {
    isUrgent ||= !observed
    if (isScheduled) return
    isScheduled = true
    queueMicrotask(save)
  }
}
