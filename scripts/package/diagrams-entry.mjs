// Programmeinstieg der Diagramm-Kommandos; `npm run diagrams:build` bündelt ihn neben den Skill.
import { runDiagrams } from '../diagrams/cli.mjs'

const { exitCode, result } = await runDiagrams(process.argv.slice(2))
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
process.exitCode = exitCode
