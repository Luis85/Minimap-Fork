---
stage: build
---
# 06: Textsuche mit ripgrep

**What to build:** Der Reiter „Text“ durchsucht Dateiinhalte (ripgrep) sowie Ticket- und Spec-Markdown im offenen Ordner, gestreamt und abbrechbar; Enter öffnet die Vorschau an der Fundstelle.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [App-Suche](../specs/app-suche.md), Q5, Q17, Q22, Q23, Q31, Q32. Entscheidung: [ADR 0020](../../../docs/adr/0020-textsuche-mit-ripgrep.md) (Entwurf).

## Abnahmekriterien

- [ ] `@vscode/ripgrep` hinter einem Port im Hauptprozess, Binary über `asarUnpack` in den Paketen für Windows, macOS und Linux; Lizenz in der Lizenzliste.
- [ ] Vertragseintrag `search.text`: Treffer gebündelt gestreamt, Abbruch bei neuer Eingabe; Start ab zwei Zeichen mit kurzer Verzögerung.
- [ ] `.gitignore` beachtet, `.git` und `node_modules` übersprungen, `.scratch/` eingeschlossen.
- [ ] Zeile: Datei, Zeilennummer, Ausschnitt mit Hervorhebung, je Datei gruppiert. Enter öffnet die Vorschau an der Zeile, bei Tickets die Ticket-Details.
- [ ] Ohne lauffähiges Binary zeigt der Reiter einen Fehler, die übrige Suche geht.
- [ ] ADR 0020 bestätigt oder angepasst; Paketgröße vorher/nachher im Ticket.
- [ ] Unit-Tests für Port, Bündeln und Abbruch; E2E: Text finden und an der Zeile öffnen.

## Comments
- 2026-12-12: AFK-fertig geprüft (ready-for-orchestrator). Auf Wunsch noch nicht übergeben: wartet auf die Abnahme des Klickdummys aus 01; danach Kriterien gegen den Dummy abgleichen und auf `ready-for-agent` setzen.
- 2026-12-12: Klickdummy abgenommen; im Lauf implement-feature auf `feature/suche` gebaut.
- 2026-12-12: Gebaut in Welle 2 und in `feature/suche` gemergt; Prüfung am Ende des Laufs. Offen: Paketbau (Unpack, Paketprüfungen, Größe vorher/nachher), Abgleich der ripgrep-Lizenz mit dem Original.
