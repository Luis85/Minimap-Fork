// `npm run typecheck` (infrastructure/24): die Typprüfungen in drei Bahnen nebeneinander, siehe scripts/lib/parallel-steps.mjs; auf einem
// kleinen Rechner nacheinander und ohne die Oberfläche (testarchitektur/101).
import { resolve } from 'node:path'
import { isSmallMachine } from '../lib/machine-queue.mjs'
import { SKIPPED_WHEN_SMALL, runLanesInTerminal, typecheckLanes, typecheckSteps } from '../lib/parallel-steps.mjs'

const root = resolve(import.meta.dirname, '..', '..')
const small = isSmallMachine()
const lanes = small
  ? [typecheckSteps(process.execPath, root, { small }).map((step) => [step])]
  : typecheckLanes(process.execPath, root)
process.exit(await runLanesInTerminal(lanes, root, small ? SKIPPED_WHEN_SMALL : []))
