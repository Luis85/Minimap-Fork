// npm run stapel -- <nr> [--fork <owner/name>] [--json]
// Wie steht der Stapel über diesem Pull Request, und was kommt als Nächstes? Mit `--fork` auch, ob dort eine neue
// Lieferung liegt. Liest nur; vorher `git fetch origin`, damit die Commits lokal da sind. Exit 0, 1 wenn der Pull Request
// nicht lesbar oder nicht offen ist, 2 bei falschem Aufruf.
import { alsMarkdown } from './ausgabe.ts'
import { aufrufAus } from './aufruf.ts'
import { leseStapel } from './lesen.ts'
import { stapelAus } from './stapel.ts'

const gewuenscht = aufrufAus(process.argv.slice(2))
if (!gewuenscht) {
  console.error('Aufruf: npm run stapel -- <nr> [--fork <owner/name>] [--json]')
  process.exitCode = 2
} else {
  const { wurzel, fork, json } = gewuenscht
  try {
    const angaben = await leseStapel(wurzel, fork)
    if (angaben) {
      const stapel = stapelAus(angaben)
      console.log(json ? JSON.stringify(stapel, undefined, 2) : alsMarkdown(stapel))
    } else {
      console.error(`#${wurzel} ist kein offener Pull Request.`)
      process.exitCode = 1
    }
  } catch (error) {
    console.error(`Pull Requests nicht lesbar: ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
