import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { autopilotLocks } from '../../../../../src/main/adapters/app-data/autopilot-locks'

it('nur ein Wächter hält den Ordner, auch bei einer zweiten Verbindung oder anderer Schreibweise', () => {
  const root = mkdtempSync(join(tmpdir(), 'autopilot-'))
  const first = autopilotLocks(root),
    second = autopilotLocks(root)
  try {
    expect(first.acquire(root)).toBe(true)
    expect(first.acquire(root)).toBe(false)
    expect(second.busy(join(root, '.'))).toBe(true)
    expect(second.acquire(root)).toBe(false)
    expect(second.acquire(tmpdir())).toBe(true)
    first.release(root)
    expect(second.busy(root)).toBe(false)
    expect(second.acquire(root)).toBe(true)
  } finally {
    first.dispose()
    second.dispose()
    rmSync(root, { recursive: true })
  }
})
