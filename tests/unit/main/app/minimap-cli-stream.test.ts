/**
 * Ein Strom in der CLI `minimap` (agenten-zugriff/38): zeilenweise sofort, Strg+C bestellt ab und endet mit Exitcode 0,
 * ebenso ein Leser, der geht (EPIPE). Tor, Tür und Ersatz der Verbindung wie im Betrieb; die Hilfe nennt den Strom.
 */
import { EventEmitter } from 'node:events'
import { resolve } from 'node:path'
import { Writable } from 'node:stream'
import { describe, expect, it, vi } from 'vitest'
import { callerScope, createAgentApiGate, createAgentDoor } from '@src/main/agent-api'
import { runMinimapCli, type MinimapCliRun } from '@src/main/app/minimap-cli'
import { processOutlet, type StreamOutlet } from '@src/main/app/minimap-cli-stream'
import type { AccessVerdict } from '@src/shared/agent-api/access'
import { AGENT_API_VERSION } from '@src/shared/agent-api/define-operation'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { counterStream } from '@tests/fakes/agent-stream'
import { codex, echo, follow } from '@tests/support/agent-api-example'

const operations = [echo, follow] as const

async function app() {
  const source = counterStream()
  let verdict: AccessVerdict = { ok: true, level: 'see' }
  const listeners = new Set<() => void>()
  const gate = createAgentApiGate({
    operations,
    handlers: {
      'demo.echo': { scope: callerScope, run: async ({ input }) => ({ ok: true, value: { said: input.text } }) },
      'demo.follow': { scope: callerScope, open: async () => source }
    },
    access: {
      check: () => verdict,
      peek: () => verdict,
      onChange(listener) {
        listeners.add(listener)
        return { dispose: () => void listeners.delete(listener) }
      }
    }
  })
  const door = memoryAgentDoor()
  await door.host.open(createAgentDoor({ gate, callerOf: () => codex }))
  const expire = () => {
    verdict = { reason: 'access-expired', askable: true }
    for (const listener of [...listeners]) listener()
  }
  return { door: door.client, source, expire }
}

/** Ein Aufruf des Programms, dessen Ausgabe und Signale der Test in der Hand hat. */
function cli(door: MinimapCliRun['door'], argv: string[], write?: StreamOutlet['write']) {
  const signals = new EventEmitter()
  const lines: string[] = []
  const outlet: StreamOutlet = {
    signals,
    leave() {},
    write:
      write ??
      (async (text) => {
        lines.push(text)
        return true
      })
  }
  const base = { argv, env: {}, cwd: resolve('/arbeit'), locale: 'de-DE', operations: [...operations], outlet }
  return { signals, lines, ended: runMinimapCli({ ...base, ...(door && { door }) }) }
}

const line = (result: object) => `${JSON.stringify({ apiVersion: AGENT_API_VERSION, ok: true, result })}\n`
const quiet = { stdout: '', stderr: '', exitCode: 0 }

