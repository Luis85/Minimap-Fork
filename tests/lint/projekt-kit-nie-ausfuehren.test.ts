// Minimap führt ein Projekt-Kit nie aus (geteilte-domaene/11, E94, ADR 0055): In einem fremden Klon ist `.minimap/kit.mjs`
// fremder Code. Unter `src/` nennen darum nur die Module hier die Datei, die Vorlage oder die Fassung davon, und keines
// von ihnen startet einen Prozess, ein Terminal oder lädt ein Modul zur Laufzeit.
//
// Grenzen: Die Regel liest Text. Ein Pfad, der aus einzelnen Teilen ohne `kit.mjs` entsteht, bleibt unerkannt. Startet ein
// Agent oder der Mensch die Datei im Terminal, ist das nicht Minimap.
import { describe, expect, it } from 'vitest'
import { sources } from './quellen'

/** Wer die Datei nennen darf, und wozu. */
const NAMED = [
  // Der Pfad der Vorlage im Ordner der App.
  'src/main/host/app-files.ts',
  // Der Diff davor und die Zeile in „Projekt einrichten“: nur der Name.
  'src/renderer/src/components/setup/SetupProjectKit.vue',
  'src/renderer/src/components/setup/SetupProjectKitDiff.vue',
  'src/renderer/src/setup/project-kit.ts',
  // Liest, schreibt und löscht sie als Text.
  'src/main/setup/project-kit.ts',
  // Die Beschreibung für Agenten.
  'src/shared/agent-api/operations/set-up-the-project-kit.ts',
  'src/shared/project-kit/head.ts'
]
/** Womit Code startet: Prozesse, Terminals, Arbeits-Threads, Laden zur Laufzeit. `HEAD.exec(` eines Regex zählt nicht. */
const STARTS =
  /child_process|worker_threads|node:vm|node:module|(?<![.\w])(?:spawn|execFile|exec|fork|createRequire|require|eval)\s*\(|\butilityProcess\b|\bimport\s*\(|cli-calls|ports\/(?:pty|terminal|process|programs|cli)|new (?:Worker|Function)\b/

/** Ohne Kommentare; ein Regex mit `/*` gibt es in diesen Modulen nicht. */
const codeOf = (text: string) => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
const namesKit = (text: string) => /kit\.mjs|\bKIT_FILE\b/.test(codeOf(text))

describe('Minimap führt ein Projekt-Kit nie aus (E94)', () => {
  it('nur die genannten Module kennen die Datei, jedes wird noch gebraucht', () => {
    const found = sources.filter(({ text }) => namesKit(text)).map(({ file }) => file)
    expect(found.toSorted()).toEqual(NAMED.toSorted())
  })

  it('keines davon startet etwas oder lädt Code zur Laufzeit', () => {
    const starting = sources.filter(({ file, text }) => NAMED.includes(file) && STARTS.test(codeOf(text)))
    expect(starting.map(({ file }) => file)).toEqual([])
  })

  it('erkennt die Wege, auf denen es doch geschähe', () => {
    for (const text of [
      "import { spawn } from 'node:child_process'",
      'await import(path)',
      'utilityProcess.fork(path)',
      "import type { Pty } from '../ports/pty'",
      'new Worker(path)',
      'const load = createRequire(path)'
    ])
      expect(STARTS.test(codeOf(text)), text).toBe(true)
    expect(namesKit("join(root, '.minimap', 'kit.mjs')")).toBe(true)
    expect(namesKit('/** `.minimap/kit.mjs` */ const a = 1 // kit.mjs')).toBe(false)
  })
})
