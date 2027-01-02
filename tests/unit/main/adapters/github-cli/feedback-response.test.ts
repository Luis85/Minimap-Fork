/** Prüft Status, Kopfzeilen und Zeitbeleg der GitHub-CLI ohne Prozess. */
import { expect, it } from 'vitest'
import { parseFeedbackResponse } from '@src/main/adapters/github-cli/feedback-response'

const status = 'HTTP/2.0 200 OK\n'
const date = 'Tue, 29 Dec 2026 05:10:15 GMT'
const at = Date.parse('2026-12-29T05:10:15Z')
const user = { id: 8, login: 'Ada' }
const body = JSON.stringify(user)

it.each(['HTTP/1.1 200 OK\r\n', status, 'HTTP/2 200\n'])(
  'behält aus dem Kopf nur die GitHub-Zeit (Fall %#)',
  (first) => {
    const headers = 'Content-Type: application/json\r\nX-Private: intern\r\ndAte: ' + date + '\r\n\r\n'
    expect(parseFeedbackResponse(first + headers + body, true)).toStrictEqual({ value: user, at })
  }
)

it.each([
  'Date: Thu, 01 Jan 1970 00:00:00 GMT',
  'Date: Tue, 31 Feb 2026 05:10:15 GMT',
  'Date: Mon, 29 Dec 2026 05:10:15 GMT',
  'Date: Tue, 29 Dec 2026 05:10:15.001 GMT',
  'Date: Tue, 29 Dec 2026 05:10:15 UTC',
  'Date: 2026-12-29T05:10:15Z',
  'Date: ' + date + ', ' + date,
  'Date: ' + date + '\r\ndate: kaputt',
  'X-Date: ' + date
])('liest bei unbrauchbarer Zeit nur den Inhalt (Fall %#)', (header) => {
  expect(parseFeedbackResponse(status + header + '\r\n\r\n' + body, true)).toStrictEqual({ value: user })
})

it.each([
  body,
  'HTTP/2.0 403 Forbidden\nDate: ' + date + '\r\n\r\n' + body,
  status + 'Date: ' + date + '\r\n' + body,
  status + 'Date: ' + date + '\r\n DATE: kaputt\r\n\r\n' + body,
  status + 'Date: ' + date + '\r\n\r\n' + body + body,
  status + 'Date: ' + date + '\r\n\r\n' + status + 'Date: ' + date + '\r\n\r\n' + body
])('verwirft eine ungültige Antwort vollständig (Fall %#)', (stdout) => {
  expect(parseFeedbackResponse(stdout, true)).toBeUndefined()
})

it('unterscheidet auf einer leeren Seite den Rückverweis vom Verweis auf die nächste Seite', () => {
  const links = 'Link: <https://api.github.com/first>; rel="first", <https://api.github.com/page>; rel='
  expect(parseFeedbackResponse(status + links + '"prev"\r\n\r\n[]', true)).toStrictEqual({ value: [] })
  expect(parseFeedbackResponse(status + links + 'next\r\n\r\n[]', true)).toBeUndefined()
  expect(parseFeedbackResponse(status + links + '"next"\r\n\r\n[1]', true)).toStrictEqual({ value: [1] })
})
