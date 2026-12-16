// `npm run typecheck` (technik/248): die vier Typprüfungen nebeneinander, siehe scripts/lib/parallel-steps.mjs.
import { resolve } from 'node:path'
import { runSteps, typecheckSteps } from '../lib/parallel-steps.mjs'
import { runChild } from '../lib/run-child.mjs'

const root = resolve(import.meta.dirname, '..', '..')
const { ok } = await runSteps(
  typecheckSteps(process.execPath, root),
  (step) => runChild(step.file, step.args, { cwd: root }),
  {
    log: (text) => process.stdout.write(text),
    now: () => performance.now()
  }
)
process.exit(ok ? 0 : 1)
