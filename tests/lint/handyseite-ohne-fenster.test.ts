// Die Handyseite von Remote Control (remote-control/03) läuft im Browser des Handys, ohne `window.minimap`. Ihre eigenen
// Importe prüft die Zone `renderer-phone` in .fallowrc.jsonc. Hier die ganze Hülle: Auch was sie von der App mitnutzt
// (Komponenten, Composables, reine Module), zieht weder einen Store noch den Zugang des Fensters mit.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import ts from 'typescript'
import { expect, it } from 'vitest'

const ENTRY = 'src/renderer/src/phone/main.ts'
/** Stores, `app/` mit `window.minimap`, der Transport dahinter, Preload und Hauptprozess, dazu ihre Pakete. */
const FORBIDDEN =
  /^src\/((renderer\/src\/(stores|app)|preload|main)\/|shared\/contract\/(client|frames|frame-transport)\.ts$)/
const FORBIDDEN_PACKAGES = /^(pinia|electron)(\/|$)/

const isFile = (path: string): boolean => existsSync(path) && statSync(path).isFile()

function importsOf(file: string): string[] {
  const text = readFileSync(file, 'utf8')
  const scripts = file.endsWith('.vue')
    ? [...text.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]!).join('\n')
    : text
  return ts.preProcessFile(scripts, true, true).importedFiles.map(({ fileName }) => fileName)
}

/** Alles, was `entry` erreicht, je Datei oder Paket mit dem Weg dorthin. Auch Typen zählen. */
function hull(entry: string) {
  const reached = new Map<string, string>([[entry, entry]])
  const packages = new Map<string, string>()
  const unresolved: string[] = []
  // Eine Map läuft über Einträge weiter, die beim Durchlauf dazukommen.
  for (const [file, way] of reached) {
    if (!/\.(ts|vue)$/.test(file)) continue
    for (const name of importsOf(file)) {
      if (!name.startsWith('.')) {
        packages.set(name, `${way} → ${name}`)
        continue
      }
      const base = resolve(dirname(file), name.replace(/\?.*$/, ''))
      const found = [base, `${base}.ts`, join(base, 'index.ts')].find(isFile)
      if (!found) unresolved.push(`${file} → ${name}`)
      else {
        const next = relative('.', found).split(sep).join('/')
        if (!reached.has(next)) reached.set(next, `${way} → ${next}`)
      }
    }
  }
  return { reached, packages, unresolved }
}
const forbidden = ({ reached, packages }: ReturnType<typeof hull>): string[] => [
  ...[...reached].filter(([file]) => FORBIDDEN.test(file)).map(([, way]) => way),
  ...[...packages].filter(([name]) => FORBIDDEN_PACKAGES.test(name)).map(([, way]) => way)
]

it('nutzt weder Stores noch den Zugang des Fensters, auch nicht über Umwege', { timeout: 30_000 }, () => {
  const phone = hull(ENTRY)
  expect(phone.unresolved).toEqual([])
  expect(phone.reached.has('src/renderer/src/components/sessions/WaitingCard.vue')).toBe(true)
  expect(forbidden(phone)).toEqual([])
})

it('erkennt einen Store hinter einer Komponente', { timeout: 30_000 }, () => {
  const found = forbidden(hull('src/renderer/src/components/sessions/RemoteControl.vue'))
  expect(found.some((way) => way.includes('src/renderer/src/stores/native-chat.ts'))).toBe(true)
  expect(found.some((way) => way.endsWith('pinia'))).toBe(true)
})
