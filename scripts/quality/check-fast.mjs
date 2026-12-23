// `npm run check:fast` (infrastructure/15, infrastructure/24): Typprüfung, oxlint und die Tests der Projekte node, dom, ssr und clickdummy, die von
// Änderungen betroffen sind, alle nebeneinander (scripts/lib/parallel-steps.mjs). Optional ein Ref
// (`npm run check:fast -- <ref>`, auch `-- --changed <ref>`, oder die Umgebungsvariable CHECK_FAST_REF); ohne Ref gelten
// die nicht committeten Änderungen. Ein Skript statt einer Zeile in package.json, weil npm die Argumente ans Ende der
// ganzen Zeile hängt und cmd.exe keine Umgebungsvariablen ersetzt.
//
// Umfang (infrastructure/38): Ändert der Zweig (seit der Merge-Basis mit main oder dem Ref, samt nicht committeter und
// unversionierter Dateien) nur Doku und Bilder, entfällt die Typprüfung. Tests, die geänderte Doku, Skills, Tickets oder
// Workflows lesen, laufen zusätzlich, denn `vitest --changed` findet sie nicht.
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { changedFiles, touchesCode } from '../lib/change-scope.mjs'
import { changedArgs } from '../lib/check-fast-args.mjs'
import { docReaders, touchesDocs } from '../lib/doc-readers.mjs'
import { gitIn } from '../lib/git-in.mjs'
import { checkFastSteps, runStepsInTerminal } from '../lib/parallel-steps.mjs'

const parsed = changedArgs(process.argv.slice(2), process.env)
if ('error' in parsed) {
  console.error(parsed.error)
  process.exit(2)
}
const root = resolve(import.meta.dirname, '..', '..')
const git = gitIn(root)

/** Pfad und Text aller TypeScript-Dateien unter tests/, auch der unversionierten; null, wenn git sie nicht nennt. */
function testSources() {
  const { status, stdout } = git(['ls-files', '--cached', '--others', '--exclude-standard', '--', 'tests/*.ts'])
  if (status !== 0) return null
  return stdout
    .split(/\r?\n/)
    .filter(Boolean)
    .flatMap((path) => {
      try {
        return [{ path, text: readFileSync(join(root, path), 'utf8') }]
      } catch {
        // Im Arbeitsbaum gelöscht: Es gibt keinen Test zu starten.
        return []
      }
    })
}

const files = changedFiles(git, parsed.args[1])
if (!files)
  console.error('Umfang der Änderung unbekannt (keine Merge-Basis oder git antwortet nicht): alles wird geprüft.')
const code = !files || touchesCode(files)
if (!code) console.error('Typprüfung ausgelassen: Die Änderung betrifft weder Code noch Konfiguration.')
const sources = files && touchesDocs(files) ? testSources() : []
if (!sources) {
  console.error('Die Testdateien ließen sich nicht auflisten (git ls-files).')
  process.exit(2)
}
const readers = docReaders(files ?? [], sources)
process.exit(await runStepsInTerminal(checkFastSteps(process.execPath, root, parsed.args, { code, readers }), root))