describe('minimap mit einem Strom', () => {
  it('--json: jede Hülle sofort als eine Zeile; Strg+C bestellt ab, Exitcode 0', async () => {
    const { door, source } = await app()
    const { signals, lines, ended } = cli(door, ['demo', 'follow', '--json'])
    await vi.waitFor(() => expect(lines).toEqual([line({ seq: 0, snapshot: { count: 0 } })]))
    source.add(2)
    await vi.waitFor(() => expect(lines[1]).toBe(line({ seq: 1, change: { added: 2 } })))
    expect(source.subscribers()).toBe(1)
    signals.emit('SIGINT')
    expect(await ended).toEqual(quiet)
    await vi.waitFor(() => expect(source.subscribers()).toBe(0))
    expect(lines).toHaveLength(2)
    expect(signals.eventNames()).toEqual([])
  })

  it('ohne --json je Element der Wert', async () => {
    const { door } = await app()
    const { signals, lines, ended } = cli(door, ['demo', 'follow'])
    await vi.waitFor(() => expect(lines).toEqual(['{"seq":0,"snapshot":{"count":0}}\n']))
    signals.emit('SIGTERM')
    expect(await ended).toEqual(quiet)
  })

  it('endet die Erteilung, ist der Grund die letzte Ausgabe, mit dem Exitcode seiner Klasse', async () => {
    const first = await app()
    const json = cli(first.door, ['demo', 'follow', '--json'])
    await vi.waitFor(() => expect(json.lines).toHaveLength(1))
    first.expire()
    expect(await json.ended).toEqual({
      stdout: `{"apiVersion":"${AGENT_API_VERSION}","ok":false,"reason":"access-expired"}\n`,
      stderr: '',
      exitCode: 3
    })
    const second = await app()
    const text = cli(second.door, ['demo', 'follow'])
    await vi.waitFor(() => expect(text.lines).toHaveLength(1))
    second.expire()
    expect(await text.ended).toMatchObject({ stdout: '', stderr: expect.stringContaining('(access-expired)') })
  })

  it('liest niemand mehr, bestellt es ab und endet mit 0', async () => {
    const { door, source } = await app()
    const { ended } = cli(door, ['demo', 'follow', '--json'], async () => false)
    expect(await ended).toEqual(quiet)
    await vi.waitFor(() => expect(source.subscribers()).toBe(0))
  })

  it('ein hängender Leser hält Strg+C nicht auf, und bis er liest, holt es keine weitere Zeile', async () => {
    const { door, source } = await app()
    const write = vi.fn(() => new Promise<boolean>(() => {}))
    const { signals, ended } = cli(door, ['demo', 'follow', '--json'], write)
    await vi.waitFor(() => expect(write).toHaveBeenCalledOnce())
    source.add(1)
    source.add(1)
    await new Promise((later) => setTimeout(later, 5))
    expect(write).toHaveBeenCalledOnce()
    signals.emit('SIGINT')
    expect(await ended).toEqual(quiet)
  })

  it('ohne laufende App app-not-running, Exitcode 5; ohne Ausgang operation-failed', async () => {
    const { ended } = cli(memoryAgentDoor().client, ['demo', 'follow'])
    expect(await ended).toMatchObject({ stdout: '', exitCode: 5 })
    const { door } = await app()
    const none = { argv: ['demo', 'follow'], env: {}, cwd: resolve('/arbeit'), locale: 'de-DE', door }
    expect(await runMinimapCli({ ...none, operations: [...operations] })).toMatchObject({ exitCode: 1 })
  })

  it('die Hilfe nennt ihn in der Übersicht, aus der Liste der App, und beim Befehl die Zeilen je Element', async () => {
    const { door } = await app()
    expect((await cli(door, ['--help']).ended).stdout).toContain('demo follow  Follows a counter.')
    expect((await cli(door, ['demo', 'follow', '--help']).ended).stdout).toContain(
      '--json           Jedes Element als eine Zeile JSON, Ende mit Strg+C'
    )
    expect((await cli(door, ['demo', 'echo', '--help']).ended).stdout).toContain('Antwort als eine Zeile JSON')
  })
})

describe('Ausgang am Prozess', () => {
  it('meldet, was geschrieben ist, und einen geschlossenen Leser, ohne dass sein Ereignis das Programm beendet', async () => {
    const written: string[] = []
    let open = true
    const stdout = new Writable({
      write(chunk, _encoding, done) {
        if (open) written.push(String(chunk))
        done(open ? null : Object.assign(new Error('EPIPE'), { code: 'EPIPE' }))
      }
    })
    const outlet = processOutlet(stdout, new EventEmitter(), () => {})
    expect(await outlet.write('a\n')).toBe(true)
    open = false
    expect(await outlet.write('b\n')).toBe(false)
    expect(await outlet.write('c\n')).toBe(false)
    expect(written).toEqual(['a\n'])
    expect(stdout.listenerCount('error')).toBe(1)
  })

  it('nimmt Windows das blockierende Schreiben, das Node an stdout einsetzt, am Griff und am Strom', async () => {
    const ways: string[] = []
    const writes = (way: string) => (_chunk: unknown, _encoding: unknown, done: () => void) => {
      ways.push(way)
      done()
    }
    class Pipe extends Writable {
      override _write(...call: Parameters<ReturnType<typeof writes>>) {
        writes('frei')(...call)
      }
    }
    const setBlocking = vi.fn()
    const stdout = new Pipe()
    // So setzt es `lib/net.js`: eigene Felder vor denen der Klasse.
    Object.assign(stdout, { _handle: { setBlocking }, _write: writes('blockierend'), _writev: null })
    expect(await processOutlet(stdout, new EventEmitter(), () => {}).write('a\n')).toBe(true)
    expect(ways).toEqual(['frei'])
    expect(setBlocking).toHaveBeenCalledWith(false)
  })
})
