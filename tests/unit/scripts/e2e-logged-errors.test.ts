// Die Ausgangslage „claude fehlt“ über die Grenze zweier Fälle hinweg (tests/e2e/support/logged-errors.mjs).
import { afterEach, describe, expect, it } from 'vitest'
import {
  beginCaseErrors,
  finishCaseErrors,
  noteClaudeBetweenCases,
  recordMainLine
} from '../../e2e/support/logged-errors.mjs'

const missingClaude = JSON.stringify({
  level: 'error',
  operation: 'Status der Sessions abfragen',
  message: 'spawn claude ENOENT'
})
const pollFails = () => recordMainLine({ type: () => 'log', text: () => missingClaude } as never)

describe('E2E: Fehler der Ausgangslage „claude fehlt“', () => {
  afterEach(() => {
    finishCaseErrors()
  })

  it('erlaubt die gescheiterte Abfrage zwischen zwei Fällen, auch wenn `beforeAll` claude schon wiederherstellt', () => {
    noteClaudeBetweenCases({ claudeMissing: true })
    pollFails()
    beginCaseErrors({ claudeMissing: false })
    expect(finishCaseErrors()).toEqual([])
  })

  it('meldet sie weiter, wenn claude seit dem letzten Fall da war', () => {
    noteClaudeBetweenCases({ claudeMissing: false })
    pollFails()
    beginCaseErrors({ claudeMissing: false })
    expect(finishCaseErrors().join('\n')).toContain('spawn claude ENOENT')
  })

  it('erlaubt sie nur dem nächsten Fall, nicht dem übernächsten', () => {
    noteClaudeBetweenCases({ claudeMissing: true })
    beginCaseErrors({ claudeMissing: false })
    finishCaseErrors()
    beginCaseErrors({ claudeMissing: false })
    pollFails()
    expect(finishCaseErrors().join('\n')).toContain('spawn claude ENOENT')
  })
})
