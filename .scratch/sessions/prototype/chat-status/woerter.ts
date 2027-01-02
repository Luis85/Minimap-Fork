/**
 * Die neuen Wörter des Entwurfs, in den Katalog der App gelegt: So nehmen die echten Komponenten sie an jeder Stelle.
 * `free` heißt „bereit“; `waiting` und `unclear` gibt es in der App noch nicht als Status.
 */
import { messagesFor } from '@src/shared/i18n'
import { startMessagesFor } from '@src/shared/i18n/start'
import type { SessionStatus } from '@src/shared/session'

export type DraftStatus = 'needs-you' | 'unclear' | 'free' | 'running' | 'waiting'
/** Die Komponenten kennen nur die vier Wörter von heute; Klasse und Text bilden sie aus dem Schlüssel. */
export const shown = (status: DraftStatus): SessionStatus => status as SessionStatus

const words = {
  de: {
    session: { free: 'bereit', waiting: 'wartet', unclear: 'unklar' },
    count: {
      free: () => 'bereit',
      waiting: (count: number) => (count === 1 ? 'wartet' : 'warten'),
      unclear: () => 'unklar'
    },
    hint: {
      free: 'bereit: fertig, du hast die Antwort noch nicht gelesen',
      waiting: 'wartet: fertig und gelesen, schreib weiter, wann du willst',
      unclear: 'unklar: Minimap weiß nicht, ob deine Nachricht ankam'
    },
    waitingFor: { 'permission prompt': 'fragt nach deiner Erlaubnis', 'input needed': 'fragt nach deiner Eingabe' },
    older: (count: number) => (count === 1 ? '1 älterer' : `${count} ältere`),
    chats: 'Chats',
    newChat: 'Neuer Chat'
  },
  en: {
    session: { free: 'ready', waiting: 'waiting', unclear: 'unclear' },
    count: { free: () => 'ready', waiting: () => 'waiting', unclear: () => 'unclear' },
    hint: {
      free: 'ready: finished, you have not read the answer yet',
      waiting: 'waiting: finished and read, continue whenever you like',
      unclear: 'unclear: Minimap does not know whether your message arrived'
    },
    waitingFor: { 'permission prompt': 'asks for your permission', 'input needed': 'asks for your input' },
    older: (count: number) => `${count} older`,
    chats: 'Chats',
    newChat: 'New chat'
  }
}

/** Muss laufen, bevor die erste Komponente Texte liest. `today`: die Wörter bleiben, wie sie sind. */
export function useDraftWords(language: 'de' | 'en', today: boolean) {
  const draft = words[language]
  if (!today)
    for (const catalogue of [messagesFor(language).status, startMessagesFor(language).status]) {
      Object.assign(catalogue.session, draft.session)
      Object.assign(catalogue.sessionCount, draft.count)
      Object.assign(catalogue.sessionHint, draft.hint)
      Object.assign(catalogue.waitingFor, draft.waitingFor)
    }
  if (!today) Object.assign(messagesFor(language).sidebar, { ended: draft.older })
  return draft
}
