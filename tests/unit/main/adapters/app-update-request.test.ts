import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { updateRequestFile } from '@src/main/adapters/app-update-request'

it('wartet, solange die Datei des Dienstes liegt; die Antwort löscht sie', () => {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-update-'))
  onTestFinished(() => rmSync(folder, { recursive: true }))
  const file = join(folder, 'vorgemerkt')
  const env = { MINIMAP_UPDATE_REQUEST: file, PATH: '/bin' }
  const request = updateRequestFile(file, env)
  // Kindprozesse erben die Vormerkung nicht.
  expect(env).toEqual({ PATH: '/bin' })
  expect(request.waiting()).toBe(false)
  writeFileSync(file, 'abc')
  expect(request.waiting()).toBe(true)
  request.accept()
  expect([request.waiting(), existsSync(file)]).toEqual([false, false])
  // Der Dienst kann schneller gewesen sein.
  expect(() => request.accept()).not.toThrow()
})
