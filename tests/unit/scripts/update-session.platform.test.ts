import { execFileSync, spawnSync } from 'node:child_process'
import { expect, it } from 'vitest'
import { messages } from '@src/shared/i18n/current'
import { track } from '@src/shared/sessions/listed-activity'
import { readAgents } from '@src/shared/claude/claude-cli'

it.each([true, false])('hält die Session nur in der Updateprobe dauerhaft beschäftigt (busy=%s)', (busy) => {
  const options = { project: process.cwd(), breakTerminal: false, ...(busy && { busy }) }
  const generate = `import { fakeClaude } from './scripts/lib/smoke.mjs'; process.stdout.write(fakeClaude(${JSON.stringify(options)}))`
  const script = execFileSync(process.execPath, ['--input-type=module', '-e', generate], { encoding: 'utf8' })
  const output = execFileSync(process.execPath, ['-e', script, 'claude', 'agents', '--json'], { encoding: 'utf8' })
  const { agents } = readAgents(output, messages())
  const session = agents[0]
  if (!session) throw new Error('Die Testsession fehlt')
  const first = track(session, undefined, 0)
  expect(first.status).toBe(busy ? 'running' : undefined)
  expect(track(session, first, 6000).status).toBe(busy ? 'running' : 'free')
})

it('liest die MCP-Antwort nach einer leeren Windows-Zeile und verwirft ungültige Daten', () => {
  const script = `
    process.env.TEST_MINIMAP_SERVER = 'simuliert'
    const child = require('node:child_process')
    const spawn = child.spawn
    const server = "process.stdin.once('data', () => { console.log(process.argv[1]); process.stdin.once('data', () => process.exit(0)) })"
    child.spawn = () => spawn(process.execPath, ['-e', server, process.argv[3]])
    require('./tests/e2e/updates/claude-server.cjs')
  `
  const run = (reply: string) =>
    spawnSync(process.execPath, ['-e', script, 'claude', 'attach', reply], {
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: 5000
    })
  const response = JSON.stringify({ id: 1, result: { serverInfo: { name: 'minimap' } } })
  const valid = run('\r\n' + response)
  expect(valid.status).toBe(0)
  expect(valid.stdout).toContain('MCP verbunden')
  for (const prefix of ['\r\n\r\n', 'kein JSON\n']) {
    const invalid = run(prefix + response)
    expect(invalid.status).toBe(1)
    expect(invalid.stdout).not.toContain('MCP verbunden')
  }
})
