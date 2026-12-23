/**
 * Ersatz für `az` in Tests (azure-devops/02): Er spricht mit keinem Dienst. Seine Antworten stehen in `az.json` im
 * Arbeitsordner, je Befehl eine; jeden Aufruf schreibt er mit Argumenten, Arbeitsordner und Umgebung in `calls.jsonl`.
 * `hang` startet ein Kind, nennt dessen Nummer in `child.pid` und endet nicht von selbst.
 */
import { spawn } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'

const args = process.argv.slice(2)
appendFileSync('calls.jsonl', `${JSON.stringify({ args, cwd: process.cwd(), env: process.env })}\n`)
const answers = JSON.parse(readFileSync('az.json', 'utf8'))
const answer = answers[args[0]] ?? {}

if (answer.hang) {
  const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'inherit' })
  writeFileSync('child.pid', String(child.pid))
  setInterval(() => {}, 1000)
} else {
  if (answer.bytes) process.stdout.write('x'.repeat(answer.bytes))
  if (answer.stdout !== undefined) process.stdout.write(answer.stdout)
  if (answer.stderr !== undefined) process.stderr.write(answer.stderr)
  process.exitCode = answer.exitCode ?? 0
}
