import { describe, expect, it } from 'vitest'
import { statusComment } from '@src/renderer/src/workflow/ticket-view'
import { entryPath } from '@src/shared/brands'
import {
  archiveTicket,
  changeStatus,
  featureInfo,
  readTicket,
  reopenTicket,
  resolveTicket,
  restoreTicket,
  setSunset,
  setStatus
} from '@src/shared/workflow/markdown'

/** Was eine Statuszeile ist und was Minimap an ihr ändert (workflow-board/92). */

const read = (text: string) => readTicket(entryPath('.scratch/a/issues/01-a.md'), text, '')!
const file = (status: string): string => `# 01: A\n\n**Status:** ${status}\n\nText\n`

/** Statuswörter, die nicht nur aus ASCII bestehen; das letzte mit einem Umlaut aus zwei Zeichen (NFD). */
const WORDS = ['geprüft', 'Zurückgestellt', 'fällig', 'прийнято', '完了', 'à_faire', "won't", 'gepru\u0308ft']
const NOTES = ['', ' — bis Mai', ' (K)', ', siehe PR 12', ': offen', ' 2026-12-01']

describe('zerschneidet kein Statuswort (TK5)', () => {
  it.each(WORDS)('%s', (word) => {
    for (const note of NOTES) {
      const text = file(word + note)
      expect(read(text).status).toBe(word.toLowerCase())
      expect(setSunset(text, '')).toBe(file(`sunset${note}`))
      expect(setSunset(text, undefined)).toBe(file(`active${note}`))
      expect(changeStatus(text, read(text).statusText, 'needs-info')).toBe(file(`needs-info${note}`))
      expect(statusComment(word + note)).toBe(note.replace(/^ — |^: |^ /, ''))
    }
  })

  it('auch nicht im Kopf und nicht mit Formatierung um das Wort', () => {
    const head = '---\nstatus: geprüft, bis Mai\n---\n# T\n'
    expect(changeStatus(head, read(head).statusText, 'needs-info')).toBe(
      '---\nstatus: "needs-info, bis Mai"\n---\n# T\n'
    )
    for (const mark of ['`', '**', '_']) {
      const text = file(`${mark}geprüft${mark} — K`)
      expect(read(text).status).toBe('geprüft')
      expect(setSunset(text, '')).toBe(file('sunset — K'))
    }
  })

  it('zieht neben einem fremden Kopf nur das Wort nach, samt Formatierung', () => {
    const text = (status: string) => `---\n{ status: ${status} }\n---\n# T\n\n**Status:** \`${status}\` — K\n`
    expect(setStatus(text('ready-for-agent'), 'resolved')).toBe(text('resolved'))
  })
})

