---
stage: verify
---
# 06: Textsuche mit ripgrep

**What to build:** Der Reiter „Text“ durchsucht Dateiinhalte (ripgrep) sowie Ticket- und Spec-Markdown im offenen Ordner, gestreamt und abbrechbar; Enter öffnet die Vorschau an der Fundstelle.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [App-Suche](../specs/app-suche.md), Q5, Q17, Q22, Q23, Q31, Q32. Entscheidung: [ADR 0021](../../../docs/adr/0021-textsuche-mit-ripgrep.md) (Entwurf).

## Abnahmekriterien

- [x] `@vscode/ripgrep` hinter einem Port im Hauptprozess, Binary über `asarUnpack` in den Paketen für Windows, macOS und Linux; Lizenz in der Lizenzliste.
- [x] Vertragseintrag `search.text`: Treffer gebündelt gestreamt, Abbruch bei neuer Eingabe; Start ab zwei Zeichen mit kurzer Verzögerung.
- [x] `.gitignore` beachtet, `.git` und `node_modules` übersprungen, `.scratch/` eingeschlossen (unabhängig von `.gitignore`).
- [x] Zeile: Datei, Zeilennummer, Ausschnitt mit Hervorhebung, je Datei gruppiert. Enter öffnet die Vorschau an der Zeile, bei Tickets die Ticket-Details.
- [x] Ohne lauffähiges Binary zeigt der Reiter einen Fehler, die übrige Suche geht.
- [x] ADR 0021 bestätigt oder angepasst; Paketgröße vorher/nachher im Ticket.
- [x] Unit-Tests für Port, Bündeln und Abbruch; E2E: Text finden und an der Zeile öffnen.

