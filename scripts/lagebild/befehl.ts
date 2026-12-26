// npm run lagebild [-- --json | --html]
// Wo steht die Lieferung, was fällt auf, worauf warten die Sessions? Liest nur; `--html` legt eine Seite unter
// artifacts/lagebild/ ab. Exit 0, 2 bei falschem Aufruf.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { alsHtml, alsMarkdown } from './ausgabe.ts'
import { lageAus } from './lage.ts'
import { leseFakten } from './lesen.ts'

const args = process.argv.slice(2)
const art = args[0] ?? '--markdown'
if (args.length > 1 || !['--markdown', '--json', '--html'].includes(art)) {
  console.error('Aufruf: npm run lagebild [-- --json | --html]')
  process.exitCode = 2
} else {
  const lage = lageAus(await leseFakten(process.cwd(), new Date()))
  if (art === '--json') console.log(JSON.stringify(lage, undefined, 2))
  else if (art === '--markdown') console.log(alsMarkdown(lage))
  else {
    const ordner = join('artifacts', 'lagebild')
    await mkdir(ordner, { recursive: true })
    const datei = join(ordner, `${lage.fakten.jetzt.slice(0, 16).replace(':', '')}.html`)
    await writeFile(datei, alsHtml(lage))
    console.log(datei)
  }
}
