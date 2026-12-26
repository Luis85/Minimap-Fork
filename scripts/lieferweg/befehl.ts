// npm run lieferweg -- <nr|url> [--repo <owner/name>] [--json]
// Was steht zwischen diesem Pull Request und main, und wer ist am Zug? Liest nur; vorher `git fetch`, damit die Commits
// lokal da sind. Exit 0, 1 wenn der Pull Request nicht lesbar oder nicht offen ist, 2 bei falschem Aufruf.
import { alsMarkdown } from './ausgabe.ts'
import { aufrufAus } from './aufruf.ts'
import { leseAngaben } from './lesen.ts'
import { lieferwegAus } from './weg.ts'

const AUFRUF = 'Aufruf: npm run lieferweg -- <nr|url> [--repo <owner/name>] [--json]'

const gewuenscht = aufrufAus(process.argv.slice(2))
if (!gewuenscht) {
  console.error(AUFRUF)
  process.exitCode = 2
} else {
  const { nummer, repo, json } = gewuenscht
  try {
    const angaben = await leseAngaben(nummer, repo)
    if (angaben) {
      const weg = lieferwegAus(angaben)
      console.log(json ? JSON.stringify(weg, undefined, 2) : alsMarkdown(weg))
    } else {
      console.error(`#${nummer} ist kein offener Pull Request.`)
      process.exitCode = 1
    }
  } catch (error) {
    console.error(`Pull Requests nicht lesbar: ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
