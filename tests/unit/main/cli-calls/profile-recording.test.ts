/**
 * Aufzeichnung der Abbildung der Berechtigungsprofile (cli-aufrufe/28) je Weg und Modus, aufgezeichnet vor dem Umzug
 * der Abbildung in den Aufrufkatalog unter `fixtures/cli-aufrufe/<weg>/modus-<modus>.json` und seither damit
 * verglichen: `claude --bg` über Pipes und in der PTY mit jedem Modus des Dialogs, `agy -i` mit jedem Modus und die
 * Turn-Parameter von Codex je Profil, mit und ohne Shell. Chat, Agenten-Turn und `agy`-Turn je Profil stehen in den
 * Aufzeichnungen ihrer Wege. Neu geschrieben wird nur mit `UPDATE_GOLDEN=1`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { GEMINI_MODES } from '@src/shared/agent-provider'
import { newSessionArguments, terminalCall } from '@src/shared/claude/claude-cli'
import { antigravityTerminalInput, antigravityTerminalValues } from '@src/shared/cli-calls/antigravity'
import { codexTurnPolicy } from '@src/shared/cli-calls/codex'
import { composeCall } from '@src/shared/cli-calls/compose'
import { permissionModes } from '@src/shared/new-session'

const ROOT = join(import.meta.dirname, '../../../../fixtures/cli-aufrufe')

function expectRecorded(name: string, value: unknown) {
  const file = join(ROOT, name + '.json')
  const bytes = JSON.stringify(value, null, 2) + '\n'
  if (process.env['UPDATE_GOLDEN'] === '1') {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, bytes)
  }
  expect(bytes, 'Aufzeichnung ' + name).toBe(readFileSync(file, 'utf8'))
}

const start = { folder: '/projekt', prompt: 'Text' }

function args(path: string, call: ReturnType<typeof terminalCall>) {
  if ('reason' in call) return call
  const plan = composeCall(path, {}, call)
  return 'reason' in plan ? plan : plan.args
}

it.each(permissionModes)('claude --bg mit Modus %s wie aufgezeichnet', (permissionMode) => {
  expectRecorded('claude-background/modus-' + permissionMode, {
    args: newSessionArguments({ ...start, permissionMode })
  })
})

it.each(permissionModes)('claude --bg in der PTY mit Modus %s wie aufgezeichnet', (permissionMode) => {
  expectRecorded('claude-terminal/modus-' + permissionMode, {
    args: args('claude.terminal', terminalCall({ ...start, permissionMode }))
  })
})

it.each(GEMINI_MODES)('agy -i mit Modus %s wie aufgezeichnet', (mode) => {
  const input = antigravityTerminalInput('Text')
  if ('reason' in input) throw new Error(input.reason)
  expectRecorded('antigravity-terminal/modus-' + mode, {
    args: args('antigravity.terminal', { values: antigravityTerminalValues({ mode }), input })
  })
})

const codexProfiles = ['read-only', 'approval', 'workspace', 'bypass'] as const
it.each(codexProfiles.flatMap((profile) => [false, true].map((shell) => [profile, shell] as const)))(
  'Codex-Turn mit Profil %s, Shell %s wie aufgezeichnet',
  (profile, shell) => {
    const policy = codexTurnPolicy({ profile, cwd: 'C:\\repo' }, shell)
    // Die Datei trägt den neuen Namen des Profils (`bypass` heißt `full`, Q10).
    const name = profile === 'bypass' ? 'full' : profile
    expectRecorded('codex-chat/profil-' + name + (shell ? '-shell' : ''), JSON.stringify(policy))
  }
)
