// agenten-zugriff/33: Starts mit demselben Profil fordern die Einzelinstanz nacheinander an, auch über Prozesse hinweg.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { startTurn } from '@src/main/adapters/app-data/start-turn'

let folder: string
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'minimap-start-'))
})
afterEach(() => rmSync(folder, { recursive: true, force: true, maxRetries: 5 }))

it('wartet, bis der andere Prozess fertig ist, und gibt die Antwort weiter', async () => {
  const file = join(folder, 'neu', 'start.lock')
  startTurn(file, () => undefined)
  // Ein eigener Prozess ist 400 ms lang dran und nennt den Augenblick, in dem er fertig ist.
  const other = spawn(process.execPath, [
    '-e',
    `const { DatabaseSync } = require('node:sqlite')
     const db = new DatabaseSync(process.argv[1]); db.exec('BEGIN IMMEDIATE')
     console.log('dran'); setTimeout(() => { console.log(Date.now()); db.close() }, 400)`,
    file
  ])
  let said = ''
  other.stdout.on('data', (chunk) => (said += String(chunk)))
  const exited = once(other, 'exit')
  await once(other.stdout, 'data')
  const mine = startTurn(file, () => Date.now())
  await exited
  expect(mine).toBeGreaterThanOrEqual(Number(said.split('\n')[1]))
})

it('hält sie nur während des Anforderns, auch wenn es wirft', () => {
  const file = join(folder, 'start.lock')
  expect(() =>
    startTurn(file, () => {
      throw new Error('kaputt')
    })
  ).toThrow('kaputt')
  expect(startTurn(file, () => 'frei')).toBe('frei')
})

it('geht die Sperre nicht, startet die App trotzdem', () => {
  writeFileSync(join(folder, 'datei'), '')
  expect(startTurn(join(folder, 'datei', 'start.lock'), () => 'gestartet')).toBe('gestartet')
})
