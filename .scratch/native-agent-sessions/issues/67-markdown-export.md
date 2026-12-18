---
stage: build
---

# 67: M15 · Markdown mit Vorschau sicher exportieren

**What to build:** Eine ausdrücklich ausgewählte Austauschfassung im richtigen Worktree schreiben.

**Type:** task

**Blocked by:** 64

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Vor der Anbindung Formatversion, Pfad und bedeutungsfreie stabile Kennungen dokumentieren. Überschriften dürfen umbenannt werden. Kennungen sind im Vergleich eingeklappt.
- [ ] Vorschau und Datei schließen private Inhalte, Zugangsdaten, interne Pfade, Rechte und ungewählte Auszüge aus. Auch die alte Vergleichsseite bleibt nach Entzug geschützt.
- [ ] Zielwechsel, Linktausch, externe Änderung und Widerruf zwischen Vorschau und Bestätigung brechen den Schreibversuch ab. Ungewissen Ausgang vor Wiederholung abgleichen.
- [ ] Verknüpfen, Abbrechen und Vorschau erzeugen keine Datei. Nur bestätigten Stand exportieren, nie automatisch stagen, committen oder pushen. Geänderte Fremdfassung bis zum Abgleich schützen.

## Comments

Welle 4 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D05, D15, D17, D26, D27, D29, D44](../specs/m15-entscheidungen.md) · Dachkriterien 39.36, 39.43

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

Welle 0 · Die [Dateiprüfung](../research/m15/48-projekt.md) trennt Versionsvergleich und Ersetzen. Einen konkurrierenden Wechsel genau dazwischen als Gegenprobe aufnehmen. Keine stillen Überschreibungen.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 9 (06cdc79ce bis e37f193e9, Merge des Feature-Branchs 2aafc520f, Merge 9da8fc586), Prüfung am Ende. Datei `.minimap/contexts/<id>.md`, Format 1 (`docs/arbeitsstaende-austausch.md`), Schemaschritt 12 (`exchanges`, nur Prüfsummen und Fassungen). Teilweise: Zugangsdaten im Eintragstext werden nicht erkannt; Wettlauf zwischen Prüfung und Umbenennen im echten Dateisystem nicht belegbar. Geschützte Datei ohne Ausweg bis 68.
