import { describe, expect, it } from 'vitest'
import outcomes from '@fixtures/git/action-outcome.json'
import pushes from '@fixtures/git/push-porcelain.json'
import { failureReason, lastOutputLine, pushRejected, untrackedFiles } from '@src/shared/git/action-outcome'
import type { GitAction } from '@src/shared/git/git-actions'

describe('Grund einer gescheiterten Aktion (fixtures/git/action-outcome.json)', () => {
  it.each(outcomes.cases)('$name', ({ action, exitCode, checkout, output, expected }) => {
    expect(failureReason(action as GitAction, exitCode, checkout ?? undefined, output)).toBe(expected)
  })
})

describe('abgewiesener Push (fixtures/git/push-porcelain.json)', () => {
  it.each(pushes.cases)('$name', ({ output, expected }) => {
    expect(pushRejected(output)).toBe(expected)
  })
})

describe('nicht verfolgte Dateien aus status --porcelain=v2 -z', () => {
  it('nur Einträge mit ?, der alte Pfad einer Umbenennung zählt nicht', () => {
    const output = [
      '# branch.oid abc',
      '? neu.txt',
      '2 R. N... 100644 100644 100644 a b R100 neu/name.md',
      '? alt-name.md',
      '? ordner/datei.ts',
      '1 .M N... 100644 100644 100644 a b geändert.ts',
      ''
    ].join('\0')
    expect([...untrackedFiles(output)]).toEqual(['neu.txt', 'ordner/datei.ts'])
  })
})

describe('letzte Zeile aus dem Terminal', () => {
  it('ohne Done und Steuerfolgen', () => {
    expect(lastOutputLine("\u001b[31mfatal: unable to access 'x'\u001b[0m\r\nDone\r\n")).toBe(
      "fatal: unable to access 'x'"
    )
  })

  it('ohne Ausgabe nichts', () => {
    expect(lastOutputLine('\r\n')).toBeUndefined()
  })
})
