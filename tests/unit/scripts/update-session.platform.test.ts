import { execFileSync } from 'node:child_process'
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
