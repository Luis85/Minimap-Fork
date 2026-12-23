/**
 * Geheimnisse in der Ausgabe eines gescheiterten Starts (always-on-agents/29): Sie erreichen weder
 * `autopilot-runs.json` noch `autopilot.json` noch die Oberfläche; alte Einträge werden beim Lesen maskiert.
 */
import { describe, expect, it, vi } from 'vitest'
import { createAutopilotStore } from '@src/main/adapters/app-data/autopilot-store'
import { createRunsStore } from '@src/main/adapters/app-data/runs-store'
import { launchFailure, preparationFailure } from '@src/main/autopilot/start-failures'
import { startedRun } from '@src/shared/autopilot/runs'
import { gatheredOutput, type UnattendedStartOutcome } from '@src/shared/autopilot/unattended-start'
import { afterStart, unknownState } from '@src/shared/autopilot/watch'
import { memoryAppData } from '@tests/fakes/app-data'
import { ENV, path, settled, ticket, world } from './watcher-world'

const TICKET = path('01')
const SECRETS = ['geheim-1', 'geheim-2', 'geheim-3', 'ghp_abcdefghijklmnopqrstuv']
const OUTPUT = [
  '> npm ci',
  'NPM_TOKEN=geheim-1',
  'Authorization: Bearer geheim-2',
  'https://luis:geheim-3@example.org/paket',
  'ghp_abcdefghijklmnopqrstuv',
  'npm ERR! kaputt'
].join('\n')
const MASKED = [
  '> npm ci',
  'NPM_TOKEN=***',
  'Authorization: Bearer ***',
  'https://***@example.org/paket',
  '***',
  'npm ERR! kaputt'
].join('\n')

function stores(initial = {}) {
  const { appData, files } = memoryAppData(initial)
  const log = { error: vi.fn() }
  return { files, runs: createRunsStore(appData, log, 'posix'), store: createAutopilotStore(appData, log, 'posix') }
}

const prepared = (output: string) =>
  preparationFailure('/wt/f-01', output, { ok: false, step: 'setup', command: 'npm ci', exitCode: 1 })

describe('Geheimnisse in der Fehlerausgabe', () => {
  it.each<[string, UnattendedStartOutcome]>([
    ['Vorbereitung', prepared(OUTPUT)],
    [
      'Start von Claude',
      launchFailure(
        '/wt/f-01',
        { kind: 'cli-failed', message: `Fehler\n${OUTPUT}` },
        { launched: false, verified: false }
      )
    ]
  ])('%s: beide Dateien enthalten nur die maskierte Ausgabe', (_step, result) => {
    const { files, runs, store } = stores()
    runs.update(ENV, (before) => startedRun(before, TICKET, result, { now: 1, manual: false }))
    store.saveMemory(ENV, afterStart(store.memory(ENV), TICKET, result, { now: 1, manual: false }))
    for (const file of ['autopilot-runs.json', 'autopilot.json'] as const) {
      const written = JSON.stringify(files.get(file))
      expect(written).toContain('npm ERR! kaputt')
      for (const secret of SECRETS) expect(written).not.toContain(secret)
    }
    expect(runs.runs(ENV)[0]?.output).toBe(MASKED)
    expect(store.memory(ENV).failures[0]?.output).toBe(MASKED)
  })

  it('alte Einträge im Klartext werden beim Lesen maskiert, auch für den Dialog', () => {
    const old = { ticket: TICKET, reason: 'prepare-failed', output: OUTPUT }
    const { runs, store } = stores({
      'autopilot-runs.json': { [ENV]: [{ ...old, start: 1, end: 1, result: 'prepare-failed' }] },
      'autopilot.json': { [ENV]: { memory: { streak: 1, failures: [{ ...old, at: 1 }] } } }
    })
    expect(runs.runs(ENV)[0]?.output).toBe(MASKED)
    const state = unknownState(store.config(ENV), store.memory(ENV), new Set())
    expect(state.stuck[0]?.failed?.output).toBe(MASKED)
  })

  it('ein Wurf beim Start: der Stand für die Oberfläche trägt die maskierte Meldung', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.start.mockRejectedValueOnce(new Error('API_KEY=geheim-1 falsch'))
    w.configure({ on: true })
    w.open()
    await settled()
    expect(w.published.at(-1)!.stuck[0]?.failed?.output).toBe('API_KEY=*** falsch')
  })

  it('maskiert vor dem Kürzen: Ein Schnitt mitten im Geheimnis lässt keinen Rest stehen', () => {
    const secret = 'g'.repeat(100)
    const result = prepared(`API_KEY=${secret}\n${'a'.repeat(63_950)}`)
    expect('output' in result && result.output).toBe(`API_KEY=***\n${'a'.repeat(63_950)}`)
  })

  it('ein Geheimnis über zwei Teilausgaben und an der Grenze des Puffers bleibt verborgen', () => {
    const split = ['API_KEY=geh', 'eim-1\n', 'kaputt'].reduce(gatheredOutput, '')
    expect(prepared(split)).toMatchObject({ output: 'API_KEY=***\nkaputt' })
    const long = Array.from({ length: 1_000 }, (_, at) => `API_KEY=geheim-${at}\n${'a'.repeat(990)}\n`)
    const gathered = long.reduce(gatheredOutput, '')
    expect(gathered.length).toBeLessThan(600_000)
    const result = prepared(gathered)
    const output = 'output' in result ? result.output : undefined
    expect(output).toHaveLength(64_000)
    expect(output).not.toContain('geheim')
  })
})
