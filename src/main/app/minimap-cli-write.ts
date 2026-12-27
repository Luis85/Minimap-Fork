/**
 * Schreibt, was die CLI `minimap` ausgibt (`runMinimapCli`), im Programmeinstieg. Kommt stdout nicht an, etwa weil die
 * Platte voll ist oder niemand mehr liest, endet das Programm mit Exitcode 1 statt mit einem Stacktrace von Node; war die
 * Ausgabe nicht zu wiederholen (`lost`, `minimap token create`), sagt stderr, wie es weitergeht (agenten-zugriff/35).
 */
import type { CliOutput } from '../../shared/agent-api/cli-face'

/** `process.stdout` oder `process.stderr`. */
interface Writable {
  write(chunk: string | Uint8Array): unknown
  on(event: 'error', listener: () => void): unknown
}

interface CliProcess {
  stdout: Writable
  stderr: Writable
  exitCode?: string | number | null | undefined
}

export function writeCliOutput({ stdout, stderr, exitCode, lost }: CliOutput, process: CliProcess): void {
  process.exitCode = exitCode
  let failed = false
  process.stdout.on('error', () => {
    if (failed) return
    failed = true
    process.exitCode = 1
    if (lost) process.stderr.write(lost)
  })
  // Auch stderr kann zu sein; dann gibt es niemanden mehr, dem man etwas sagen könnte.
  process.stderr.on('error', () => {})
  if (stdout.length > 0) process.stdout.write(stdout)
  if (stderr) process.stderr.write(stderr)
}
