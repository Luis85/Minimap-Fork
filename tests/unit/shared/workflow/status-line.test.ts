import { describe, expect, it } from 'vitest'
import { statusComment } from '@src/renderer/src/workflow/ticket-view'
import { entryPath } from '@src/shared/brands'
import { changeStatus, readTicket, setSunset, setStatus } from '@src/shared/workflow/markdown'

/** Was eine Statuszeile ist und was Minimap an ihr ändert (workflow-board/92). */

const read = (text: string) => readTicket(entryPath('.scratch/a/issues/01-a.md'), text, '')!
const file = (status: string): string => `# 01: A\n\n**Status:** ${status}\n\nText\n`

/** Statuswörter, die nicht nur aus ASCII bestehen; das letzte mit einem Umlaut aus zwei Zeichen (NFD). */
const WORDS = ['geprüft', 'Zurückgestellt', 'fällig', 'прийнято', '完了', 'à_faire', "won't", 'gepru\u0308ft']
const NOTES = ['', ' — bis Mai', ' (K)']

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
