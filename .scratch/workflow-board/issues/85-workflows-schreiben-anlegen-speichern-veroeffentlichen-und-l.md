---
stage: verify
---

# 85: Workflows schreiben: anlegen, speichern, veröffentlichen und löschen

**What to build:** Ein Aufrufer mit `control` legt Workflows an, speichert, kopiert, benennt um, archiviert, löscht, veröffentlicht eine Fassung, stellt eine Fassung als Entwurf wieder her und legt einen importierten Workflow als Entwurf an, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, 84

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (9): `workflows.importDraft`, `workflows.create`, `workflows.save`, `workflows.copy`, `workflows.rename`, `workflows.archive`, `workflows.remove`, `workflows.publish`, `workflows.restore`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B7. Präfix der Operationen: `workflows.*` (E146).

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `workflow-write-parity.test.ts`, `face-parity.test.ts` und `serve-core.workflow-writes.test.ts` (`tests/unit/main/app/`) grün: je Operation dieselben Dateien über Fenster und CLI · 13786790
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Einordnung in Commit 353deeea vor dem Bau: Kommentar im Ticket und Nachtrag in der Tabelle; am 27.12. nach dem Merge am Dienst nachgelesen, Wirkung und Stufe gelten weiter · 353deeea
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.workflow-writes.test.ts` grün: zwei Ordner, kein Fenster, der ganze Weg vom Entwurf zur Fassung, der fremde Ordner bleibt gleich · 13786790
- [x] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
  - Beleg: test · `workflow-write-parity.test.ts` grün: „Ansicht“, „Sehen“, „Steuern“, eigener Agent; Schreiben scheitert mittendrin, auch beim Umbenennen, und die Ablehnung zeigt auf das richtige Feld; dazu `entries.platform.test.ts` und `workflow-write-catalog.test.ts` · 13786790
- [x] `workflows.publish` legt eine unveränderliche Fassung an und überschreibt nie eine bestehende; ein zweites Veröffentlichen derselben Fassung antwortet mit einem geschlossenen Grund.
  - Prüfung: critical · Test: Die Datei der Fassung bleibt Byte für Byte gleich · manual
  - Beleg: test · `workflow-write-parity.test.ts` „eine Fassung ist unveränderlich“ und `serve-core.workflow-writes.test.ts` grün: Datei der Fassung Byte für Byte gleich, zweites Veröffentlichen `exists` · 13786790
- [x] Schreiben je Projekt läuft nacheinander (`serially`), auch über Fenster und CLI zugleich; zwei gleichzeitige Schreiber verlieren keine Änderung.
  - Prüfung: critical · Test mit zwei gleichzeitigen Schreibvorgängen · manual
  - Beleg: test · `workflow-write-parity.test.ts` „gleichzeitige Schreiber“ grün, Fenster und CLI zugleich; ohne die Warteschlange scheitern zwei der Fälle · 13786790

## Comments

- 2026-12-26, vor dem Bau am Dienst bestätigt: Wirkung, Stufe und Antwortform aller neun Einträge stimmen. Kennungen stehen im Nachtrag „Umzug der Gruppe B7“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md). Abweichungen mit Grund:
  - `workflows.importDraft` verlangt für ein persönliches Paket heute den Pfad der Umgebung als Bestätigung. Eine Operation nennt nie eine Umgebung; darum ist es ein Schalter, und die Route des Fensters übersetzt.
  - `workflows.remove` löscht endgültig und trägt `destructive`.
  - Die Warteschlange je Projekt entsteht heute mit den Routen. Der Dienst braucht dieselbe, damit Fenster, CLI, Skills und Einrichtung aufeinander warten; sie wandert darum in den Zusammenbau.
- 2026-12-26, gebaut (`ed781c81`):
  - Die Warteschlange `projectWrites` entsteht jetzt in `app/phases/windows.ts`. Bibliothek, Skills und Einrichtung nehmen dieselbe.
  - Eine Operation nennt danach Datei, Stand, Kennung und Fassung. Das Fenster liest das Dokument mit `workflows.open` und bekommt wie bisher `changed`, wenn es inzwischen jemand geändert hat.
  - Der Grund `conflict` der Bibliothek (eine andere Workflow-Datei ist nicht lesbar) heißt für Agenten `library-unreadable`; im Fenster bleibt er, wie er war. Ließ sich eine Datei nicht lesen oder schreiben, ist es `write-failed`, und die Einzelheit nennt sie.
- Grenze: `npm run workflows -- veroeffentlichen` ist ein eigener Prozess und wartet nicht in dieser Warteschlange. Über eine bestehende Datei schreibt auch er nicht; zwei Fassungen mit demselben Namen, aber verschiedenem Inhalt könnten zugleich entstehen, und dann gilt keine davon (`binding`). So war es schon vorher.
- Nicht geprüft: E2E, die laufende App, `npm run budget`, Windows und macOS. Rot blieben `git-panel-native`, `package-sources` (dieser Container) sowie `tests/lint/wege-in-den-auftrag.test.ts` und `tests/lint/zustandsquellen.test.ts` (`src/main/workflow/runs/index.ts` steht nicht in der Liste). Beide Listen berühren dieses Ticket nicht.
- 2026-12-27, auf den gemeinsamen Stand (`bfbdef87c6`) gehoben, alle Kriterien dort neu belegt (`13786790`). Angepasst: `exists` hat im Katalog die Klasse `conflict`, weil ein Grund überall dieselbe hat. Ein gekoppeltes Gerät erreicht keine der neun Operationen. Keine gibt etwas frei: Rechte (`workflows.grant`) und Freigaben im Lauf (`workflows.answer`, E317) bleiben beim Menschen.
- 2026-12-27, Befund behoben (`17e23eea`): `workflows.rename` zeigte bei einem vergebenen, unerlaubten oder nicht schreibbaren neuen Namen auf `/file` und nannte die Quelle. Jetzt zeigt es auf `/next` und nennt den neuen Namen; ein veralteter Stand bleibt bei `/file`. Test: `workflow-write-parity.test.ts` „zeigt die Ablehnung auf /next“. Auch das Fenster bekommt in `entry` jetzt den neuen Namen statt der Quelle, wie schon beim Kopieren.
- Nicht geprüft am 27.12.: E2E, die laufende App, `npm run budget`, Windows und macOS.
