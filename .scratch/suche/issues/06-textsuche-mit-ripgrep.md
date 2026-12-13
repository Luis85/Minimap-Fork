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

- [ ] `@vscode/ripgrep` hinter einem Port im Hauptprozess, Binary über `asarUnpack` in den Paketen für Windows, macOS und Linux; Lizenz in der Lizenzliste.
- [x] Vertragseintrag `search.text`: Treffer gebündelt gestreamt, Abbruch bei neuer Eingabe; Start ab zwei Zeichen mit kurzer Verzögerung.
- [x] `.gitignore` beachtet, `.git` und `node_modules` übersprungen, `.scratch/` eingeschlossen.
- [x] Zeile: Datei, Zeilennummer, Ausschnitt mit Hervorhebung, je Datei gruppiert. Enter öffnet die Vorschau an der Zeile, bei Tickets die Ticket-Details.
- [x] Ohne lauffähiges Binary zeigt der Reiter einen Fehler, die übrige Suche geht.
- [ ] ADR 0021 bestätigt oder angepasst; Paketgröße vorher/nachher im Ticket.
- [x] Unit-Tests für Port, Bündeln und Abbruch; E2E: Text finden und an der Zeile öffnen.

## Comments
- 2026-12-12: AFK-fertig geprüft (ready-for-orchestrator). Auf Wunsch noch nicht übergeben: wartet auf die Abnahme des Klickdummys aus 01; danach Kriterien gegen den Dummy abgleichen und auf `ready-for-agent` setzen.
- 2026-12-12: Klickdummy abgenommen; im Lauf implement-feature auf `feature/suche` gebaut.
- 2026-12-12: Gebaut in Welle 2 und in `feature/suche` gemergt; Prüfung am Ende des Laufs. Offen: Paketbau (Unpack, Paketprüfungen, Größe vorher/nachher), Abgleich der ripgrep-Lizenz mit dem Original.
- 2026-12-12: Prüfung am Ende des Laufs: `npm run check` mit Typprüfung, Lint, Format, Build, Budget und Qualität grün; Unit-Tests 8363 bestanden, 3 nur unter Last rot (ProjectSetup, claude-provider/turns), allein grün; `npm run quality:change` gegen 61a12688 ohne Befund; E2E fake 214 bestanden, 3 unter Last rot und allein grün, dazu 22b „Strg+F öffnet die Suche …“ nachgeführt und grün (Strg+F aus der Seitenleiste öffnet die Suche mit „Sessions“, wie im abgenommenen Klickdummy). In die Prüfspalte mit zwei offenen Kriterien. Offen (1): Paket nicht gebaut; Binary per `asarUnpack` in den Paketen für Windows, macOS und Linux und die Paketprüfungen ungeprüft, Lizenz von ripgrep nicht mit dem Original abgeglichen. Offen (6): ADR 0021 angenommen, aber Paketgröße vorher/nachher fehlt (im ADR nur die Größe der Binarys). Grenzen: Die Kürzung wird gemeldet (`truncated`/`complete`), aber nicht angezeigt, über 500 Zeilen fehlt jeder Hinweis; `.scratch/` ist als eigener Pfad eingeschlossen, ein Muster wie `*.md` in `.gitignore` versteckt die Tickets aber weiter.
