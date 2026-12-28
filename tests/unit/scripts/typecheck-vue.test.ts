// Teile der Oberfläche (testarchitektur/111): `.vue`-Dateien prüft typecheck-part.mjs mit der Sprachanbindung von vue-tsc. Kein Fehler
// zwischen Komponenten verschiedener Teile und keiner bei globalen Typen darf dabei unbemerkt bleiben.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const repo = resolve(import.meta.dirname, '../../..')
const VIEWS = 'web-ansichten'
const DRAFTS = 'web-komponententests'

const component = (script: string, template = '<p />') =>
  `<script setup lang="ts">\n${script}\n</script>\n\n<template>\n  ${template}\n</template>\n`

/** Eine Komponente mit Pflicht-Prop, Ereignis und Slot. */
const card = component(
  `defineProps<{ title: string }>()\ndefineEmits<{ close: [why: string] }>()\ndefineSlots<{ default(props: { count: number }): unknown }>()`,
  '<slot :count="1" />'
)
const using = (tag: string) =>
  component(
    `import CardBox from '../../../../src/renderer/src/components/CardBox.vue'\nconst onClose = (why: string) => why.trim()`,
    tag
  )
const right = `<CardBox title="a" @close="onClose"><template #default="{ count }">{{ count.toFixed() }}</template></CardBox>`