## Comments
- 2026-12-12: AFK-fertig geprüft (ready-for-orchestrator). Auf Wunsch noch nicht übergeben: wartet auf die Abnahme des Klickdummys aus 01; danach Kriterien gegen den Dummy abgleichen und auf `ready-for-agent` setzen.
- 2026-12-12: Klickdummy abgenommen; im Lauf implement-feature auf `feature/suche` gebaut.
- 2026-12-12: Gebaut in Welle 2 und in `feature/suche` gemergt; Prüfung am Ende des Laufs. Offen: Paketbau (Unpack, Paketprüfungen, Größe vorher/nachher), Abgleich der ripgrep-Lizenz mit dem Original.
- 2026-12-12: Prüfung am Ende des Laufs: `npm run check` mit Typprüfung, Lint, Format, Build, Budget und Qualität grün; Unit-Tests 8363 bestanden, 3 nur unter Last rot (ProjectSetup, claude-provider/turns), allein grün; `npm run quality:change` gegen 61a12688 ohne Befund; E2E fake 214 bestanden, 3 unter Last rot und allein grün, dazu 22b „Strg+F öffnet die Suche …“ nachgeführt und grün (Strg+F aus der Seitenleiste öffnet die Suche mit „Sessions“, wie im abgenommenen Klickdummy). In die Prüfspalte mit zwei offenen Kriterien. Offen (1): Paket nicht gebaut; Binary per `asarUnpack` in den Paketen für Windows, macOS und Linux und die Paketprüfungen ungeprüft, Lizenz von ripgrep nicht mit dem Original abgeglichen. Offen (6): ADR 0021 angenommen, aber Paketgröße vorher/nachher fehlt (im ADR nur die Größe der Binarys). Grenzen: Die Kürzung wird gemeldet (`truncated`/`complete`), aber nicht angezeigt, über 500 Zeilen fehlt jeder Hinweis; `.scratch/` ist als eigener Pfad eingeschlossen, ein Muster wie `*.md` in `.gitignore` versteckt die Tickets aber weiter.
- 2026-12-13: Paketgröße (Kriterium 6): Das Paket wächst je System um das ripgrep-Binary aus `@vscode/ripgrep` 1.18.0 (ripgrep 15.0.0), gemessen wie in ADR 0021: Windows x64 +5,4 MB, Linux x64 +5,7 MB, macOS arm64 +4,5 MB. Sonst ändert sich am Paket nichts; ADR 0021 bleibt bestätigt. Kriterium 6 abgehakt.
- 2026-12-13: Kriterium 1, Pakete: Die CI baut und prüft jetzt alle drei Pakete in `electron-e2e.yml` (`windows-package`, neu `linux-package` auf `ubuntu-24.04` und `macos-package` auf `macos-15`). Die Paketprüfungen (`check-*-package.mjs`) verlangen ripgrep in `app.asar.unpacked` und starten es dort mit `--version` (`ripgrepRunProblem` in `scripts/lib/package-check.mjs`); danach startet jeder Job das Paket einmal (`smoke-*-package.mjs`). Lokal unter Windows mit `npm run build:win` geprüft. Das Kriterium bleibt offen, bis die drei Jobs im Pull Request grün sind; dann abhaken.
- 2026-12-13: Kürzung der Textsuche (Entscheidung Q3): Hört ripgrep an der Grenze `TEXT_SEARCH_LIMITS.total` (500 Zeilen) auf, sagt die Zeile unter den Treffern „500+ Fundstellen in N Dateien“ (en „500+ matches in N files“), ohne weiteren Hinweistext. `truncated` aus dem letzten Stück geht über `useTextSearchRun`, die Quelle „Text“ (`progress.truncated`) und `useAppSearch` an `textStatus` (`more`) und `search.textFound`. Unit-Tests für Quelle, Status, Katalog und das Overlay (`AppSearch.text.test.ts`); kein E2E, dafür bräuchte es über 100 Dateien im Fixture. Damit ist die Grenze aus dem Kommentar vom 2026-12-12 („über 500 Zeilen fehlt jeder Hinweis“) behoben.
- 2026-12-13: Kriterium 1 abgehakt: Im Pull Request #46 (Lauf 49079573631) sind alle drei Paket-Jobs grün; jede Paketprüfung meldet „lauffähiges ripgrep“ (`rg --version` aus `app.asar.unpacked`), danach startete jedes Paket, hängte ein Terminal an und endete ohne Restprozess. Windows x64 1:53 min, Linux x64 1:00 min, macOS arm64 1:19 min. Die Lizenz steht über `scripts/package/ripgrep-LICENSE-MIT.txt` in der Lizenzliste; sie ist gleich der `LICENSE-MIT` von ripgrep 15.0.0 im Original (BurntSushi/ripgrep, Tag 15.0.0, per `diff` geprüft), der Version in `@vscode/ripgrep` 1.18.0. ripgrep steht unter MIT oder Unlicense.
- 2026-12-13: Entscheidung: .scratch/ wird unabhängig von .gitignore durchsucht; umgesetzt in `src/main/adapters/ripgrep/text-search.ts` mit zwei ripgrep-Prozessen nacheinander: erst `.scratch` mit `--no-ignore` (auch `.ignore`, `.rgignore` und Eltern-Regeln gelten dort nicht), dann der übrige Ordner mit `.gitignore` und ohne `/.scratch`. `.git` und `node_modules` bleiben auch in `.scratch` ausgeschlossen, `.minimap/chats/` wie bisher im Wurzelordner; Grenzen, Abbruch und Bündeln wie bisher; die Tickets stehen vorn. Adapter-Tests gegen das echte `rg.exe` (`*.md` und `docs/**` in `.gitignore`: Ticket gefunden, `docs/a.md` nicht; `node_modules` in `.scratch` ausgelassen; Abbruch im ersten Lauf startet den zweiten nicht). ADR 0021 nachgeführt. Damit ist die Grenze aus dem Kommentar vom 2026-12-12 („ein Muster wie `*.md` … versteckt die Tickets aber weiter“) behoben.
