import { appendFileSync, mkdirSync, mkdtempSync, renameSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import lines from '@fixtures/claude-data/usage.json'
import metricLines from '@fixtures/claude-data/metrics.json'
import forkLines from '@fixtures/claude-data/fork.json'
import { usageTranscripts } from '@src/main/adapters/claude-data/usage-reader'
import type { SessionId } from '@src/shared/brands'
import {
  environmentUsage,
  projectFolderName,
  type UsageScope,
  type UsageState
} from '@src/shared/claude-data/usage-session'
import { totalsBy } from '@src/shared/claude-data/usage-sums'

type Name = keyof typeof lines
const text = (...names: Name[]): string => names.map((name) => JSON.stringify(lines[name]) + '\n').join('')

const ORIGIN = '00000000-0000-4000-8000-000000000001'
const FORK = '00000000-0000-4000-8000-000000000002'
const WORKTREE = '00000000-0000-4000-8000-000000000003'

const root = mkdtempSync(join(tmpdir(), 'minimap-usage-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

let count = 0
/** Ein eigener `projects/`-Ordner je Test, mit dem Ordner der Umgebung und dem eines Worktrees. */
function setup() {
  const projects = join(root, String(count++), 'projects')
  const scope: UsageScope = {
    environment: '/work/demo',
    worktrees: ['/work/demo/.claude/worktrees/x'],
    platform: 'posix',
    timeZone: 'Europe/Berlin'
  }
  const main = join(projects, projectFolderName(scope.environment))
  const worktree = join(projects, projectFolderName(scope.worktrees[0]!))
  for (const folder of [main, worktree]) mkdirSync(folder, { recursive: true })
  const write = (folder: string, name: string, content: string): string => {
    const file = join(folder, name)
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(file, content)
    return file
  }
  return { projects, scope, main, worktree, write }
}

/** Liest nur das erste Konto, dessen Ordner über `projects/` liegt. */
const readUsage = (projects: string, scope: UsageScope, previous?: UsageState) =>
  usageTranscripts(() => join(projects, '..')).read(scope, previous)

const answers = (state: Awaited<ReturnType<typeof readUsage>>, scope: UsageScope, id: string) =>
  totalsBy(environmentUsage(state, scope).find((usage) => usage.sessionId === id)?.buckets ?? {}, () => 'alle')['alle']
    ?.answers ?? 0

describe('Verbrauch der Umgebung aus den Transkripten', () => {
  it('liest Session und Subagenten, auch aus Worktrees, und lässt Verdichtungen und fremde Ordner aus', async () => {
    const { projects, scope, main, worktree, write } = setup()
    write(main, `${ORIGIN}.jsonl`, text('user', 'thinking', 'toolUse', 'costState'))
    write(main, `${ORIGIN}/subagents/agent-a1b2c3.jsonl`, text('subagent'))
    write(main, `${ORIGIN}/subagents/agent-a1b2c3.meta.json`, '{}')
    write(main, `${ORIGIN}/subagents/model-calls/calls.jsonl.record`, text('nextDay'))
    write(worktree, `${WORKTREE}.jsonl`, text('worktreeState', 'worktreeAnswer'))
    write(join(projects, '-anderswo'), `${FORK}.jsonl`, text('forkOwn'))
    const state = await readUsage(projects, scope)
    expect(Object.keys(state.sessions).sort()).toEqual([ORIGIN, WORKTREE])
    expect(Object.keys(state.sessions[ORIGIN]!.subagents)).toEqual(['a1b2c3'])
    expect(answers(state, scope, ORIGIN)).toBe(2)
    expect(answers(state, scope, WORKTREE)).toBe(1)
  })

  it('liest keine Nachbarordner mit gleichem Anfang, aber Worktrees von Claude Code im Ordner auch ohne Eintrag', async () => {
    const { projects, scope, main, write } = setup()
    write(main, `${ORIGIN}.jsonl`, text('thinking'))
    write(join(projects, projectFolderName('/work/demo2')), `${FORK}.jsonl`, text('forkOwn'))
    write(
      join(projects, projectFolderName('/work/demo-old')),
      '00000000-0000-4000-8000-000000000004.jsonl',
      text('nextDay')
    )
    // Ein entfernter Worktree aus `.claude/worktrees/`, den Git nicht mehr nennt.
    write(
      join(projects, projectFolderName('/work/demo/.claude/worktrees/weg')),
      `${WORKTREE}.jsonl`,
      text('worktreeAnswer')
    )
    const state = await readUsage(projects, scope)
    expect(Object.keys(state.sessions).sort()).toEqual([ORIGIN, WORKTREE])
  })

  it('findet die Ordner unter Windows und macOS ohne Groß und klein', async () => {
    const { projects, scope, write } = setup()
    write(join(projects, projectFolderName('/Work/Demo')), `${ORIGIN}.jsonl`, text('thinking'))
    expect(Object.keys((await readUsage(projects, { ...scope, platform: 'win32' })).sessions)).toEqual([ORIGIN])
  })

  // Nur auf einem Dateisystem mit Groß und klein: unter macOS und Windows landet `-Work-Demo` im schon
  // angelegten Ordner der Umgebung, und dann findet ihn auch posix.
  it.skipIf(process.platform === 'win32' || process.platform === 'darwin')(
    'unterscheidet unter posix Groß und klein',
    async () => {
      const { projects, scope, write } = setup()
      write(join(projects, projectFolderName('/Work/Demo')), `${ORIGIN}.jsonl`, text('thinking'))
      expect(Object.keys((await readUsage(projects, scope)).sessions)).toEqual([])
    }
  )

  it('liest ab der letzten Stelle weiter und zählt eine halbe Zeile erst, wenn sie ganz ist', async () => {
    const { projects, scope, main, write } = setup()
    const file = write(main, `${ORIGIN}.jsonl`, text('thinking'))
    const first = await readUsage(projects, scope)
    const half = JSON.stringify(lines.nextDay)
    appendFileSync(file, text('toolUse') + half.slice(0, 40))
    const second = await readUsage(projects, scope, first)
    expect(answers(second, scope, ORIGIN)).toBe(1)
    appendFileSync(file, half.slice(40) + '\n')
    const third = await readUsage(projects, scope, second)
    expect(answers(third, scope, ORIGIN)).toBe(2)
    expect(third.sessions[ORIGIN]!.main!.mark.offset).toBe(text('thinking', 'toolUse', 'nextDay').length)
    // Der alte Stand bleibt, wie er war.
    expect(answers(first, scope, ORIGIN)).toBe(1)
  })

  it('übernimmt eine `cost-state`, die erst später erscheint', async () => {
    const { projects, scope, main, write } = setup()
    const file = write(main, `${ORIGIN}.jsonl`, text('user', 'thinking'))
    const running = await readUsage(projects, scope)
    expect(environmentUsage(running, scope)[0]!.reported).toEqual({ kind: 'missing' })
    appendFileSync(file, text('route', 'costState'))
    const ended = environmentUsage(await readUsage(projects, scope, running), scope)[0]!
    expect(ended).toMatchObject({ reported: { kind: 'own' }, runtime: { source: 'reported' } })
  })

  it('liest ein gekürztes, ersetztes oder neu geschriebenes Transkript ganz neu, ohne doppelt zu zählen', async () => {
    const { projects, scope, main, write } = setup()
    const file = write(main, `${ORIGIN}.jsonl`, text('thinking', 'nextDay'))
    let state = await readUsage(projects, scope)
    writeFileSync(file, text('thinking'))
    state = await readUsage(projects, scope, state)
    expect(answers(state, scope, ORIGIN)).toBe(1)
    // Ersetzt: eine neue Datei an derselben Stelle.
    write(main, 'neu.tmp', text('thinking', 'fallback'))
    renameSync(join(main, 'neu.tmp'), file)
    state = await readUsage(projects, scope, state)
    expect(state.sessions[ORIGIN]!.main!.usage.messageIds).toEqual(['msg_eins', 'msg_drei'])
    // An Ort und Stelle neu geschrieben und dabei länger geworden.
    writeFileSync(file, text('nextDay', 'fallback', 'thinking'))
    state = await readUsage(projects, scope, state)
    expect(state.sessions[ORIGIN]!.main!.usage.messageIds).toEqual(['msg_zwei', 'msg_drei', 'msg_eins'])
  })

  it('führt eine Session nach ID weiter, wenn ihr Transkript in den Ordner eines Worktrees umzieht', async () => {
    const { projects, scope, main, worktree, write } = setup()
    const file = write(main, `${ORIGIN}.jsonl`, text('thinking'))
    const before = await readUsage(projects, scope)
    const moved = join(worktree, `${ORIGIN}.jsonl`)
    renameSync(file, moved)
    appendFileSync(moved, text('nextDay'))
    const after = await readUsage(projects, scope, before)
    expect(after.sessions[ORIGIN]!.main!.mark.path).toBe(moved)
    expect(answers(after, scope, ORIGIN)).toBe(2)
  })

  it('behält die Summen eines verschwundenen Transkripts und liest weiter, wenn es wieder da ist', async () => {
    const { projects, scope, main, write } = setup()
    const file = write(main, `${ORIGIN}.jsonl`, text('thinking'))
    const before = await readUsage(projects, scope)
    renameSync(file, join(root, `${count}-versteckt`))
    const gone = await readUsage(projects, scope, before)
    expect(gone.sessions[ORIGIN]).toMatchObject({ missing: true })
    expect(answers(gone, scope, ORIGIN)).toBe(1)
    renameSync(join(root, `${count}-versteckt`), file)
    const back = await readUsage(projects, scope, gone)
    expect(back.sessions[ORIGIN]).toMatchObject({ missing: false })
    expect(answers(back, scope, ORIGIN)).toBe(1)
  })

  it('zählt die kopierten Antworten einer Abzweigung nur beim Ursprung und zieht dessen Kosten ab', async () => {
    const { projects, scope, main, write } = setup()
    write(main, `${ORIGIN}.jsonl`, text('user', 'nextDay', 'costState'))
    write(main, `${FORK}.jsonl`, text('forkStart', 'forkCopy', 'forkOwn', 'forkCostState'))
    const state = await readUsage(projects, scope)
    expect(answers(state, scope, ORIGIN)).toBe(1)
    expect(answers(state, scope, FORK)).toBe(1)
    const fork = environmentUsage(state, scope).find((usage) => usage.sessionId === FORK)
    expect(fork?.reported.kind).toBe('without-origin')
  })

  it('liest eine Abzweigung, deren eigene Antwort noch fehlt, später ab den zurückgehaltenen Zeilen weiter', async () => {
    const { projects, scope, main, write } = setup()
    const jsonl = (lines: readonly unknown[]) => lines.map((line) => JSON.stringify(line) + '\n').join('')
    const origin = '00000000-0000-4000-8000-0000000000f1'
    const fork = '00000000-0000-4000-8000-0000000000f2'
    const ownAnswer = forkLines.fork.findIndex((line) => line.timestamp === '2026-12-19T10:00:02.000Z')
    write(main, `${origin}.jsonl`, jsonl(forkLines.origin))
    const file = write(main, `${fork}.jsonl`, jsonl(forkLines.fork.slice(0, ownAnswer)))
    const first = await readUsage(projects, scope)
    expect(first.sessions[fork]!.main!.mark.offset).toBeLessThan(first.sessions[fork]!.main!.mark.size)
    expect(first.sessions[fork]!.main!.usage.metrics.prompts).toBe(0)
    appendFileSync(file, jsonl(forkLines.fork.slice(ownAnswer)))
    const usage = environmentUsage(await readUsage(projects, scope, first), scope)
    const own = usage.find((session) => session.sessionId === fork)!
    expect(own.metrics).toMatchObject({ prompts: 1, turns: 1, failedTools: {} })
    expect(own.startedAt).toBe('2026-12-19T10:00:01.000Z')
    expect(answers(await readUsage(projects, scope, first), scope, fork)).toBe(1)
    expect(usage.find((session) => session.sessionId === origin)!.metrics).toMatchObject({ prompts: 2, turns: 2 })
  })

  it('liest den Typ eines Subagenten aus `meta.json`, auch wenn die Datei erst später erscheint', async () => {
    const { projects, scope, main, write } = setup()
    const edit = [metricLines.subagentUse, metricLines.subagentOk].map((line) => JSON.stringify(line) + '\n').join('')
    write(main, `${ORIGIN}.jsonl`, text('user'))
    write(main, `${ORIGIN}/subagents/agent-a1.jsonl`, edit)
    write(main, `${ORIGIN}/subagents/agent-a1.meta.json`, metricLines.metaExplore)
    const agent = `${ORIGIN}/subagents/agent-b2.jsonl`
    write(main, agent, text('subagent'))
    const first = await readUsage(projects, scope)
    expect(first.sessions[ORIGIN]!.subagents['a1']!.meta).toEqual({ agentType: 'Explore' })
    expect(first.sessions[ORIGIN]!.subagents['b2']!.meta).toBeUndefined()
    write(main, agent.replace('.jsonl', '.meta.json'), metricLines.metaWithoutType)
    const usage = environmentUsage(await readUsage(projects, scope, first), scope)[0]!
    expect(usage.metrics).toMatchObject({ subagents: 2, subagentTypes: { Explore: 1, unknown: 1 } })
    expect(usage.metrics.changedFiles).toEqual(['src/a.ts'])
  })

  it('behält den Stand, wenn `projects/` nicht lesbar ist, und liest über den Port', async () => {
    const { projects, scope, main, write } = setup()
    write(main, `${ORIGIN}.jsonl`, text('thinking'))
    const state = await usageTranscripts(() => join(projects, '..')).read(scope)
    expect(await usageTranscripts(() => join(projects, 'fehlt')).read(scope, state)).toBe(state)
  })

  it('liest die Ordner weiterer Konten mit und hält gleiche IDs auseinander (mehrere-konten/03)', async () => {
    const first = setup()
    const second = setup()
    first.write(first.main, `${ORIGIN}.jsonl`, text('thinking'))
    second.write(second.main, `${ORIGIN}.jsonl`, text('thinking', 'nextDay'))
    second.write(second.worktree, `${WORKTREE}.jsonl`, text('worktreeState', 'worktreeAnswer'))
    const alias = `0a0b0c0d-${ORIGIN}`
    const folders = [
      { folder: join(first.projects, '..'), localId: (id: SessionId) => id },
      {
        folder: join(second.projects, '..'),
        localId: (id: SessionId) => (id === ORIGIN ? (alias as SessionId) : id)
      }
    ]
    const reader = usageTranscripts(
      () => join(first.projects, '..'),
      async () => folders
    )
    const state = await reader.read(first.scope)
    expect(
      environmentUsage(state, first.scope)
        .map(({ sessionId }) => sessionId)
        .toSorted()
    ).toEqual([ORIGIN, WORKTREE, alias].toSorted())
    expect(answers(state, first.scope, ORIGIN)).toBe(1)
    // Die kopierte Antwort zählt nur einmal, bei der Session, aus der sie stammt.
    expect(answers(state, first.scope, alias)).toBe(1)

    // In einen schweigenden Ordner sieht es nicht hinein; sein Stand bleibt.
    second.write(second.main, `${ORIGIN}.jsonl`, text('thinking'))
    const quiet = folders.map((one, at) => (at ? { ...one, silent: true as const } : one))
    const kept = await usageTranscripts(
      () => join(first.projects, '..'),
      async () => quiet
    ).read(first.scope, state)
    expect(answers(kept, first.scope, alias)).toBe(answers(state, first.scope, alias))
    // Ein nicht lesbarer Ordner behält seinen Stand, die übrigen lesen weiter.
    rmSync(second.projects, { recursive: true })
    first.write(first.main, `${ORIGIN}.jsonl`, text('thinking', 'fallback'))
    const later = await reader.read(first.scope, state)
    expect(answers(later, first.scope, ORIGIN)).toBe(2)
    expect(answers(later, first.scope, alias)).toBe(1)
  })
})

describe('Freigegebene Einzelansicht der Werkzeuge', () => {
  const jsonl = (...lines: unknown[]) => lines.map((line) => JSON.stringify(line) + '\n').join('')
  const at = Date.parse(metricLines.editUse.timestamp)

  it('liest nur die eigenen Werkzeugblöcke der Abzweigung und zählt Subagenten bei ihrer Session', async () => {
    const { projects, main, write, scope } = setup()
    const { forkStart, forkCopiedUse, forkCopiedResult, forkUse, forkOk, subagentUse, subagentOk } = metricLines
    write(main, FORK + '.jsonl', jsonl(forkStart, forkCopiedUse, forkCopiedResult, forkUse, forkUse, forkOk))
    write(main, FORK + '/subagents/agent-a.jsonl', jsonl(subagentUse, subagentOk))
    const reader = usageTranscripts(() => join(projects, '..'))
    const calls = await reader.toolDetails!(scope, at)
    expect(calls).toHaveLength(2)
    expect(calls).toContainEqual({
      id: 'toolu_f1',
      name: 'Write',
      sessionId: FORK,
      at,
      provider: 'claude',
      source: 'transcript',
      turn: 'msg_f1',
      model: 'claude-opus-5-5',
      endedAt: at,
      status: 'succeeded',
      input: { file_path: '/work/demo/src/f.ts', content: 'x' },
      result: 'x'
    })
    expect(calls).toContainEqual(
      expect.objectContaining({
        id: 'toolu_s1',
        sessionId: FORK,
        name: 'Edit',
        actor: FORK + '/a',
        source: 'transcript'
      })
    )
    expect(await reader.toolDetails!(scope, at + 1)).toEqual([])
  })

  it('beachtet Konten und Arbeitsordner, ordnet Fehler über IDs zu und übergeht nebenstehenden Text', async () => {
    const { projects, main, write, scope } = setup()
    const quiet = setup()
    quiet.write(quiet.main, FORK + '.jsonl', jsonl(metricLines.forkUse))
    write(main, WORKTREE + '.jsonl', jsonl({ ...metricLines.editUse, cwd: '/fremd' }))
    const alias = ('0a0b0c0d-' + ORIGIN) as SessionId
    const call = { type: 'tool_use', id: 'op', name: 'mcp__minimap__call-operation', input: { operation: 'view.show' } }
    const other = { type: 'text', text: 'privat' }
    const input = {
      ...metricLines.editUse,
      message: { id: 'kein gültiger Turn', model: 'claude-geheim', content: [call, other, { ...call, id: 'offen' }] }
    }
    const result = { type: 'tool_result', tool_use_id: 'op', content: 'Fehler', is_error: true }
    const file = write(main, ORIGIN + '.jsonl', jsonl(input, { type: 'user', message: { content: [other, result] } }))
    appendFileSync(file, JSON.stringify(metricLines.editUse))
    const reader = usageTranscripts(
      () => join(projects, '..'),
      async () => [
        { folder: join(projects, '..'), localId: () => alias },
        { folder: join(quiet.projects, '..'), localId: (id: SessionId) => id, silent: true }
      ]
    )
    const calls = await reader.toolDetails!(scope, at)
    const common = {
      sessionId: alias,
      at,
      provider: 'claude',
      source: 'transcript',
      name: 'mcp__minimap__view_show',
      wireName: call.name,
      input: call.input
    }
    expect(calls).toEqual([
      { ...common, id: 'offen', status: 'open' },
      { ...common, id: 'op', result: 'Fehler', status: 'failed' }
    ])
    expect(JSON.stringify(await reader.read(scope))).not.toMatch(/privat|view\.show|Fehler/)
  })

  it('unterscheidet gemeldete und beobachtete Zeiten im selben Turn ohne die Zeit der Zeile zu verteilen', async () => {
    const { projects, main, write, scope } = setup()
    const ids = ['z', 'a', 'b']
    const input = {
      ...metricLines.editUse,
      message: {
        id: 'msg_parallel',
        model: 'claude-sonnet-4-5-20250929',
        content: ids.map((id) => ({ type: 'tool_use', name: 'Read', id }))
      }
    }
    const result = (id: string) => ({ type: 'tool_result', tool_use_id: id, is_error: false })
    const output = { type: 'user', timestamp: new Date(at + 500).toISOString(), toolUseResult: { durationMs: 37 } }
    write(
      main,
      ORIGIN + '.jsonl',
      jsonl(
        input,
        { ...output, message: { content: [result('z'), { ...result('a'), durationMs: 11 }] } },
        { ...output, message: { content: [result('b')] } }
      )
    )
    const reader = usageTranscripts(() => join(projects, '..'))
    const calls = await reader.toolDetails!(scope, at)
    const common = { endedAt: at + 500, turn: 'msg_parallel', model: 'claude-sonnet-4-5' }
    expect(calls).toMatchObject([
      { ...common, id: 'a', durationMs: 11, durationSource: 'reported' },
      { ...common, id: 'b', durationMs: 37, durationSource: 'reported' },
      { ...common, id: 'z', durationMs: 500, durationSource: 'observed' }
    ])
    const daily = environmentUsage(await reader.read(scope), scope)[0]!.toolStats
    expect(daily).toMatchObject([{ name: 'Read', timed: 3, durationMs: 548 }])
  })

  it('ordnet gleiche Änderungszeiten vor dem Abgleich doppelter Nachrichten nach der Dateikennung', async () => {
    const { projects, main, write, scope } = setup()
    const content = jsonl(metricLines.editUse, metricLines.editOk)
    const stamp = new Date(at)
    for (const name of [ORIGIN + '/subagents/agent-z.jsonl', ORIGIN + '.jsonl']) {
      const file = write(main, name, content)
      utimesSync(file, stamp, stamp)
    }
    const reader = usageTranscripts(() => join(projects, '..'))
    const calls = await reader.toolDetails!(scope, at)
    expect(calls).toHaveLength(1)
    expect(calls[0]?.actor).toBeUndefined()
  })

  it('ordnet Subagenten über die Startaktion zu und gibt den Verbrauch der Nachricht ohne Inhalte weiter', async () => {
    const { projects, main, write, scope } = setup()
    const message = {
      id: 'msg',
      usage: { input_tokens: 7, output_tokens: 2 },
      content: [{ type: 'tool_use', id: 'launch', name: 'Agent', input: 'privat' }]
    }
    const result = {
      type: 'user',
      toolUseResult: { agentId: 'a' },
      message: { content: [{ type: 'tool_result', tool_use_id: 'launch', content: 'privat', is_error: false }] }
    }
    write(main, FORK + '.jsonl', jsonl({ ...metricLines.forkUse, message }, result))
    write(main, FORK + '/subagents/agent-a.jsonl', jsonl(metricLines.subagentUse))
    const reader = usageTranscripts(() => join(projects, '..'))
    const calls = await reader.toolDetails!(scope, at, 'technical')
    expect(calls).toContainEqual(
      expect.objectContaining({
        actor: FORK,
        task: 'launch',
        usage: expect.objectContaining({ scope: 'message', input: 7, output: 2 })
      })
    )
    expect(calls).toContainEqual(expect.objectContaining({ actor: FORK + '/a', parent: FORK, task: 'launch' }))
    expect(JSON.stringify(calls)).not.toMatch(/privat|"input":"|"result":/)
  })

  it('behält die jüngsten 500 Aufrufe aus dem Ende eines großen Transkripts', async () => {
    const { projects, main, write, scope } = setup()
    const calls = Array.from({ length: 501 }, (_, index) => ({
      type: 'assistant',
      cwd: scope.environment,
      timestamp: new Date(at + index).toISOString(),
      message: { content: [{ type: 'tool_use', name: 'Read', id: 'op' + index }] }
    }))
    write(main, ORIGIN + '.jsonl', jsonl(metricLines.editUse, 'x'.repeat(4 * 1024 * 1024), ...calls))
    const reader = usageTranscripts(() => join(projects, '..'))
    const found = await reader.toolDetails!(scope, at)
    expect(found).toHaveLength(500)
    expect(await reader.toolDetails!(scope, at, 'technical')).toHaveLength(501)
    expect(found[0]?.id).toBe('op500')
    expect(found.at(-1)?.id).toBe('op1')
  })
})