describe('typecheck-part.mjs mit .vue', () => {
  let root = ''
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  const check = (id: string, ...args: string[]) => {
    const script = join(repo, 'scripts/quality/typecheck-part.mjs')
    const run = spawnSync(process.execPath, [script, id, '-p', 'tsconfig.json', '--noEmit', ...args], {
      cwd: root,
      encoding: 'utf8'
    })
    const errors = [...run.stdout.matchAll(/^(\S+)\((\d+),\d+\): error TS(\d+)/gm)].map(
      (m) => `${m[1]}:${m[2]} ${m[3]}`
    )
    return { code: run.status, errors, out: run.stdout + run.stderr }
  }
  const draft = '.scratch/a/prototype/b/Draft.vue'

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'minimap-vue-teile-'))
    symlinkSync(join(repo, 'node_modules'), join(root, 'node_modules'), 'junction')
    const compilerOptions = {
      target: 'ES2023',
      module: 'ESNext',
      moduleResolution: 'bundler',
      lib: ['ES2023', 'DOM'],
      strict: true,
      skipLibCheck: true,
      types: []
    }
    const include = ['src', 'tests', '.scratch/*/prototype'].flatMap((folder) => [
      `${folder}/**/*.ts`,
      `${folder}/**/*.vue`
    ])
    write('tsconfig.json', JSON.stringify({ compilerOptions, include }))
    write('tests/web/package-types.d.ts', `import 'vue'\n`)
    write('src/renderer/src/components/CardBox.vue', card)
    write(draft, using(right))
  })
  afterEach(() => {
    // Erst der Verweis, nie sein Ziel.
    unlinkSync(join(root, 'node_modules'))
    rmSync(root, { recursive: true, force: true })
  })

  it('besteht, wenn alles stimmt, und findet auch eine .vue, die niemand importiert', () => {
    expect([VIEWS, DRAFTS].map((id) => check(id))).toMatchObject([
      { code: 0, out: '' },
      { code: 0, out: '' }
    ])
    write('src/renderer/src/Lonely.vue', component(`const a: number = 'x'`, '<p>{{ a.missing }}</p>'))
    expect(check(VIEWS).errors).toEqual(['src/renderer/src/Lonely.vue:2 2322', 'src/renderer/src/Lonely.vue:6 2339'])
    expect(check(DRAFTS).code).toBe(0)
  })

  it.each([
    ['ein falsches Prop', right.replace('title="a"', ':title="1"'), '2322'],
    ['ein fehlendes Prop', right.replace('title="a" ', ''), '2345'],
    ['ein Ereignis mit falschem Wert', right.replace('onClose', '(n: number) => n'), '2322'],
    ['einen falschen Wert im Slot', right.replace('toFixed', 'trim'), '2339']
  ])('meldet %s an einer Komponente aus einem anderen Teil', (_case, tag, code) => {
    write(draft, using(tag))
    const { errors, code: exit } = check(DRAFTS)
    expect(exit).toBe(1)
    expect(errors).toContain(`${draft}:7 ${code}`)
    expect(check(VIEWS).code).toBe(0)
  })

  it('meldet zusammen genau das, was vue-tsc in einem Lauf meldet', () => {
    const faults = [
      right.replace('title="a"', ':title="1"'),
      right.replace('title="a" ', ''),
      right.replace('onClose', '(n: number) => n'),
      right.replace('toFixed', 'trim'),
      right.replace('#default', '#other'),
      right.replace('title="a"', 'title="a" :unknown="1"'),
      '<Unknown />'
    ]
    for (const [index, tag] of faults.entries()) write(draft.replace('Draft', `Fault${index}`), using(tag))
    write('src/renderer/src/Own.vue', component(`const a: number = 'x'`, '<p>{{ a.missing }}</p>'))
    write('tests/unit/shared/own.test.ts', `export const a: number = 'x'\n`)
    write(
      'tests/unit/renderer/src/own.test.ts',
      `import Own from '../../../../src/renderer/src/Own.vue'\nexport const own: string = Own\n`
    )
    const program = join(repo, 'node_modules/vue-tsc/bin/vue-tsc.js')
    const whole = spawnSync(process.execPath, [program, '--noEmit', '--pretty', 'false', '-p', 'tsconfig.json'], {
      cwd: root,
      encoding: 'utf8'
    })
    const lines = (out: string) => out.split('\n').filter((line) => line.includes(': error TS'))
    const parts = ['web-vertrag', VIEWS, DRAFTS, 'web-tests'].map((id) => lines(check(id).out))
    expect(parts.map((found) => found.length > 0)).toEqual([true, true, true, true])
    expect(parts.flat().sort()).toEqual(lines(whole.stdout).sort())
  })

  it('findet mit altem Stand den Fehler, den eine geänderte Komponente in einem anderen Teil auslöst', () => {
    const incremental = ['--incremental', '--tsBuildInfoFile', '.tsbuildinfo/teil.tsbuildinfo']
    expect(check(DRAFTS, ...incremental).code).toBe(0)
    write('src/renderer/src/components/CardBox.vue', card.replace('title: string', 'title: number'))
    expect(check(DRAFTS, ...incremental).errors).toEqual([`${draft}:7 2322`])
    expect(check(DRAFTS, ...incremental).errors).toEqual([`${draft}:7 2322`])
    write('src/renderer/src/components/CardBox.vue', card)
    expect(check(DRAFTS, ...incremental).code).toBe(0)
  })

  it('kennt globale Komponenten in jedem Teil und meldet einen Widerspruch', () => {
    const globals = (type: string) =>
      `export {}\ndeclare module 'vue' {\n  interface GlobalComponents {\n    GlobalBox: new () => { $props: { size: ${type} } }\n  }\n}\n`
    write('src/renderer/src/globals.d.ts', globals('number'))
    write(draft, component('', '<GlobalBox size="x" />'))
    write('src/renderer/src/Uses.vue', component('', '<GlobalBox size="x" />'))
    expect(check(DRAFTS).errors).toEqual([`${draft}:6 2322`])
    expect(check(VIEWS).errors).toEqual(['src/renderer/src/Uses.vue:6 2322'])
    // In einer .ts sähe nur ein Teil die Erweiterung.
    write('src/renderer/src/more.ts', globals('string'))
    expect(check(VIEWS).errors).toContain('src/renderer/src/more.ts:2 110110')
  })

  it('verlangt globale Typen auch aus einer .vue in einer .d.ts', () => {
    const text = `<script lang="ts">\ndeclare global {\n  interface X {\n    a: string\n  }\n}\nexport default {}\n</script>\n`
    write('src/renderer/src/Declares.vue', text)
    expect(check(VIEWS).errors).toContain('src/renderer/src/Declares.vue:1 110110')
  })

  it('meldet ein Paket mit globalen Typen, das nur ein Teil lädt', () => {
    write('src/renderer/src/store.ts', `import 'pinia'\n`)
    const { code, out } = check(VIEWS)
    expect(code).toBe(1)
    expect(out).toMatch(/pinia.* error TS110110: Dieses Paket bringt globale Typen mit/)
    write('tests/web/package-types.d.ts', `import 'vue'\nimport 'pinia'\n`)
    expect(check(VIEWS).code).toBe(0)
  })
})
