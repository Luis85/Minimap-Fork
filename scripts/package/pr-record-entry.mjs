// Schreibt den Datensatz eines PRs: .minimap/pull-requests/<id>.md. Der Datensatz ist der PR (lokal zuerst); GitHub
// ist eine Verknüpfung, die dazukommt. Die Logik steht in scripts/lib/pr-record.mjs, hier nur Dateien und Aufruf.
//
// Ohne GitHub (liest nichts von stdin):
//   node pr-record.mjs --new --title <titel> --branch <branch> [--base <ref>] [--assignee <login>] [--worktree <pfad>]
//                      [--stage <stufe>] [--features <a,b>] [--dir <worktree>]   legt den Datensatz an, gibt den Pfad aus
//   node pr-record.mjs --set --id <id> [--stage <stufe>] [--assignee <login> | --event released]
//                      [--contributor <login>] [--worktree <pfad>] [--dir <worktree>]   ändert ihn
//                      [--block <verweis> [--reason <grund>] | --unblock <verweis|all>]  Blocker setzen oder lösen
//                      [--features <a,b>]   Bereichsordner, zu denen der PR gehört; "" heißt bewusst keinem
//   node pr-record.mjs --migrate [--dir <checkout>]                  hebt Datensätze der Fassungen 1 und 2 auf Fassung 3
//                      endet mit 1, wenn eine beschädigte Akte übrig bleibt; eine neuere Fassung übergeht es mit 0
// Mit GitHub (stdin: `gh pr view <pr> --json "$(node pr-record.mjs --fields)"`, mit --sync auch eine Liste):
//   … | node pr-record.mjs [--assignee <login> | --event released | --contributor <login> | --sync]
//                          [--stage <stufe>] [--worktree <pfad>] [--id <id>] [--dir <worktree>]
// Den Datensatz findet das Skript über --id, die GitHub-Nummer, den Branch (nur, wenn er weder verknüpft noch lokal gemergt
// ist) oder die Markierung `<!-- minimap-pr: <id> -->` in der Beschreibung; sonst legt es ihn an. Felder, die ein
// Schritt nicht setzt, bleiben, ebenso die Abschnitte „## Kommentare“, „## Übergaben“ und „## Mitarbeit“; „## Kommentare auf
// GitHub“ spiegelt die Kommentare neu. Ein YAML-Kommentar im Kopf bleibt bei seinem Feld oder Listeneintrag.
// Eine Datei, die sich nicht lesen lässt oder deren Fassung das Skript nicht kennt (4 schreibt nur Minimap), bleibt, wie
// sie ist; stderr nennt sie mit Grund. Meint der Aufruf sie, scheitert er und legt keine zweite Akte daneben an, für ihren
// Branch auch mit --new nicht. Ist ihr Branch nicht lesbar, legt --new trotzdem an und nennt sie, außer der gewünschte
// steht darin oder ihre GitHub-Nummer gehört in einer anderen Akte zu ihm (scripts/lib/record-folder.mjs). Der Abgleich mit
// GitHub legt dann gar keine neue Akte an; vorhandene, unbeschädigte gleicht er immer weiter ab.
// Lesen und Schreiben einer Akte laufen unter einer Sperre für den Ordner (scripts/lib/record-file.mjs): Zwei Aufrufe
// warten aufeinander. Ändert ein anderes Programm die Akte dazwischen, scheitert der Aufruf und lässt sie, wie sie ist.
import { readFileSync } from 'node:fs'
import { runRecord } from '../pr-record/run.mjs'

process.exitCode = runRecord(process.argv.slice(2), {
  input: () => readFileSync(0, 'utf8'),
  out: (text) => process.stdout.write(text),
  err: (text) => process.stderr.write(text)
})
