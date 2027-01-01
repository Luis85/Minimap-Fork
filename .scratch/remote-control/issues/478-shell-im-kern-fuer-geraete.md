# 478: Der Kern hält eine Shell, die ein Gerät startet und bedient

**What to build:** Ein gekoppeltes Gerät mit „Zusatzrechte“ startet eine Shell im Projekt, liest ihre Ausgabe als Strom, tippt hinein und beendet sie. Sie gehört dem Kern und läuft ohne Fenster und ohne Verbindung weiter.

**Type:** task

**Status:** ready-for-agent — vom Nutzer zurückgestellt, Bau später

Plan: [Gemeinsames Terminal](../specs/gemeinsames-terminal.md) · Entscheidungen 1 bis 8 · Verwandt: sessions/77 (Kern hält direkte Terminals), sessions/119 (Shells sind keine Sessions), agenten-zugriff/60 (`remote.screen`, `remote.input`)

**Anforderungen:** A1, A3, A4

## Befund

- `remote.screen` und `remote.input` kennen nur Sessions, die ein offenes Fenster zeigt (`src/main/device-sessions/terminal.ts`).
- Eine Shell endet mit dem Bereich ihres Fensters (`src/main/terminal/CLAUDE.md`). Den Besitz entscheidet `next` in `src/shared/terminal/terminal-lifecycle.ts`.

## Abnahmekriterien

- [ ] Ein Gerät startet, listet, liest, beschreibt und beendet Shells nur mit „Zusatzrechte“. Entzug des Rechts trennt es sofort; die Shell läuft weiter.
  - Prüfung: critical · Test je Weg direkt mit und ohne Recht, Entzug mitten im Strom · manual
- [ ] Agenten, MCP und Client-Tokens können keinen dieser Wege aufrufen und sehen sie nicht im Katalog.
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Die Shell startet im Ordner des Projekts oder in einem seiner Worktrees. Das Gerät nennt eine Kennung, nie einen Pfad.
  - Prüfung: critical · Test mit fremder Kennung und mit Pfad · manual
- [ ] Ohne Fenster und ohne Verbindung läuft sie weiter. Wer sich verbindet, bekommt erst die gehaltene Ausgabe, dann die laufende, ohne Lücke und ohne Dopplung; der Puffer ist begrenzt.
  - Prüfung: critical · Neue Fälle in `fixtures/terminal-lifecycle/cases.json`, Test mit getrennter Verbindung · manual
- [ ] Tippen zwei Verbindungen, kommen alle Eingaben an, je Sendung ungeteilt, auch bei laufender Ausgabe. Eine nach Verbindungsabbruch wiederholte Sendung wird nicht doppelt geschrieben.
  - Prüfung: critical · Test mit zwei Verbindungen und Wiederholung · manual
- [ ] Eine langsame oder tote Verbindung hält weder die Shell noch die andere Seite auf.
  - Prüfung: critical · Test mit einer Verbindung, die nichts bestätigt · manual
- [ ] Größe nach Entscheidung 3, auch wenn die Verbindung am Rechner kommt und geht.
  - Prüfung: standard · Test je Wechsel · manual
- [ ] Beim Beenden von Minimap nennt die Rückfrage diese Shells; danach bleibt kein Prozess von ihnen übrig. Beim Schließen eines Fensters zählen sie nicht.
  - Prüfung: critical · Tests unter `tests/unit/main/quit/` und `tests/pty/` · manual
- [ ] Shells aus dem Fenster verhalten sich wie vorher.
  - Prüfung: standard · Bestehende Fälle laufen unverändert · manual
- [ ] Ein Nachtrag zu ADR 0053 nennt die freie Shell und ihre Folgen; der Text am Schalter „Zusatzrechte“ sagt, dass er Befehle auf dem Rechner ohne Rückfrage erlaubt. Geräte, die das Recht schon haben, bekommen Shells erst nach einer Bestätigung am Rechner.
  - Prüfung: critical · Test mit altem Gerätebestand; Dokument im Diff · manual

## Comments

- 30.12.2026: Angelegt aus dem Gespräch mit dem Nutzer. Die Bestätigung für schon berechtigte Geräte im letzten Kriterium hat der Nutzer am selben Tag angenommen.
- 30.12.2026: Vom Nutzer freigegeben, wird als erstes Ticket gebaut, vor sessions/77.
- 30.12.2026: Vom Nutzer zurückgestellt („Wir brauen das später“).
- 30.12.2026: Teil von [Server als Engine](../specs/server-als-engine.md). Auch ein Terminal am Rechner startet Shells (480), und das Fenster zeigt sie (514). Der Kern trägt darum mehrere Clients am Rechner; die Größe folgt 514.
