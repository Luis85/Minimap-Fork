# Paket 10: Arbeitsstände

**Branch:** `paket/10-arbeitsstaende` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Die Arbeitsstände der nativen Sessions sind über den Katalog lesbar und änderbar; Rechte und Freigaben erteilt nur der Mensch.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 03 Board und Workflows. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

9 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [native-agent-sessions/104](../../native-agent-sessions/issues/104-arbeitsstaende-lesen-staende-fassungen-struktur-und-verknuep.md) | Arbeitsstände lesen: Stände, Fassungen, Struktur und Verknüpfungen | 106 |
| [native-agent-sessions/105](../../native-agent-sessions/issues/105-arbeitsstaende-schreiben-inhalt-fassungen-und-zustand.md) | Arbeitsstände schreiben: Inhalt, Fassungen und Zustand | 107 |
| [native-agent-sessions/106](../../native-agent-sessions/issues/106-arbeitsstaende-die-sechs-werkzeuge-des-agenten-als-operation.md) | Arbeitsstände: die sechs Werkzeuge des Agenten als Operationen, alle anderen weisen `minimap-agent` ab | nichts |
| [native-agent-sessions/107](../../native-agent-sessions/issues/107-arbeitsstaende-lesen-quellen-ableitungen-fortsetzung-fakten.md) | Arbeitsstände lesen: Quellen, Ableitungen, Fortsetzung, Fakten, MCP-Bindungen, Austausch und Löschumfang | 104 |
| [native-agent-sessions/108](../../native-agent-sessions/issues/108-arbeitsstaende-schreiben-struktur-verknuepfungen-und-zuordnu.md) | Arbeitsstände schreiben: Struktur, Verknüpfungen und Zuordnungen | 105 |
| [native-agent-sessions/109](../../native-agent-sessions/issues/109-arbeitsstaende-schreiben-quellen-ableitungen-fortsetzung-und.md) | Arbeitsstände schreiben: Quellen, Ableitungen, Fortsetzung und Fakten | 108 |
| [native-agent-sessions/110](../../native-agent-sessions/issues/110-arbeitsstaende-schreiben-austausch-mit-der-arbeitskopie-und.md) | Arbeitsstände schreiben: Austausch mit der Arbeitskopie und endgültiges Löschen | 109 |
| [native-agent-sessions/111](../../native-agent-sessions/issues/111-arbeitsstaende-rechte-und-freigaben-erteilen-und-widerrufen.md) | Arbeitsstände: Rechte und Freigaben erteilen und widerrufen (nur der Mensch) | 110, Paket 03 |
| [native-agent-sessions/112](../../native-agent-sessions/issues/112-arbeitsstaende-ueber-vorschlaege-entscheiden-text-freigeben.md) | Arbeitsstände: über Vorschläge entscheiden, Text freigeben, Ordner an ein Projekt binden (nur der Mensch) | 111, Paket 03 |

## Auftrag

Setze das ganze Paket um. Wie du vorgehst, womit du arbeitest und in welchen Schritten, entscheidest du. Der Skill `factory` wird dafür nicht verwendet.

1. Hole `pr-369/stand-m3` und merge ihn in diesen Branch.
2. Lies `AGENTS.md`, `docs/architecture.md`, den Plan ([Zielarchitektur](../../architecture/specs/zielarchitektur.md)) und die Tickets. Für Codex gilt zusätzlich `docs/agents/codex.md`.
3. Baue die Tickets mit Tests und Dokumentation.
4. Lass das Ergebnis unabhängig gegenprüfen, etwa in einem frischen Kontext, und behebe, was dabei auffällt, auch Kleineres.
5. Hake belegte Kriterien ab und stelle fertige Tickets in die Prüfspalte (siehe `docs/agents/issue-tracker.md`).

## Grenzen

- Gearbeitet wird nur im Fork `Luis85/Minimap-Fork` und nur auf diesem Branch. Den Übertrag ins Hauptprojekt macht eine andere Sitzung.
- Keinen Pull Request öffnen, bereit setzen oder mergen, nichts nach `main` pushen, kein Ticket schließen, keine Geschichte umschreiben. Verlangt eine Projektregel oder ein Skill einen Pull Request, gilt diese Datei.
- Keine Regel lockern, keine Erlaubnisliste verlängern und keinen Test abschalten, um grün zu werden.
- Eine Entscheidung, die Plan und Ticket nicht tragen, triffst du nicht. Schreibe die Frage mit deiner Empfehlung ins Ticket, lass es offen und arbeite am Rest weiter.
- Alle Operationen des Katalogs laufen über denselben Weg. Bräuchte eine Operation eigenen Code nur für CLI oder MCP, halte bei diesem Ticket an und frage.

## Fertig

- Jedes Ticket steht mit belegten Kriterien in der Prüfspalte oder ist mit einer genannten Frage offen.
- `npm run check`, `npm run quality:change -- --base origin/pr-369/stand-m3` (oder wie dein Remote für den Fork heißt) und die betroffenen E2E-Tests (`node tests/e2e/run.mjs --affected`) sind grün. Was du nicht prüfen konntest, etwa ein anderes System, steht dabei.
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/10-arbeitsstaende` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

_Noch nicht begonnen._
