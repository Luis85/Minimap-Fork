# 85: Workflows schreiben: anlegen, speichern, veröffentlichen und löschen

**What to build:** Ein Aufrufer mit `control` legt Workflows an, speichert, kopiert, benennt um, archiviert, löscht, veröffentlicht eine Fassung, stellt eine Fassung als Entwurf wieder her und legt einen importierten Workflow als Entwurf an, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, 84

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (9): `workflows.importDraft`, `workflows.create`, `workflows.save`, `workflows.copy`, `workflows.rename`, `workflows.archive`, `workflows.remove`, `workflows.publish`, `workflows.restore`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B7. Präfix der Operationen: `workflows.*` (E146).

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
- [ ] `workflows.publish` legt eine unveränderliche Fassung an und überschreibt nie eine bestehende; ein zweites Veröffentlichen derselben Fassung antwortet mit einem geschlossenen Grund.
  - Prüfung: critical · Test: Die Datei der Fassung bleibt Byte für Byte gleich · manual
- [ ] Schreiben je Projekt läuft nacheinander (`serially`), auch über Fenster und CLI zugleich; zwei gleichzeitige Schreiber verlieren keine Änderung.
  - Prüfung: critical · Test mit zwei gleichzeitigen Schreibvorgängen · manual

## Comments

- 2026-12-26, vor dem Bau am Dienst bestätigt: Wirkung, Stufe und Antwortform aller neun Einträge stimmen. Kennungen stehen im Nachtrag „Umzug der Gruppe B7“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md). Abweichungen mit Grund:
  - `workflows.importDraft` verlangt für ein persönliches Paket heute den Pfad der Umgebung als Bestätigung. Eine Operation nennt nie eine Umgebung; darum ist es ein Schalter, und die Route des Fensters übersetzt.
  - `workflows.remove` löscht endgültig und trägt `destructive`.
  - Die Warteschlange je Projekt entsteht heute mit den Routen. Der Dienst braucht dieselbe, damit Fenster, CLI, Skills und Einrichtung aufeinander warten; sie wandert darum in den Zusammenbau.
