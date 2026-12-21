/**
 * Aufzeichnung der Aufrufe von Claude nativ (cli-aufrufe/02): Argument für Argument der Stand nach der Arbeit an
 * `claudeSafeMode`, aufgezeichnet vor der Migration auf den Startdienst unter `fixtures/cli-aufrufe/<weg>/<fall>.json`.
 * Den Wortlaut des Prompts prüft das Prompt-Modul (cli-aufrufe/16); hier steht er als undurchsichtiger Wert `<prompt>`.
 * Neu geschrieben wird nur mit `UPDATE_GOLDEN=1`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { parse } from 'valibot'
import { printArgs } from '@src/main/adapters/claude-native/request'
import { nativeStart } from '@src/shared/sessions/native-provider'

const ROOT = join(import.meta.dirname, '../../../../fixtures/cli-aufrufe')
const sessionId = '8205d849-41ed-46ae-b51c-d64d21359215'
const config = { cwd: '/projekt', model: 'default', effort: null, profile: 'read-only' }
const server = { command: '/opt/Minimap/minimap', args: ['--minimap-mcp-server=minimap', '--user-data-dir=/d/server'] }

interface Case {
  config?: object
  resume?: boolean
  sealed?: boolean
  server?: boolean
  safeMode?: boolean
}

/** Fall → Eingabe; der Weg ergibt sich aus `sealed`. */
const cases: Record<string, Case> = {
  lesen: {},
  freigabe: { config: { profile: 'approval' } },
  'freigabe-shell': { config: { profile: 'approval', shell: true } },
  arbeitsordner: { config: { profile: 'workspace' } },
  voll: { config: { profile: 'bypass' } },
  'lesen-server': { server: true },
  'freigabe-server': { config: { profile: 'approval' }, server: true },
  'voll-server': { config: { profile: 'bypass' }, server: true },
  'lesen-abgesichert': { safeMode: true },
  'voll-abgesichert': { config: { profile: 'bypass' }, safeMode: true },
  'fortsetzen-modell-effort': { config: { model: 'haiku', effort: 'medium' }, resume: true },
  pruefung: { sealed: true },
  // Die Prüfung nimmt die Einstellung `claudeSafeMode` nicht und nie den Server `minimap`.
  'pruefung-server': { sealed: true, server: true }
}

function expectRecorded(name: string, value: unknown) {
  const file = join(ROOT, name + '.json')
  const bytes = JSON.stringify(value, null, 2) + '\n'
  if (process.env['UPDATE_GOLDEN'] === '1') {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, bytes)
  }
  expect(bytes, 'Aufzeichnung ' + name).toBe(readFileSync(file, 'utf8'))
}

it.each(Object.entries(cases))('Aufruf %s wie aufgezeichnet', (name, item) => {
  const start = parse(nativeStart, {
    sessionId,
    runId: 'lauf',
    config: { ...config, ...item.config },
    prompt: 'Text',
    references: []
  })
  const path = item.sealed ? 'claude.sealed-review' : 'claude.chat'
  const args = printArgs(start, item.resume ?? false, item.sealed, item.server ? server : undefined, item.safeMode)
  expectRecorded(path.replace('.', '-') + '/' + name, { path, args, stdin: '<prompt>' })
})
