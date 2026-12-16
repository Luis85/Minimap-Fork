// Logik gehört in TypeScript neben die Komponente (ADR 0010, technik/248): Nur dort prüft oxlint mit Typen vergessene
// Promises und `switch` ohne alle Fälle. In .vue meldet ESLint ein `switch` und ein Skript über 150 Zeilen; die
// Komponenten, die beim Einführen darüber lagen, stehen in `longScripts` und dürfen nur weniger werden.
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'
import { longScripts } from '../../eslint.config.js'
import { eslintWithoutTypes } from './ohne-typen'
import { probe } from './proben'

const eslint = eslintWithoutTypes()
const rules = ['components/no-switch', 'vue/max-lines-per-block']

async function findings(filePath: string, script: string): Promise<string[]> {
  const code = filePath.endsWith('.vue')
    ? `<script setup lang="ts">\n${script}\n</script>\n<template><span /></template>\n`
    : `${script}\n`
  const [result] = await eslint.lintText(code, { filePath })
  return (result?.messages ?? []).flatMap((message) =>
    message.ruleId !== null && rules.includes(message.ruleId) ? [message.ruleId] : []
  )
}

const decision =
  'export function word(kind: string): string {\n  switch (kind) {\n    default:\n      return kind\n  }\n}'
const lines = (count: number): string =>
  Array.from({ length: count }, (_, index) => `export const value${index} = ${index}`).join('\n')

describe('Logik neben der Komponente (technik/248)', { timeout: 60_000 }, () => {
  it('meldet ein switch in einer Komponente, nicht in einem Modul daneben', async () => {
    expect(await findings(probe.vue, decision)).toEqual(['components/no-switch'])
    expect(await findings(probe.renderer, decision)).toEqual([])
  })

  it('meldet ein Skript über 150 Zeilen, Leerzeilen zählen nicht', async () => {
    expect(await findings(probe.vue, lines(151))).toEqual(['vue/max-lines-per-block'])
    expect(await findings(probe.vue, `${lines(150)}\n\n\n`)).toEqual([])
  })

  it('nennt in longScripts nur Komponenten, die noch über 150 Zeilen liegen', async () => {
    // Ohne die Ausnahme: `eslintWithoutTypes` setzt eine eigene overrideConfig.
    const strict = new ESLint({
      cwd: process.cwd(),
      overrideConfig: {
        files: ['src/renderer/**/*.vue'],
        rules: { 'vue/max-lines-per-block': ['error', { script: 150, skipBlankLines: true }] }
      }
    })
    const results = await strict.lintFiles(longScripts)
    const shorter = results
      .filter((result) => !result.messages.some((message) => message.ruleId === 'vue/max-lines-per-block'))
      .map((result) => result.filePath)
    expect(shorter, 'Diese Einträge aus longScripts in eslint.config.js streichen').toEqual([])
  })
})
