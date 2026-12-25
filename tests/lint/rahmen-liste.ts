/**
 * Die Klassen der Oberfläche (oberflaechen-architektur/16, A13): liest die Liste `scripts/quality/app-frame/classes.json`
 * und die Ausgangslisten unter `scripts/quality/app-frame/imports/`, dazu die Importe unter `src/renderer/src/`, und
 * rechnet die Verstöße aus. Geprüft in `rahmen-liste.test.ts`; die Rechnung nimmt ihre Daten als Argument, damit der
 * Test jeden Verstoß an einer Probe zeigen kann.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path/posix'
import ts from 'typescript'
import * as v from 'valibot'
import { rendererSources } from './quellen'

const RENDERER = 'src/renderer/src/'
const LISTS = 'scripts/quality/app-frame'

/** Die drei Orte, für die die Liste gilt; `.css` daneben hat keine Klasse. */
const LISTED = /^src\/renderer\/src\/(stores\/.+\.ts|composables\/.+\.ts|components\/dialogs\/.+\.vue)$/
const STORE_OR_COMPOSABLE = /^src\/renderer\/src\/(stores|composables)\//

/** Der Rahmen nach der Tabelle „Einteilung“ des Plans, ohne die Dialoge: Die nennt die Liste. */
const FRAME =
  /^src\/renderer\/src\/(App\.vue$|components\/(frame|ui|start|setup|search|extensions)\/|components\/sessions\/BackgroundStatus\.vue$|frame\/)/
/**
 * Was unter `src/renderer/src/` außer Stores, Composables und Dialogen keinem Bereich gehört: die Ordner des Rahmens und
 * seine reinen Module, der API-Zugang, die Ordner reiner Module für alle, der Host der Erweiterungen und der Einstieg.
 * Ein neuer Ordner gilt damit als Bereich, bis er hier steht.
 */
const NO_AREA =
  /^src\/renderer\/src\/([^/]+$|(app|errors|menus|util|assets|styles|frame|start|setup|search|extensions)\/|plugins\/[^/]+$)/

const Classes = v.strictObject({ frame: v.array(v.string()), common: v.array(v.string()) })

/** Klasse → Dateien vom Projekt aus; `common` heißt in Plan und Doku „gemeinsam“. Ohne Eintrag: Bereich. */
type Classes = v.InferOutput<typeof Classes>
/** Datei → die Dateien, die sie importiert (auch Typen und `import()`), vom Projekt aus. */
export type Imports = ReadonlyMap<string, readonly string[]>

export const readClasses = (): Classes => v.parse(Classes, JSON.parse(readFileSync(`${LISTS}/classes.json`, 'utf8')))

/** Die Ausgangslisten je Zielbereich: Name der Datei ohne Endung → ihre Zeilen `<von> → <nach>`. */
export const readAllowedImports = (): ReadonlyMap<string, readonly string[]> =>
  new Map(
    readdirSync(`${LISTS}/imports`)
      .filter((name) => name.endsWith('.txt'))
      .map((name) => [
        name.slice(0, -'.txt'.length),
        readFileSync(`${LISTS}/imports/${name}`, 'utf8')
          .split(/\r?\n/)
          .filter((line) => line !== '')
      ])
  )

function target(from: string, name: string): string {
  const base = join(dirname(from), name.replace(/\?.*$/, ''))
  const isFile = (path: string) => existsSync(path) && statSync(path).isFile()
  return [base, `${base}.ts`, `${base}/index.ts`].find(isFile) ?? base
}

/** Die relativen Importe jeder Datei der Oberfläche; einen Alias gibt es dort nicht. */
export function readImports(): Imports {
  return new Map(
    rendererSources
      .filter(({ file }) => /\.(ts|vue)$/.test(file))
      .map(({ file, text }) => {
        const script = file.endsWith('.vue')
          ? [...text.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]).join('\n')
          : text
        const names = ts.preProcessFile(script, true, true).importedFiles.map(({ fileName }) => fileName)
        const relative = names.filter((name) => name.startsWith('.'))
        return [file, [...new Set(relative.map((name) => target(file, name)))].sort()]
      })
  )
}

/** Ob die Datei zum Rahmen zählt: ihr Ordner nach der „Einteilung“ oder ein app-weiter Dialog der Liste. */
const isFrameFile = (classes: Classes, file: string): boolean =>
  FRAME.test(file) || (file.startsWith(`${RENDERER}components/dialogs/`) && classes.frame.includes(file))

/** Gelistete Dateien, die es nicht gibt, die nicht unter die Liste fallen oder die zweimal darin stehen. */
export function brokenEntries({ frame, common }: Classes, files: ReadonlySet<string>): string[] {
  const all = [...frame, ...common]
  return all.filter((file, index) => !files.has(file) || !LISTED.test(file) || all.indexOf(file) !== index)
}

/** Ob die Datei einem Bereich gehört. Aus `src/shared` zählt der Ordner oder die Datei mit dem Namen eines Bereichs. */
function isArea(classes: Classes, areas: ReadonlySet<string>, file: string): boolean {
  if (file.startsWith('src/shared/')) return areas.has(file.split('/')[2]!.replace(/\.ts$/, ''))
  if (!file.startsWith(RENDERER)) return false
  if (LISTED.test(file)) return !classes.frame.includes(file) && !classes.common.includes(file)
  return !NO_AREA.test(file) && !isFrameFile(classes, file)
}

/** Importe einer als gemeinsam gelisteten Datei in einen Bereich, als `<von> → <nach>`. */
export function commonIntoArea(classes: Classes, imports: Imports): string[] {
  const areas = new Set(
    [...imports.keys()]
      .filter((file) => file.startsWith(`${RENDERER}components/`) && isArea(classes, new Set(), file))
      .map((file) => file.split('/')[4]!)
      .filter((area) => area !== 'dialogs')
  )
  return classes.common.flatMap((from) =>
    (imports.get(from) ?? []).filter((to) => isArea(classes, areas, to)).map((to) => `${from} → ${to}`)
  )
}

/** Importe des Rahmens in Stores und Composables ohne Klasse, als `<von> → <nach>`. */
export function frameIntoUnlisted(classes: Classes, imports: Imports): string[] {
  const listed = new Set([...classes.frame, ...classes.common])
  return [...imports]
    .filter(([from]) => isFrameFile(classes, from))
    .flatMap(([from, targets]) =>
      targets.filter((to) => STORE_OR_COMPOSABLE.test(to) && !listed.has(to)).map((to) => `${from} → ${to}`)
    )
}
