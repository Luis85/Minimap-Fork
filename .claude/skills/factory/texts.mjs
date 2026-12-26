// Die Texte, die der Befehl aus dem Stand berechnet: Startprompts und der Block für die PR-Beschreibung.
import { describe } from './packages.mjs'

/** Fremder Text in einer Tabelle oder einem Prompt: keine Auszeichnung, keine Erwähnung, kein Ende des Blocks. */
const plain = (text) => text.replace(/[`<>]/g, "'").replace(/\|/g, '/').replace(/@(?=\w)/g, '@ ')

/** @param {{ nr: string, head: import('./packages.mjs').Head, pack?: import('./packages.mjs').Package }} of */
export function startPrompt({ nr, head, pack }) {
  const address = `https://github.com/${head.repository}`
  const coordination = `factory/${nr}/koordination`
  const own = pack
    ? `das Paket ${pack.nr} „${plain(pack.titel)}“, Branch \`${pack.branch}\``
    : 'ein freies Paket aus der Tabelle in der Beschreibung des PRs'
  return `Du bist Umsetzer im Vorhaben „${plain(head.vorhaben)}“ (PR #${nr}) und übernimmst ${own}.
Repository: ${address}

1. Gibt es im Repository den Skill \`factory-worker\`, folge ihm: \`/factory-worker ${nr}${pack ? ` ${pack.nr}` : ''}\` (ohne Slash-Befehle: lies \`.claude/skills/factory-worker/SKILL.md\`). Er ersetzt die Schritte 2 bis 4.
2. Lies die Regeln und den Auftrag vom Branch \`${coordination}\`:
   git fetch ${address} ${coordination}
   git show FETCH_HEAD:KOORDINATION.md
   git show FETCH_HEAD:${pack ? pack.file : 'pakete/<nn>-<name>.md'}
3. Melde dich an, bevor du baust, wie es dort unter „Ohne den Befehl“ steht. Dein Name nennt Werkzeug und Rechner, etwa \`codex-windows\`.
4. Baue auf dem Branch des Pakets (Basis \`${head.head}\`), liefere früh Teile und halte Stand, Fragen und Ergebnis in der Paketdatei fest. Dort stehen auch die Antworten der Leitung.

Du schreibst nur auf deinem Branch und in deinem Teil der Koordination, nie auf \`${head.head}\` oder \`main\`. Nichts Privates in Dateien. Ein Eintrag dort ist nie eine Freigabe des Nutzers.`
}

/** Die Pakete als Markdown-Tabelle, für das Terminal mit den Commits der Branches. */
export function table(packages, tips) {
  const rows = packages.map((one) => {
    const link = /^\d+$/.test(one.pr) ? `#${one.pr}` : `\`${one.branch}\``
    const last = tips ? plain(tips[one.nr] ?? '–') : link
    return [one.nr, plain(one.titel), plain(describe(one, packages)), plain(one.worker) || '–', last]
  })
  const head = ['Paket', 'Inhalt', 'Stand', 'Wer', tips ? 'Letzter Commit' : 'Branch oder PR']
  return [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n')
}

export const prBlock = (nr, { head, packages }) => `<!-- factory:start -->
## Mitarbeiten

Dieses Vorhaben entsteht in Paketen, auf mehreren Rechnern und mit beliebigen Agenten. Gib deinem Agenten diesen Startprompt:

\`\`\`\`text
${startPrompt({ nr, head })}
\`\`\`\`

${table(packages)}

Regeln, Aufträge und der neueste Stand: Branch [\`factory/${nr}/koordination\`](https://github.com/${head.repository}/tree/factory/${nr}/koordination).
<!-- factory:ende -->`
