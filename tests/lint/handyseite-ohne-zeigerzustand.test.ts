// Am Handy ist nur hervorgehoben, was etwas bedeutet (remote-control/259, DESIGN.md „The Still Phone Rule“). Der Bau nimmt
// Hover- und Druckzustände ohnehin heraus (scripts/phone/still-styles.ts); hier sollen sie gar nicht erst stehen.
import { expect, it } from 'vitest'
import { sources } from './quellen'

/** `:hover` in Stilen, `hover:` und `group-active:` in Klassen. */
const POINTER_STATE = /:(?:hover|active)(?![\w=-])|(?<![\w-])(?:group-|peer-)?(?:hover|active):(?=[a-z[(-])/

const found = (file: string, text: string): string[] =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '))
    .split('\n')
    .flatMap((line, at) => (POINTER_STATE.test(line) ? [`${file}:${at + 1}: ${line.trim()}`] : []))

it('steht in keiner Datei der Handyseite', () => {
  const phone = sources.filter(({ file }) => /^src\/renderer\/src\/phone\/.*\.(vue|css)$/.test(file))
  expect(phone.length).toBeGreaterThan(50)
  expect(phone.flatMap(({ file, text }) => found(file, text))).toEqual([])
})

it('erkennt Stile und Klassen', () => {
  const probe = ['.a:hover {', '<b class="p-1 hover:bg-elevated">', '<b class="group-active:bg-accented">']
  expect(probe.flatMap((line) => found('x.vue', line))).toHaveLength(3)
  expect(found('x.vue', '<b class="focus-visible:outline" :active="on">\n@media (forced-colors: active) {')).toEqual([])
})
