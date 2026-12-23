import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { projectLabels } from '@src/shared/pr-labels'

it('liest die Namen aus der Datei des Projekts', () => {
  expect(projectLabels(readFileSync('.minimap/pr-labels.json', 'utf8'))).toContain('ready-for-dev')
})

it.each(['', '{', '{"name":"x"}', '[{"color":"x"}]', '[{"name":7}]'])('nimmt aus %j keine Labels', (text) => {
  expect(projectLabels(text)).toEqual([])
})
