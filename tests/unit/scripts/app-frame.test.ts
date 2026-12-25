// Das Urteil über den Lauf von fallow für die Grenze des App-Rahmens (oberflaechen-architektur/17), ohne fallow. Den Vergleich
// mit den Ausgangslisten selbst prüft tests/lint/rahmen-liste.test.ts.
import { describe, expect, it } from 'vitest'
import { judgeFrameRun, parseList } from '../../../scripts/lib/app-frame.mjs'

const violation = (from_path: string, to_path: string) => ({ from_path, to_path, line: 3 })
const listed = violation('src/a.ts', 'src/costs/b.ts')
const fresh = violation('src/a.ts', 'src/costs/neu.ts')
const lists = new Map([['costs', parseList('Zeilen: 1\nsrc/a.ts → src/costs/b.ts\n')]])
const stdout = (...violations: object[]) => JSON.stringify({ boundary_violations: violations })

describe('judgeFrameRun', () => {
  // fallow endet mit 1, wenn es Verstöße als Fehler meldet; über den Ausgang entscheidet trotzdem der Vergleich.
  it.each([0, 1])('sauber: Exit 0, wenn jeder Verstoß auf den Listen steht (fallow endete mit %i)', (status) => {
    expect(judgeFrameRun({ status, stdout: stdout(listed) }, lists)).toMatchObject({
      exit: 0,
      message: 'Importe des App-Rahmens in Bereiche: 1, auf den Ausgangslisten: 1.'
    })
  })

  it.each([0, 1])('neuer Import: Exit 1 mit seiner Zeile (fallow endete mit %i)', (status) => {
    const { exit, message } = judgeFrameRun({ status, stdout: stdout(listed, fresh) }, lists)
    expect(exit).toBe(1)
    expect(message).toContain('Neuer Import des App-Rahmens in einen Bereich (1)')
    expect(message).toContain('  src/a.ts → src/costs/neu.ts')
  })

  it('gelöster Import: Exit 1 mit der Zeile, die zu streichen ist', () => {
    const { exit, message } = judgeFrameRun({ status: 0, stdout: stdout() }, lists)
    expect(exit).toBe(1)
    expect(message).toContain('scripts/quality/app-frame/imports/costs.txt: src/a.ts → src/costs/b.ts')
  })

  it.each([
    ['kein JSON', 'fallow: kaputt', 'fallow architecture lieferte kein lesbares JSON.'],
    [
      'ohne das erwartete Feld',
      '{}',
      'Der Bericht von fallow architecture hat nicht den erwarteten Aufbau (boundary_violations fehlt).'
    ]
  ])('unlesbarer Bericht, %s: Exit 2', (_name, text, message) => {
    expect(judgeFrameRun({ status: 0, stdout: text }, lists)).toEqual({ exit: 2, message })
  })

  it('gescheitertes fallow: Exit 2 mit Status und Ausgabe, auch wenn der Bericht sauber aussieht', () => {
    expect(judgeFrameRun({ status: 2, stdout: stdout(listed) }, lists)).toEqual({
      exit: 2,
      message: `fallow architecture ist gescheitert (Exit 2): ${stdout(listed)}`
    })
  })

  it('durch ein Signal beendetes oder nicht gestartetes fallow: Exit 2 statt Absturz', () => {
    expect(judgeFrameRun({ status: null, stdout: '' }, lists)).toEqual({
      exit: 2,
      message: 'fallow architecture ist gescheitert (Exit keiner): '
    })
    expect(judgeFrameRun({ status: null, stdout: null }, lists).exit).toBe(2)
  })
})
