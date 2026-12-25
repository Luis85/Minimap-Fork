/** Eine fremde Release-Datei hält den Hauptprozess nicht an (azure-devops/20). */
import { describe, expect, it } from 'vitest'
import { readRelease } from '@src/shared/releases/read'
import { cpuTime } from '@tests/unit/shared/cpu-time.testutil'

const read = (more: string) => readRelease('1.0.0.md', `---\nschema_version: 1\nversion: "1.0.0"\n${more}\n---\n`)

describe('readRelease: Köpfe, die aufhielten', () => {
  it.each([
    ['300 Ebenen aus Abschnitt und Liste als Schlüssel', `x: ${'{['.repeat(300)}a${']: 1}'.repeat(300)}`],
    ['Schlüssel mit ? in 300 Ebenen', `${'? '.repeat(300)}a`]
  ])('%s: sofort ungültiges YAML', (_, more) => {
    let release: unknown
    expect(cpuTime(() => (release = read(more)))).toBeLessThan(500)
    expect(release).toEqual({ state: 'invalid', reason: 'invalid-yaml' })
  })

  it.each([
    ['ein Platzhalter', 'name: "N"\nx: {{path}}'],
    ['ein unbekannter Tag', 'name: "N"\nx: !eigen 1'],
    ['499 Kommentarzeilen hintereinander', `${'# k\n'.repeat(499)}name: "N"`]
  ])('wie bisher gültig: %s', (_, more) => {
    expect(read(more)).toMatchObject({ state: 'valid', release: { name: 'N' } })
  })
})
