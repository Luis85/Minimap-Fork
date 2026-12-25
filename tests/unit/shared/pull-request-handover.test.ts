/** Wann ein Draft-PR an den Autopiloten gehen darf (remote-control/23); im Gespräch und am Pull Request dieselbe Regel. */
import { expect, it } from 'vitest'
import { handoverOf, mayHandOver } from '@src/shared/pull-request-handover'

const github = { number: 12, url: '', draft: true, head: 'a', labels: [] as string[], author: 'kim', repository: 'o/r' }
const pr = { github, closed: false, merged: false, blockers: [] as string[], description: '## Ergebnis\n\nEine Datei' }
const labelled = (...labels: string[]) => ({ ...pr, github: { ...github, labels } })

it('braucht einen offenen Entwurf mit Tickets und ohne offene Frage', () => {
  expect(mayHandOver(pr, 2)).toBe(true)
  expect(mayHandOver(pr, 0)).toBe(false)
  expect(mayHandOver({ ...pr, description: '## Offene Fragen\n\n- Welcher Name?\n\n## Tickets' }, 2)).toBe(false)
  expect(mayHandOver({ ...pr, description: '## Open questions\n\n1. Which name?' }, 2)).toBe(false)
  expect(mayHandOver({ ...pr, description: '## Offene Fragen\n\nKeine.' }, 2)).toBe(true)
})

it.each([
  ['zur Prüfung', { ...pr, github: { ...github, draft: false } }],
  ['geschlossen', { ...pr, closed: true }],
  ['gemergt', { ...pr, merged: true }],
  ['blockiert', { ...pr, blockers: ['#9'] }],
  ['nur auf dem Rechner', { ...pr, github: null }],
  ['schon übergeben', labelled('autopilot')],
  ['in Arbeit', labelled('autopilot:running')]
])('geht nicht: %s', (_name, other) => {
  expect(mayHandOver(other, 2)).toBe(false)
})

it('liest den Stand aus den Labels; die Frage geht vor', () => {
  expect(handoverOf(pr)).toBeUndefined()
  expect(handoverOf(labelled('autopilot'))).toBe('queued')
  expect(handoverOf(labelled('autopilot', 'autopilot:running'))).toBe('running')
  expect(handoverOf(labelled('autopilot', 'autopilot:running', 'autopilot:question'))).toBe('question')
})
