# 391: Das Protokoll des Servers kommt im Journal an

**What to build:** Läuft der Server als Dienst, stehen seine Protokollzeilen im Journal des Systems, wie es die Anleitung verspricht.

**Type:** task

**Status:** needs-triage

Verwandt: 311 (Fehler als Ereignisse), 366, architecture/120

Prüfung: [12-Factor, Server ohne Fenster](../../../docs/twelve-factor.md#server-ohne-fenster), Faktor XI

## Befund

Gelesen auf `115c11bda4`, gemessen am 29.12.2026 am Rechner des Nutzers.

- Der Kern schreibt jede Zeile als JSON auf stdout und in `main.log`. Dieses stdout ist aber die Leitung zur CLI: `heard` in `src/main/app/minimap-serve.ts` nimmt nur Ereignisse an und verwirft jede andere Zeile.
- Von stderr des Kerns behält die CLI nur die letzten 4000 Zeichen und zeigt sie, wenn der Start scheitert (`src/main/adapters/core-launcher.ts`).
- `docs/howto/minimap-als-dienst.md` nennt `journalctl --user -u minimap.service`. Dort stehen damit nur die wenigen Sätze der CLI, keine Fehler und keine Hänger.
- `main.log` beginnt ab 1 MiB neu und behält eine vorige Datei. Für einen Server, der Wochen läuft, kann das kurz sein.

## Abnahmekriterien

- [ ] Als Dienst gestartet gibt `minimap serve` jede Protokollzeile des Kerns unverändert weiter; am interaktiven Terminal stören sie Rückfragen und Befehle nicht.
  - Prüfung: standard · Test mit und ohne Terminal · manual
- [ ] Eine Protokollzeile kann nie als Ereignis des Kerns gelten und kein Ereignis verdrängen.
  - Prüfung: critical · Test mit einer Zeile, die wie ein Ereignis aussieht · manual
- [ ] Ein langsamer Leser hält den Kern nicht an.
  - Prüfung: critical · Test mit einem Leser, der nicht liest · manual
- [ ] Was nie im Protokoll steht (Zugangscode, Tokens, Inhalte), steht auch nicht im Journal.
  - Prüfung: critical · Test je Art · manual

## Comments
- 30.12.2026, aus 482: Der erste Befund stimmt so nicht. Ohne Fenster schreibt der Kern sein Protokoll nur in `main.log` (`prepareProcess` in `src/main/app/app-entry.ts`), auf stdout stehen nur Ereignisse. Das Menü im Terminal liest darum die Datei mit (`src/main/adapters/log-tail.ts`); für das Journal wäre das derselbe Weg, ohne dass ein langsamer Leser den Kern anhält.
