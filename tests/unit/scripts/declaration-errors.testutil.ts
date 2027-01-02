// Eigener Prozess für `declarationErrors` in typecheck-parts.test.ts: Im Testprozess misst Vitest mit `--coverage` jeden Aufruf
// mit, auch die im TypeScript-Prüfer, und der braucht dann etwa das Dreifache. Liest `{ files, options }` als JSON von der
// Standardeingabe und schreibt die Fehler als JSON-Liste.
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const { files, options } = JSON.parse(readFileSync(0, 'utf8')) as { files: string[]; options: ts.CompilerOptions }
const own = files.filter((file) => file.endsWith('.d.ts'))
const program = ts.createProgram(own, { ...options, noEmit: true, skipLibCheck: false })
const errors = program
  .getSourceFiles()
  .filter(({ fileName }) => own.includes(fileName))
  .flatMap((file) => program.getSemanticDiagnostics(file))
  .map(({ code, file }) => `${file?.fileName} TS${code}`)
process.stdout.write(JSON.stringify(errors))
