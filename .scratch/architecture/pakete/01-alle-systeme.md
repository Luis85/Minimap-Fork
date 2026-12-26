# Paket 01: Alle Systeme grün

**Branch:** `paket/01-alle-systeme` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Was der Umbau bisher gebaut hat, läuft auf Windows, macOS und Linux gleich gut. Der erste Testlauf auf allen Systemen war unter Windows rot.

## Voraussetzungen

Keine, das Paket kann sofort beginnen.

## Umfang

5 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [agenten-zugriff/64](../../agenten-zugriff/issues/64-hinweis-wenn-der-kern-das-abmelden-am-mac-aufhaelt.md) | Hinweis, wenn der Kern das Abmelden am Mac aufhält | nichts |
| [agenten-zugriff/66](../../agenten-zugriff/issues/66-minimap-serve-sagt-warum-es-nicht-als-root-startet.md) | `minimap serve` sagt, warum es unter Linux nicht als root startet | nichts |
| [agenten-zugriff/67](../../agenten-zugriff/issues/67-der-kern-ohne-fenster-endet-mit-der-sitzung-des-systems.md) | Der Kern ohne Fenster endet mit der Sitzung des Systems | nichts |
| [agenten-zugriff/70](../../agenten-zugriff/issues/70-minimap-serve-nennt-erweiterungen-die-auf-vertrauen-warten.md) | `minimap serve` nennt Erweiterungen, die auf Vertrauen warten | nichts |
| [agenten-zugriff/71](../../agenten-zugriff/issues/71-datenordner-unter-macos-und-windows-mit-nativem-aufruf-festhalten.md) | Datenordner unter macOS und Windows mit einem nativen Aufruf festhalten | nichts |

Einige dieser Tickets tragen noch `needs-triage`. Startet der Nutzer das Paket, sind sie damit freigegeben.

## Schon da

- Lauf auf allen Systemen vom 26. Dezember auf Commit `91b2c11fb0`: [Lauf 51924653359](https://github.com/Luis85/Minimap-Fork/actions/runs/51924653359).
- Windows, Plattformtests: 41 rot. `entries`, `services` in `tests/unit/main/app/data-folder/`, `rule`, `shown` in `tests/unit/main/data-folder/` (jeweils `.platform.test.ts`) und `tests/unit/main/app/minimap-cli-process.platform.test.ts` („Strg+C beendet ihn mit 0, auch wenn niemand die volle Pipe liest“). In `shown` kommt meist `outside-scope`, wo der Test etwas anderes erwartet; das sieht nach einer gemeinsamen Ursache aus, ist aber nicht untersucht.
- Windows, E2E: `erweiterungen-der-nutzerdaten-vertrauen.e2e.mjs:256` rot. Ein weiterer Teil wurde abgebrochen, das Ergebnis ist also unvollständig.
- Probe „Entfernen“ (`npm run probe:remove -- design-studio` und `-- interactions`) rot: Tests unter `tests/files/data-folder-studio.ts` und `tests/unit/main/app/data-folder/` importieren die entfernte Erweiterung.
- macOS: Die Jobs wurden abgebrochen, dort ist noch nichts belegt.
- Diese roten Prüfungen gehören zum Umfang, auch ohne eigenes Ticket. Sind sie nur auf einem anderen System zu belegen als auf deinem, behebe sie und schreibe unter „Ergebnis“, was dort noch laufen muss.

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/01-alle-systeme` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

_Noch nicht begonnen._
