import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { updateRequestIn } from '@src/main/adapters/app-update-request'

it('wartet, solange die Datei des Dienstes liegt; die Antwort löscht sie', () => {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-update-'))
  onTestFinished(() => rmSync(folder, { recursive: true }))
  const file = join(folder, 'vorgemerkt')
  const env = { MINIMAP_UPDATE_FOLDER: folder, PATH: '/bin' }
  const request = updateRequestIn(folder, env)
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

it('sagt dem Dienst, ob die Handyseite antworten muss, und liest, was er zum Update sagt', () => {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-update-'))
  onTestFinished(() => rmSync(folder, { recursive: true }))
  const request = updateRequestIn(folder, {})
  request.phoneExpected(true)
  expect(existsSync(join(folder, 'handy'))).toBe(true)
  request.phoneExpected(false)
  expect(existsSync(join(folder, 'handy'))).toBe(false)
  expect(request.news()).toEqual({})
  const failed = { target: 'a'.repeat(40), running: 'b'.repeat(40) }
  writeFileSync(join(folder, 'zustand.json'), JSON.stringify({ failed, held: 'dependencies' }))
  expect(request.news()).toEqual({ failed, held: 'dependencies' })
  writeFileSync(join(folder, 'zustand.json'), '{"held":"unbekannt"}')
  expect(request.news()).toEqual({})
})
