import { expect, it } from 'vitest'
import type { OllamaModel } from '@src/shared/sessions/ollama'
import {
  contextInput,
  modelChoices,
  portInput,
  withContext,
  withFolderModel
} from '@src/renderer/src/settings/ollama-settings'

const model = (name: string, tools: boolean): OllamaModel => ({
  name,
  size: 1,
  tools,
  thinking: false,
  contextLength: null
})

it('Port und Kontext nur als ganze Zahl in den Grenzen', () => {
  expect(portInput('11500')).toBe(11500)
  expect(portInput(' 11500 ')).toBe(11500)
  expect(portInput('0')).toBeUndefined()
  expect(portInput('70000')).toBeUndefined()
  expect(portInput('1e4')).toBeUndefined()
  expect(portInput('')).toBeUndefined()
  expect(contextInput('16384')).toBe(16384)
  expect(contextInput('100')).toBeUndefined()
  expect(contextInput('2000000')).toBeUndefined()
  expect(contextInput('4096.5')).toBeUndefined()
})

it('Kontext je Modell: die Vorgabe 8192 steht nicht in der Einstellung', () => {
  expect(withContext({ a: 4096 }, 'b', 16384)).toEqual({ a: 4096, b: 16384 })
  expect(withContext({ a: 4096, b: 16384 }, 'b', 8192)).toEqual({ a: 4096 })
})

it('Standardmodell je Ordner: ohne Wahl fällt der Eintrag weg, die anderen Ordner bleiben', () => {
  expect(withFolderModel({ '/a': 'x' }, '/b', 'y')).toEqual({ '/a': 'x', '/b': 'y' })
  expect(withFolderModel({ '/a': 'x', '/b': 'y' }, '/b', null)).toEqual({ '/a': 'x' })
})

it('Wahl des Modells: die installierten mit Fähigkeit, dazu gewählte, die gerade fehlen', () => {
  const models = [model('qwen3:1.7b', true), model('gemma3:1b', false)]
  expect(modelChoices(models, ['gemma3:1b', 'alt:7b', null, 'alt:7b'])).toEqual([
    { name: 'qwen3:1.7b', tools: true },
    { name: 'gemma3:1b', tools: false },
    { name: 'alt:7b', tools: null }
  ])
})
