// `npm run lint:eslint [-- <Dateien>]` (infrastructure/46): ESLint über alles oder über die genannten Dateien. Über
// scripts/quality/schwer.mjs gestartet, wartet es wie jede große Prüfung; ein direktes `npx eslint <Dateien>` tut das nicht.
import { spawn } from 'node:child_process'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..', '..')
const args = process.argv.slice(2)
const paths = args.some((arg) => !arg.startsWith('-')) ? [] : ['.']
const eslint = join(root, 'node_modules', 'eslint', 'bin', 'eslint.js')
const child = spawn(process.execPath, ['--max-old-space-size=6144', eslint, ...paths, ...args], { stdio: 'inherit' })
// Wird nur dieser Prozess beendet, darf ESLint nicht ohne Sperre weiterlaufen. Strg+C erreicht es selbst.
process.on('SIGINT', () => {})
process.on('SIGTERM', () => child.kill('SIGTERM'))
child.on('error', (error) => {
  console.error(`ESLint startet nicht: ${error.message}`)
  process.exit(2)
})
child.on('close', (code) => process.exit(code ?? 1))
