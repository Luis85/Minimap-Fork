import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import type { Print } from '@src/main/adapters/claude-native/access'
import { adapter, request, line, init, result } from './isolated-protocol'

// Aufräumen nach der werkzeuglosen Review (verified-delivery/09): ein Rest im Ordner verwirft das Ergebnis nicht.

const fs = vi.hoisted(() => ({ fail: false }))
vi.mock('node:fs/promises', async (original) => {
  const actual = await original<typeof import('node:fs/promises')>()
  return {
    ...actual,
    rm: async (...args: Parameters<typeof actual.rm>) => {
      if (fs.fail) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' })
      return actual.rm(...args)
    }
  }
})

function review(turn: Print) {
  return () => adapter(turn)(request())
}

const answer: Print = async (_args, options, stdout) => {
  await options.beforeInput?.(1, Promise.resolve())
  await writeFile(join(options.cwd!, 'rest.json'), '{}')
  stdout(line(init) + line(result))
  return { exitCode: 0, stderr: '' }
}

it('liefert das Ergebnis auch, wenn der Prozess eine Datei im Ordner hinterlässt', async () => {
  fs.fail = false
  expect(await review(answer)()).toEqual({ value: 'Antwort' })
})

it('liefert das Ergebnis auch, wenn der Ordner gesperrt bleibt', async () => {
  fs.fail = true
  try {
    expect(await review(answer)()).toEqual({ value: 'Antwort' })
  } finally {
    fs.fail = false
  }
})
