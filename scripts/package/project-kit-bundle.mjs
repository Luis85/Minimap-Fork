// `npm run kit:build`: schreibt die Vorlage des Projekt-Kits (geteilte-domaene/10, ADR 0055). `npm run kit:check` schreibt
// nichts und endet mit 1, wenn sie nicht mehr zum Quelltext passt (infrastructure/48, Teil von `check:push`).
import { writeOrCheck } from '../lib/readable-bundle.mjs'
import { bundleProjectKit, KIT_TEMPLATE } from '../project-kit/bundle.mjs'

const { code } = await bundleProjectKit()
await writeOrCheck(KIT_TEMPLATE, code, 'npm run kit:build')
