// `zaehlen` an einem kleinen Repository: Tickets auf dem Stand-Branch, geschlossene im Haupt-Branch, Merges aus Paketen.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { ticketId } from '@scripts/leitstand/zaehlen.ts'
import { gitIn, workshop } from './leitstand.testutil.ts'

const TICKETS = ['k/1', 'k/2', 'k/3', 'k/04', 'k/5', 'k/9']
const run = (part: object = {}) => ({
  title: 'Kasse',
  stand: 'stand',
  main: 'main',
  strands: [
    {
      id: 'bau',
      title: 'Bau',
      milestones: [
        { title: 'Eins', total: 1, tickets: TICKETS },
        { title: 'Zwei', total: 7, built: 2 }
      ]
    }
  ],
  packages: [
    { id: 'gemergt', tickets: [{ id: 'k/05', merges: ['abc1234'] }] },
    { id: 'offen', tickets: ['k/1'] }
  ],
  ...part
})

function repository(run: object) {
  const place = workshop(run)
  const { root } = place
  const issues = join(root, '.scratch/k/issues')
  const put = (number: string, stage: string, status = 'claimed') =>
    writeFileSync(join(issues, `${number}-x.md`), `---\nstage: ${stage}\nstatus: ${status}\n---\n# ${number}: x\n`)
  const commit = () => {
    gitIn(root, 'add', '.scratch')
    gitIn(root, 'commit', '-q', '-m', 'x')
  }
  mkdirSync(issues, { recursive: true })
  gitIn(root, 'init', '-q', '-b', 'main')
  for (const number of ['01', '02', '03', '05']) put(number, 'ready')
  put('04', 'verify', 'resolved')
  commit()
  gitIn(root, 'switch', '-q', '-c', 'stand')
  put('02', 'build')
  put('03', 'verify')
  commit()
  // Der Arbeitsordner zählt nicht.
  put('01', 'verify')
  return place
}

it('rechnet die Zahlen aus den Branches und lässt Meilensteine ohne Tickets stehen', async () => {
  const { call, read } = repository(run())
  const { out, exitCode } = await call(['zaehlen'])
  expect(exitCode).toBe(0)
  expect(out.split('\n')).toEqual([
    'Meilenstein „bau/1“ geändert: gesamt 1 → 6, gebaut leer → 4, belegt leer → 2, im Hauptprojekt leer → 1. (Eins)',
    '  nicht auf stand: k/09'
  ])
  expect(read().strands[0].milestones).toEqual([
    { title: 'Eins', total: 6, tickets: TICKETS, built: 4, proven: 2, delivered: 1 },
    { title: 'Zwei', total: 7, built: 2 }
  ])
}, 30_000)

it('schreibt die Zahlen an den gezählten Meilenstein, auch wenn Kennungen Zahlen sind', async () => {
  const milestones = [
    { id: '2', title: 'Zwei', tickets: ['k/1'] },
    { id: '3', title: 'Drei', tickets: ['k/2', 'k/3'] }
  ]
  const { call, read } = repository(run({ strands: [{ title: 'Ohne id', milestones }] }))
  expect((await call(['zaehlen'])).exitCode).toBe(0)
  expect(read().strands[0].milestones).toMatchObject([
    { title: 'Zwei', total: 1 },
    { title: 'Drei', total: 2, built: 2 }
  ])
}, 30_000)

it('schreibt nichts, wenn Git einen Branch nicht kennt oder keiner genannt ist', async () => {
  for (const [part, says] of [
    [{ stand: 'fehlt' }, 'Den Branch „fehlt“ kennt Git hier nicht. Erst git fetch'],
    [{ stand: '--all' }, 'Den Branch „--all“ kennt Git hier nicht.'],
    [{ main: null }, 'Stand- und Haupt-Branch fehlen']
  ] as const) {
    const { call, text } = repository(run(part))
    const before = text()
    expect((await call(['zaehlen'])).err).toContain(says)
    expect(text()).toBe(before)
  }
}, 30_000)

it('sagt, was fehlt, wenn kein Meilenstein Tickets nennt', async () => {
  const { call } = repository(run({ strands: [] }))
  expect((await call(['zaehlen'])).out).toContain('--tickets')
}, 30_000)

it('versteht Tickets mit und ohne führende Null, aber keinen Pfad', () => {
  expect(['k/7', 'k/07', ' k/7 '].map(ticketId)).toEqual(['k/07', 'k/07', 'k/07'])
  expect(['7', 'k/x', 'a/b/7', ''].map(ticketId)).toEqual([undefined, undefined, undefined, undefined])
})
