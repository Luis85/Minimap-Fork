/** Liest die Antwort von `gh api` und behält aus den Kopfzeilen nur die eindeutige GitHub-Zeit. */
import * as v from 'valibot'
import { validFeedbackTime } from '../../../shared/feedback'

const json = v.pipe(v.string(), v.parseJson())
const nextPage = /\brel\s*=\s*(?:"[^"]*\bnext\b[^"]*"|next\b)/i

function githubTime(dates: string[]) {
  const [date] = dates
  if (dates.length !== 1 || date?.length !== 29) return
  const time = Date.parse(date)
  // Der Rückweg prüft auch den Wochentag und von Date.parse normalisierte Kalendertage.
  if (validFeedbackTime(time) && new Date(time).toUTCString() === date) return time
}

// gh schreibt die Statuszeile mit LF und die Kopfzeilen samt Leerzeile mit CRLF.
function included(stdout: string) {
  const separator = /\r?\n\r?\n/.exec(stdout)
  if (!separator) return
  const [status, ...headers] = stdout.slice(0, separator.index).split(/\r?\n/)
  if (!status || !/^HTTP\/\d(?:\.\d)? 200(?: OK)?$/.test(status)) return
  const dates: string[] = []
  let next = false
  for (const header of headers) {
    const field = /^([!#$%&'*+.^_`|~0-9A-Za-z-]+):[ \t]*([^\r\n]*)$/.exec(header)
    if (!field) return
    const name = field[1]!.toLowerCase()
    const value = field[2]!
    if (name === 'date') dates.push(value)
    if (name === 'link' && nextPage.test(value)) next = true
  }
  return { body: stdout.slice(separator.index + separator[0].length), at: githubTime(dates), next }
}

export function parseFeedbackResponse(stdout: string, include: boolean) {
  const response = include ? included(stdout) : { body: stdout, at: undefined, next: false }
  if (!response) return
  const parsed = v.safeParse(json, response.body)
  if (!parsed.success) return
  const value = parsed.output
  // Eine leere Seite mit Verweis auf eine weitere Seite belegt kein Suchende.
  if (response.next && Array.isArray(value) && !value.length) return
  return { value, ...(response.at !== undefined && { at: response.at }) }
}
