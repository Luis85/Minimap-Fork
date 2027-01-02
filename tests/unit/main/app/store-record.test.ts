/** Lesen und Schreiben der App-Daten steht in der Aufzeichnung der Leistung (remote-control/381). */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { processLog } from '@src/main/diagnostics'
import { APP_FILES } from '@src/main/ports/app-data'

let folder: string
beforeEach(() => (folder = mkdtempSync(join(tmpdir(), 'app-data-leistung-'))))
afterEach(() => rmSync(folder, { recursive: true, force: true }))

it('nennt dort den Bestand, den der Prozess schreibt', () => {
  const { log, mainThread } = processLog(undefined, undefined, {}, false)
  expect(log.during).toBe(mainThread.during)
  const names: string[] = []
  const during = <T>(name: string, run: () => T): T => {
    names.push(name)
    return mainThread.during(name, run)
  }
  createAppData((file) => join(folder, file), { ...log, during }).setKey(APP_FILES.prices, 'a', 1)
  expect(names).toEqual(['store.prices.write'])
})
