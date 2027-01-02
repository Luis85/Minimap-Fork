// `npm run pr-record:build`: schreibt das Skript der Akten neben den Skill `claim-pr` (delivery-system/07).
// `npm run pr-record:check` schreibt nichts und endet mit 1, wenn es nicht mehr zum Quelltext passt (Teil von `check:push`).
import { bundleRecordScript, RECORD_SCRIPT } from '../pr-record/bundle.mjs'
import { writeOrCheck } from '../lib/readable-bundle.mjs'

const { code } = await bundleRecordScript()
await writeOrCheck(RECORD_SCRIPT, code, 'npm run pr-record:build')
