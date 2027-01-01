# 481: Das Standardterminal des Rechners geht mit der Shell auf

**What to build:** Startet das Handy eine Shell, öffnet Minimap am Rechner das Standardterminal des Systems, schon verbunden mit ihr.

**Type:** task

**Blocked by:** 479, 480

**Status:** needs-triage

Plan: [Gemeinsames Terminal](../specs/gemeinsames-terminal.md) · Entscheidungen 4, 8 und 9

**Anforderungen:** A2

## Abnahmekriterien

- [ ] Nach „Neues Terminal“ am Handy steht am Rechner ein Fenster des Standardterminals mit derselben Shell; Eingaben beider Seiten erscheinen auf beiden.
  - Prüfung: critical · Live-Prüfung unter Windows 11, macOS und Linux · manual
- [ ] Es gilt das Standardterminal des Systems. Unter Linux ist die Reihenfolge `xdg-terminal-exec`, `x-terminal-emulator`; eine Einstellung in Minimap geht überall vor.
  - Prüfung: standard · Test je Plattform mit vorhandenem und fehlendem Programm · manual
- [ ] Geht kein Fenster auf (kein Bildschirm angemeldet, kein Terminal gefunden), läuft die Shell weiter, und das Handy sagt es kurz.
  - Prüfung: critical · Test je Fall · manual
- [ ] „Am Rechner öffnen“ am Handy öffnet das Fenster später oder erneut, höchstens eines zugleich.
  - Prüfung: standard · Komponententest, Test am Hauptprozess · manual
- [ ] Programm und Argumente werden ohne Shell-Auswertung übergeben; vom Gerät stammt darin nur die geprüfte Kennung. Nur der Mensch am Rechner ändert die Einstellung.
  - Prüfung: critical · Test mit Sonderzeichen im Ordnernamen und mit fremder Kennung · manual

## Comments

- 30.12.2026: Angelegt aus dem Gespräch mit dem Nutzer.
- 30.12.2026: Kommt nach 480 und 514, siehe [Server als Engine](../specs/server-als-engine.md).
