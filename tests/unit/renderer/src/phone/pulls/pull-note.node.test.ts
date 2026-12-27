import { expect, it } from 'vitest'
import { pullNote } from '@src/renderer/src/phone/pulls/pull-note'
import { pullRequests } from '@src/shared/i18n/de/pull-requests'
import { remote } from '@src/shared/i18n/de/remote'

type Pull = Parameters<typeof pullNote>[0]
const note = (part: Partial<Pull>, working = false) =>
  pullNote({ blocked: false, blockers: [], ...part }, working, pullRequests, remote.pulls)

it('nennt nichts, wenn nichts Besonderes ist, auch nicht laufende oder grüne CI', () => {
  expect(note({})).toBeUndefined()
  expect(note({ ci: 'pending' })).toBeUndefined()
  expect(note({ ci: 'passed' })).toBeUndefined()
})

/** Jeder Fall mit allem, was in der Folge nach ihm kommt: Der erste gewinnt. */
const all: [string, Partial<Pull>, boolean][] = [
  ['Wartet auf deine Antwort', { handover: 'question', ci: 'failed', blocked: true, damage: 'copies' }, true],
  ['Prüfung fehlgeschlagen', { ci: 'failed', blocked: true, blockers: ['#9'], damage: 'copies' }, true],
  ['Blockiert durch #9, #10', { blocked: true, blockers: ['#9', '#10'], handover: 'running', damage: 'copies' }, true],
  ['Blockiert', { blocked: true, handover: 'queued' }, true],
  ['Autopilot arbeitet', { handover: 'running', damage: 'copies' }, true],
  ['Chat arbeitet', { handover: 'queued', damage: 'copies' }, true],
  ['Wartet auf Autopilot', { handover: 'queued', damage: 'copies' }, false],
  [pullRequests.damage.copies.short, { damage: 'copies' }, false]
]
it.each(all)('nennt nur das Wichtigste: %s', (text, pull, working) => {
  expect(note(pull, working)?.text).toBe(text)
})
it('färbt nur, was dich braucht, und eine beschädigte Akte', () => {
  expect(all.map(([, pull, working]) => note(pull, working)?.tone)).toEqual([
    ...['yours', 'yours', 'quiet', 'quiet', 'quiet', 'quiet', 'quiet', 'broken']
  ])
})
it('braucht dich bei roter CI nicht, solange jemand daran arbeitet', () => {
  expect(note({ ci: 'failed', worked: true }, true)?.text).toBe('Chat arbeitet')
  expect(note({ ci: 'failed', worked: true })).toBeUndefined()
})
