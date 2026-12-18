# 62: Import-Dialog im Feature Backlog

**What to build:** „Anforderungen importieren …“ im Menü der Kopfzeile des Feature Backlogs öffnet den abgenommenen Dialog aus 61, merkt die Zuordnung lokal je Ordner und schreibt über 60 ([Spec](../specs/anforderungen-importieren.md), Entscheidungen 11, 12).

**Type:** task

**Blocked by:** 60, 61

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Der Eintrag steht im Menü der Kopfzeile des Feature Backlogs und in der Suche als Aktion; die Quelle wird mit dem Ordnerdialog des Systems gewählt.
  - Prüfung: standard · Komponententest und Live-Prüfung · manual
- [ ] Der Dialog entspricht dem Clickdummy aus 61; Vorschau vor dem Schreiben, „Importieren“ erst danach aktiv.
  - Prüfung: review · Live-Prüfung mit der Fixture · manual
- [ ] Felder und Zuordnungen werden lokal je Ordner gemerkt und beim nächsten Öffnen vorbelegt, nicht in `.minimap/workflow.json`.
  - Prüfung: standard · Unit-Test der Einstellung · manual
- [ ] Nach dem Import zeigt das Feature Backlog die neuen Epics und Features ohne Neuladen; bei 700 Dateien bleibt die Oberfläche bedienbar und zeigt den Fortschritt als Wort.
  - Prüfung: standard · Live-Prüfung mit erzeugter Quelle · manual
- [ ] Eine E2E-Journey importiert die Fixture und öffnet ein Board mit den Tickets.
  - Prüfung: standard · E2E grün in der CI · manual

## Comments
