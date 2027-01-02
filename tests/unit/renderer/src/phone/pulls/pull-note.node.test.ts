import { expect, it } from 'vitest'
import { pullNote } from '@src/renderer/src/phone/pulls/pull-note'
import { pullRequests } from '@src/shared/i18n/de/pull-requests'
import { remote } from '@src/shared/i18n/de/remote'

type Pull = Parameters<typeof pullNote>[0]
const note = (part: Partial<Pull>) =>
  pullNote({ stage: null, draft: true, blocked: false, blockers: [], ...part }, pullRequests, remote.pulls)

it('nennt nichts, wenn nichts Besonderes ist, auch nicht laufende oder grüne CI', () => {
  expect(note({})).toBeUndefined()
  expect(note({ ci: 'pending' })).toBeUndefined()
  expect(note({ ci: 'passed' })).toBeUndefined()
})

/** Jeder Fall mit allem, was in der Folge nach ihm kommt: Der erste gewinnt. */
const all: [string, Partial<Pull>][] = [
  ['Wartet auf deine Antwort', { handover: 'question', ci: 'failed', blocked: true, damage: 'copies' }],
  ['Prüfung fehlgeschlagen', { ci: 'failed', conflict: true, blocked: true, blockers: ['#9'], damage: 'copies' }],
  ['Konflikt lösen', { conflict: true, blocked: true, damage: 'copies' }],
  ['Bereit zur Prüfung', { stage: 'in-review', ci: 'passed', conflict: false, damage: 'copies' }],
  ['Fertig zum Übernehmen', { stage: 'in-review', ci: 'passed', conflict: false, draft: false }],
  ['Blockiert durch #9, #10', { blocked: true, blockers: ['#9', '#10'], handover: 'running', damage: 'copies' }],
  ['Blockiert', { blocked: true, handover: 'queued', chat: 'running' }],
  ['Autopilot arbeitet', { handover: 'running', chat: 'running', damage: 'copies' }],
  ['Team arbeitet', { handover: 'queued', chat: 'running', damage: 'copies' }],
  ['Wartet auf Autopilot', { handover: 'queued', damage: 'copies' }],
  [pullRequests.damage.copies.short, { damage: 'copies' }]
]
it.each(all)('nennt nur das Wichtigste: %s', (text, pull) => {
  expect(note(pull)?.text).toBe(text)
})
it('färbt nur, was dich braucht, und eine beschädigte Akte', () => {
  expect(all.map(([, pull]) => note(pull)?.tone)).toEqual([
    ...['yours', 'yours', 'yours', 'yours', 'yours', 'quiet', 'quiet', 'quiet', 'quiet', 'quiet', 'broken']
  ])
})
it('braucht dich bei roter CI nicht, solange jemand daran arbeitet', () => {
  expect(note({ ci: 'failed', chat: 'running' })?.text).toBe('Team arbeitet')
})
