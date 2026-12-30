// `npm run lint:eslint [-- <Dateien>]` (infrastructure/46): ESLint über alles oder über die genannten Dateien. Über
// scripts/quality/schwer.mjs gestartet, wartet es wie jede große Prüfung; ein direktes `npx eslint <Dateien>` tut das nicht.
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..', '..')
const args = process.argv.slice(2)
const paths = args.some((arg) => !arg.startsWith('-')) ? [] : ['.']
const eslint = join(root, 'node_modules', 'eslint', 'bin', 'eslint.js')
const { status } = spawnSync(process.execPath, ['--max-old-space-size=6144', eslint, ...paths, ...args], {
  stdio: 'inherit'
})
process.exit(status ?? 1)
