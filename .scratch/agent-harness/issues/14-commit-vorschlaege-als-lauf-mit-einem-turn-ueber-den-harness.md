---
stage: verify
---

# 14: Commit-Vorschläge als Lauf mit einem Turn über den Harness

**What to build:** Der Vorschlag einer Commit-Nachricht läuft nicht mehr direkt über `CliCalls`, sondern als Lauf mit einem Turn über den Harness.

**Type:** task

**Blocked by:** 13

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 72

**Anforderungen:** A6

## Abnahmekriterien

- [x] Der Vorschlag entsteht über den Harness, steht im Session-Register und hat eine Zeitgrenze.
  - Prüfung: standard · Test mit dem Fake-Anbieter · manual
  - Beleg: test · Der Test des Commit-Turns belegt Herkunft, Ergebnis, Zeitgrenze und erneute Kontoprüfung vor stdin. · 1017b28cc5
- [x] Der Text des Vorschlags und sein Verhalten bei einem Fehler sind unverändert.
  - Prüfung: standard · Bestehende Tests der Commit-Vorschläge laufen · manual
  - Beleg: test · Die Tests des Git-Vorschlags, der Git-Aktionen und der aufgezeichneten Aufrufe prüfen Text und Fehler. · 1017b28cc5
- [x] Der Lauf erscheint nicht als Zeile in der Session-Liste des Fensters.
  - Prüfung: review · Komponententest der Liste · manual
  - Beleg: test · Die echte Liste am Tor mit demselben Register enthält während und nach dem Turn nur den vorhandenen Chat. Die Tests der Fensterkomponente SessionTree sind grün. · 1017b28cc5

## Comments

### 27.12.2026 · Commit-Vorschlag im Harness

- `2e55c5be53` gibt der Git-Erweiterung nur `commitTurns(folder)` anstelle von `claudeCalls` und `unattendedAccount`. Der Kern prüft das Standardkonto vor dem Diff und seine Freigabe nochmals vor dem Start. Die Git-Leiste behält Auswahl des Diffs, Prompt, Abbruch und Sperre je Ordner.
- `tests/unit/main/app/commit-turn.test.ts` prüft den Registereintrag während des Laufs und danach, die Zeitgrenze von 60 Sekunden, Fehler, nachträglichen Abbruch und Entzug der Freigabe. Der Test fragt während und nach dem Turn die Liste des Fensters am Tor ab. Der Adapter setzt die Frist in `claude-print-process.ts` durch.
- Claude erhält wie bei der unabhängigen Prüfung `--no-session-persistence`, damit kein Transkript in die Liste gelangt. Die beiden Aufzeichnungen für das erste und das weitere Konto ändern nur dieses Argument. Eine nicht unterstützte CLI bleibt ein Fehler, ohne zweiten Aufruf mit Speicherung. Frühere Proben mit Claude Code 2.1.353 und 2.1.355 stehen in [Agentenwerkzeuge](../../agentenwerkzeuge/spec.md) und [Ein Server](../../agenten-zugriff/research/ein-server/ergebnis.md).
- Linux auf `2e55c5be53` mit einem Worker, 182 Tests in acht Dateien bestanden. Dazu gehören die bisherigen Tests für Git-Leiste, Vorschlag, Konten und CLI-Aufzeichnungen sowie die Prüfung der Kernzugriffe. Kein eigener Lauf mit installierter Claude-CLI, unter Windows oder macOS.
- Nach der Gegenprüfung trennt der Eintrag den geöffneten Unterordner vom Arbeitsordner des Git-Aufrufs. Vor dem ersten Byte auf stdin prüft der Harness noch einmal Abbruch und Freigabe für beide Orte. Bei Ablehnung bleibt der konkrete Grund erhalten. Der Listentest verwendet `environmentList` mit demselben Register und einem vorhandenen Chat. Nur dieser Chat erscheint während und nach dem Turn. Linux, ein Worker, 32 Tests in `app/commit-turn.test.ts`, `sessions/sessions.test.ts` und `git/commit-suggest.test.ts` bestanden.
- Linux, `d081105b24`: 133 Tests in fünf Dateien einschließlich SessionTree bestanden. Die abschließende Paketprüfung steht aus.

- Nachprüfung vom 27. Dezember zu `989e6325d4`. 1500 Regeltests bestanden. Die Leitung hat die beiden Zeitüberschreitungen in `agent-pause.test.ts` mit verlängerter Wartefrist zweimal geprüft, jeweils 14 von 14 bestanden. Die [Architektur](../../../docs/architecture.md) nennt die unterstützte Mindestversion für den Commit-Vorschlag. Die früheste hier belegte Probe mit der Option lief mit Claude Code 2.1.353.
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
