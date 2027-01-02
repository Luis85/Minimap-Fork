# 480: `minimap terminal` und `minimap attach`: ein Terminal am Rechner als Client

**What to build:** `minimap terminal` startet am Rechner eine Shell im Server und verbindet sich mit ihr. In jedem Terminal des Rechners verbindet `minimap attach <id>` mit einer Shell, die Minimap hält. Sie verhält sich dort wie direkt gestartet, und das Handy schreibt weiter mit.

**Type:** task

**Blocked by:** 478, 510

**Status:** needs-triage

Plan: [Gemeinsames Terminal](../specs/gemeinsames-terminal.md) · Entscheidungen 1 bis 4 und 6

**Anforderungen:** A2, A3, A4

Der Weg führt über die lokale Tür der CLI (ADR 0034), nicht über das Netz.

## Abnahmekriterien

- [ ] `minimap terminal` startet die Shell des Nutzers im aktuellen Ordner und verbindet sich. Liegt der Ordner in keinem offenen Projekt, sagt der Befehl das und startet nichts. Läuft kein Server, nennt er `minimap serve --background`.
  - Prüfung: critical · Test je Fall, auch in einem Worktree · manual
- [ ] `minimap attach` ohne Kennung nimmt die einzige laufende Shell oder listet sie zur Wahl; mit Kennung verbindet es direkt.
  - Prüfung: standard · Test je Fall, auch ohne laufende Shell und ohne laufendes Minimap · manual
- [ ] Alle Tasten samt Strg+C, Strg+D und Strg+Z, Maus, Farben, Einfügen und Vollbildprogramme wirken wie in einer direkt gestarteten Shell.
  - Prüfung: critical · Live-Prüfung mit `vim` und `htop` unter Linux und macOS, mit PowerShell unter Windows · manual
- [ ] Größenänderungen des Fensters erreichen die Shell.
  - Prüfung: standard · Test unter `tests/pty/` · manual
- [ ] Fenster schließen oder eine genannte Tastenfolge trennt, ohne die Shell zu beenden. Endet die Shell, endet auch `attach` mit ihrem Code.
  - Prüfung: critical · Test je Fall · manual
- [ ] Nach jedem Ende, auch einem Absturz von Minimap, ist das Terminal wieder normal benutzbar.
  - Prüfung: critical · Test mit abgebrochenem Kern · manual
- [ ] `attach` verlangt ein interaktives Terminal und lehnt den Aufruf aus einer Session eines Agenten ab. Das Dokument nennt die Grenze: Ein Prozess im selben Benutzerkonto lässt sich damit nicht sicher aussperren.
  - Prüfung: critical · Test ohne TTY und mit der Umgebung eines Agenten · manual

## Comments

- 30.12.2026: Angelegt aus dem Gespräch mit dem Nutzer.
- 30.12.2026: Um `minimap terminal` erweitert ([Server als Engine](../specs/server-als-engine.md)). Eine neue Shell übernimmt keine Variablen, die nur im aufrufenden Terminal gesetzt sind.
