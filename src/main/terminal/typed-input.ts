/**
 * Tippt der Nutzer gerade in eine Session, oder steht dort ein Entwurf, den er noch nicht gesendet hat? Wer ein
 * Terminal von sich aus trennt, fragt das vorher (agent-inbox/13). Gemerkt wird je Session nur, ob etwas steht, nie
 * was; der Entwurf lebt in der Session, darum gilt der Stand auch nach dem Trennen und Neuladen.
 *
 * Gesendet oder verworfen ist er mit Enter, Strg+C und, in einer einzelnen Zeile, Strg+U. Alles andere lässt im
 * Zweifel einen Entwurf stehen; ob die Eingabe doch leer ist, sagt dann das Bild des Terminals.
 */
import type { SessionId } from '../../shared/brands'

/** So lange nach der letzten Eingabe gilt der Nutzer als tippend. */
export const QUIET_MS = 5_000

interface Typed {
  draft: boolean
  /** Der Entwurf ist eine Zeile mit der Schreibmarke am Ende: Strg+U leert ihn ganz. */
  plain: boolean
  /** In einem eingefügten Block: Zeilenumbrüche darin senden nichts. */
  pasting: boolean
  /** Das letzte Zeichen war ein Gegenstrich: Enter danach ist ein Zeilenumbruch. */
  escaped: boolean
  /** Der Anfang einer Steuerfolge, deren Rest noch kommt. */
  rest: string
  at: number
  checking: boolean
}

/** Eine Steuerfolge oder ein einzelnes Zeichen; ESC mit Zeichen ist die Taste mit Alt. */
// oxlint-disable-next-line no-control-regex -- Liest Steuerfolgen der Eingabe.
const TOKEN = /\x1b\[[0-?]*[ -/]*[@-~]|\x1b[\]P_^][^\x07\x1b]*(?:\x07|\x1b\\)|\x1bO[ -~]|\x1b[^\x1b]|[^]/gu
/** Eine angefangene Folge am Ende; ein ESC allein ist die Taste. */
// oxlint-disable-next-line no-control-regex -- Wie oben.
const OPEN_SEQUENCE = /\x1b(?:\[[0-?]*[ -/]*|[\]P_^][^\x07\x1b]*\x1b?)$/

/** Was das Terminal selbst antwortet oder die Maus meldet: Geräteangaben, Position, Fokus, Farben. */
// oxlint-disable-next-line no-control-regex -- Wie oben.
const REPLY = /^\x1b(?:\[[?>=]?[\d;]*(?:c|n|\$y)|\[\??\d+;\d+R|\[[IO]|\[<[\d;]*[Mm]|[\]P_^])/
/** Tasten, die nur die Schreibmarke bewegen oder nichts am Entwurf ändern. */
// oxlint-disable-next-line no-control-regex -- Wie oben.
const MOVE = /^(?:\x1b(?:\[[\d;]*[CDFHZ]|\[[56][\d;]*~|O[CDFH]|[bf])?|[\x01\x02\x05\x06\x0c\x0f\x14\x0b\x7f\b])$/

function draftOf(typed: Typed, token: string): void {
  const escaped = typed.escaped
  typed.escaped = token === '\\'
  if (token === '\x1b[200~') typed.pasting = true
  else if (token === '\x1b[201~') typed.pasting = false
  else if (!typed.pasting && ((token === '\r' && !escaped) || token === '\x03')) typed.draft = false
  else if (!typed.pasting && token === '\x15') typed.draft &&= !typed.plain
  else if (MOVE.test(token)) typed.plain &&= !typed.draft || token === '\x7f'
  else {
    typed.plain = (typed.plain || !typed.draft) && !/[\r\n\x1b]/.test(token)
    typed.draft = true
  }
}

export function createTypedInput() {
  const sessions = new Map<SessionId, Typed>()

  return {
    /** Der Nutzer gab `data` in die Session ein. */
    note(id: SessionId, data: string): void {
      const typed = sessions.get(id) ?? {
        draft: false,
        plain: true,
        pasting: false,
        escaped: false,
        rest: '',
        at: 0,
        checking: false
      }
      const text = typed.rest + data
      typed.rest = OPEN_SEQUENCE.exec(text)?.[0] ?? ''
      const tokens = text.slice(0, text.length - typed.rest.length).match(TOKEN) ?? []
      const own = tokens.filter((token) => typed.pasting || !REPLY.test(token))
      if (!own.length && !typed.rest) return
      for (const token of own) draftOf(typed, token)
      typed.at = Date.now()
      sessions.set(id, typed)
    },
    /**
     * Tippt der Nutzer, oder steht ein Entwurf? Nach der Ruhezeit prüft `showsEmpty` nebenher am Bild, ob die
     * Eingabe doch leer ist; das gilt ab der nächsten Frage.
     */
    isTyping(id: SessionId, showsEmpty: () => Promise<boolean>): boolean {
      const typed = sessions.get(id)
      if (!typed) return false
      if (Math.abs(Date.now() - typed.at) < QUIET_MS) return true
      if (typed.draft && !typed.checking) {
        const { at } = typed
        typed.checking = true
        void showsEmpty()
          .catch(() => false)
          .then((empty) => {
            typed.checking = false
            if (empty && typed.at === at) typed.draft = false
          })
      }
      return typed.draft
    },
    forget: (id: SessionId): void => void sessions.delete(id)
  }
}