describe('ein fremdes Statuswort mit Notiz ist eine Statuszeile, ein Satz ist Text (TK6)', () => {
  /** Archiviert und zurückgeholt, geschlossen und geöffnet, je über den Leser wie am Board. */
  const roundTrips = (text: string): string[] => {
    const archived = String(archiveTicket(text, read(text).statusText))
    const resolved = String(resolveTicket(text, read(text).statusText))
    expect(read(archived).status).toBe('archived')
    expect(read(resolved).status).toBe('resolved')
    return [
      String(restoreTicket(archived, read(archived).archivedFrom)),
      String(reopenTicket(resolved, read(resolved).resolvedFrom))
    ]
  }

  it.each([
    ['accepted, siehe PR 12', 'accepted'],
    ['accepted (PR 12)', 'accepted'],
    ['done 2026-12-01', 'done'],
    ['Done. Merged in #12', 'done'],
    ['geprüft – von Kim', 'geprüft'],
    ['`done`: fertig', 'done'],
    ['done #12', 'done'],
    ['geprüft  ', 'geprüft'],
    ['完了，見て', '完了']
  ])('%s', (value, status) => {
    expect(read(file(value)).status).toBe(status)
    expect(roundTrips(file(value))).toEqual([file(value), file(value)])
    // Vor dem Titel und ohne ihn steht sie ebenso.
    expect(read(`Status: ${value}\n`).status).toBe(status)
  })

  it.each([
    'Die Datenbank ist migriert',
    'In progress',
    'Die „neue“ Datenbank läuft',
    'Die *neue* Datenbank',
    '**In** progress',
    '✅ done'
  ])('Text bleibt stehen, und der Umlauf bringt die Datei bytegleich zurück: %s', (value) => {
    for (const text of [
      file(value),
      `Status: ${value}\n`,
      `---\ntitle: A\n---\n# A\r\n\r\n## Stand\nStatus: ${value}\r\n`,
      file(value).replaceAll('\n', '\r\n'),
      `${file(value)}\n**Status:**\n`
    ]) {
      expect(read(text).status).toBe('')
      expect(archiveTicket(text, '')).toContain(`${value}`)
      expect(roundTrips(text)).toEqual([text, text])
    }
  })

  it('liest und ändert auch eine Statuszeile, die erst in einem Abschnitt steht', () => {
    const text = (status: string) => `# A\n\n### Begriffe\n\n**Status:** ${status}\n\n## Comments\n`
    for (const status of ['ready-for-human — Kim', 'accepted, siehe PR 12']) {
      expect(read(text(status)).statusText).toBe(status)
      expect(roundTrips(text(status))).toEqual([text(status), text(status)])
    }
  })

  it('ohne jede Statuszeile und mit einer Notiz hinter dem Status bleibt es bei needs-triage', () => {
    expect(restoreTicket('# A\n\n**Status:** archived\n\nText\n', '')).toBe('# A\n\n**Status:** needs-triage\n\nText\n')
    const noted = (status: string) => `# A\n\n**Status:** ${status} — doppelt\n\nStatus: In progress\n`
    expect(restoreTicket(noted('archived'), '')).toBe(noted('needs-triage'))
  })
})

describe('der Grund des Einstellens gehört Minimap nur direkt unter der Statuszeile (TK7)', () => {
  const spec = (status: string, reason = '') => `# A\n\n**Status:** ${status}\n${reason}\nText\n`
  const own = '**Sunset reason:** Zu teuer\n'
  const others = '\n## Rückblick\n\nSunset reason: Der Anbieter hat aufgegeben.\n\nMehr\n'

  it('eine Zeile in einem anderen Abschnitt bleibt beim Einstellen und Wiederbeleben', () => {
    const sunset = setSunset(spec('active') + others, 'Zu teuer')
    expect(sunset).toBe(spec('sunset', own) + others)
    expect(setSunset(sunset, undefined)).toBe(spec('active') + others)
    expect(setSunset(spec('active') + others, '')).toBe(spec('sunset') + others)
    expect(featureInfo('a', spec('sunset') + others).sunsetReason).toBe('')
    expect(featureInfo('a', spec('sunset', own) + others).sunsetReason).toBe('Zu teuer')
  })

  it('die eigene Zeile ersetzt und entfernt Minimap weiter', () => {
    expect(setSunset(spec('sunset', own), 'Doppelt')).toBe(spec('sunset', '**Sunset reason:** Doppelt\n'))
    expect(setSunset(spec('sunset', own), '')).toBe(spec('sunset'))
    expect(setSunset('# A\n\n**Status:** sunset\n**Sunset reason:** alt', undefined)).toBe('# A\n\n**Status:** active')
  })

  it('lässt gemischte Zeilenenden dazwischen, wie sie sind', () => {
    const text = (head: string) => `# A\n\n${head}\n\nText 1\r\nText 2\nText 3\r\n\nSunset reason: alt\n`
    expect(setSunset(text('**Status:** active'), '')).toBe(text('**Status:** sunset'))
    const sunset = String(setSunset(text('**Status:** active'), 'neu'))
    expect(sunset.replace(/\*\*Sunset reason:\*\* neu\r?\n/, '')).toBe(text('**Status:** sunset'))
  })
})
