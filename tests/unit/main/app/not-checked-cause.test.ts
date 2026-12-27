/** Die Ursache neben `not-checked` an der CLI (agenten-zugriff/68): in beiden Sprachen, an beiden Wegen, mit demselben Exitcode. */
import { EventEmitter } from 'node:events'
import { expect, it, vi } from 'vitest'
import { createAgentDoor } from '@src/main/agent-api'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import type { CoreLauncher } from '@src/main/ports/core-launcher'
import { coreEventLine, readCoreEvent } from '@src/shared/agent-api/core-events'
import { doorReplyOfAsked, doorStopRefused, doorStopRequest, stopCauseOf } from '@src/shared/agent-api/door-frames'
import { NOT_CHECKED_CAUSES, type NotCheckedCause } from '@src/shared/agent-api/own-commands'

const words: Record<'de' | 'en', Record<NotCheckedCause, string>> = {
  de: {
    'claude-not-started': 'Claude Code startet nicht',
    'claude-no-answer': 'Claude Code antwortet nicht',
    'claude-unreadable': 'Antwort von Claude Code nicht lesbar',
    'sessions-unknown': 'Sessions nicht feststellbar'
  },
  en: {
    'claude-not-started': 'Claude Code does not start',
    'claude-no-answer': 'Claude Code does not respond',
    'claude-unreadable': 'cannot read the answer from Claude Code',
    'sessions-unknown': 'cannot determine the sessions'
  }
}
const open = {
  de: 'nicht feststellbar, ob noch etwas läuft',
  en: 'cannot tell whether something is still running'
}
const both = (['de', 'en'] as const).flatMap((language) =>
  NOT_CHECKED_CAUSES.map((cause) => [language, cause] as const)
)

const run = (command: 'stop' | 'serve', language: string, reply: unknown, launch: CoreLauncher['launch'] = vi.fn()) => {
  const said: string[] = []
  const serve = {
    linuxRoot: false,
    launcher: { launch },
    door: { ask: async () => (reply === undefined ? ({ reason: 'app-not-running' } as const) : { reply }) },
    signals: new EventEmitter(),
    say: { out: () => {}, error: (text: string) => void said.push(text) }
  }
  const env = { MINIMAP_LANGUAGE: language }
  const door = { ask: vi.fn() }
  return {
    said,
    done: runMinimapCli({ argv: [command], env, cwd: '/', locale: 'de-DE', interactive: true, door, serve })
  }
}

it.each(both)('minimap stop, %s: %s', async (language, cause) => {
  const { done } = run('stop', language, doorStopRefused({ reason: 'not-checked', cause }))
  const stderr = `${open[language]}: ${words[language][cause]} (not-checked)\n`
  expect(await done).toEqual({ stdout: '', stderr, exitCode: 1 })
})

it.each(both)('Strg+C an minimap serve, %s: %s', async (language, cause) => {
  const { said, done } = run('serve', language, undefined, async (onLine) => {
    onLine(coreEventLine({ event: 'ready', server: 'on' }))
    onLine(coreEventLine({ event: 'busy', reason: 'not-checked', cause }))
    return { send: () => {}, kill: () => {}, ended: Promise.resolve({ code: 0, errors: '' }) }
  })
  expect((await done).exitCode).toBe(0)
  expect(said).toEqual([expect.stringContaining(`${open[language]} (${words[language][cause]}). `)])
})

it('die Tür reicht Grund und Ursache weiter, und ohne Ursache fehlt das Feld', async () => {
  const gate = {
    answer: vi.fn(),
    available: () => [],
    onAvailableChange: () => ({ dispose() {} }),
    instructions: vi.fn()
  }
  const asked = async (cause?: NotCheckedCause) =>
    createAgentDoor({
      gate: gate as never,
      callerOf: vi.fn(),
      stop: async () => ({ reason: 'not-checked', ...(cause && { cause }) })
    })(doorStopRequest())
  expect(await asked('claude-no-answer')).toMatchObject({ ok: false, reason: 'not-checked', cause: 'claude-no-answer' })
  expect(await asked()).not.toHaveProperty('cause')
})

it('eine unbekannte Ursache einer anderen Fassung ändert den Grund nicht', () => {
  const reply = { ...doorStopRefused({ reason: 'not-checked' }), cause: 'etwas-neues' }
  expect(stopCauseOf({ reply })).toBeUndefined()
  expect(doorReplyOfAsked({ reply })).toMatchObject({ ok: false, reason: 'not-checked' })
  const line = JSON.stringify({ event: 'busy', reason: 'not-checked', cause: 'etwas-neues' })
  expect(readCoreEvent(line)).toMatchObject({ event: 'busy', reason: 'not-checked' })
})
