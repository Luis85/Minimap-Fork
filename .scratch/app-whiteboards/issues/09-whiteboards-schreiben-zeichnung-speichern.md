# 09: Whiteboards schreiben: Zeichnung speichern

**What to build:** Eine Zeichnung lässt sich über Fenster, CLI und MCP als neues Whiteboard oder in eine vorhandene Datei speichern.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68, 08

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 116, 97, 107

**Anforderungen:** A2, A4, A11

Einträge (1): `whiteboards.save`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/c-whiteboards.md), Gruppe WH-2. Dieselben `.canvas`-Dateien erreicht auch `canvas.save` im Bereich Studio; beide schreiben über den Port `environment-files` gegen den gelesenen Stand.

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
- [ ] Eine vorhandene Datei überschreibt `whiteboards.save` nur gegen den gelesenen Stand (`version`), sonst antwortet es mit `changed`; eine neue Datei entsteht nur, wo nichts liegt (`exists`).
  - Prüfung: critical · Test je Ziel (`new`, `page`, `file`) und Grund · manual
- [ ] `version: null` bleibt die ausdrückliche Angabe zum Überschreiben ohne gelesenen Stand; `control` genügt dafür (E116).
  - Prüfung: critical · Test mit und ohne `version: null` · manual
- [ ] Neue Dateien legt der Kern am Speicherort aus `ENVIRONMENT.md` an (Feld `whiteboards`); der Aufrufer nennt dafür nie einen Pfad, und ein Ziel außerhalb der Umgebung antwortet mit `outside`.
  - Prüfung: critical · Test mit eigenem Speicherort und mit einem Pfad nach außen · manual

## Comments
