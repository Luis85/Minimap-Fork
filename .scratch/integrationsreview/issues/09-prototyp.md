# 09: Studio-Start an einen zustellbaren Prototyp binden

**What to build:** Ungeeignete Ziele vor dem Start mit Grund sperren oder den gemeinsamen Startbeleg bis zur Zuordnung durchreichen. Die Chat-Zustellung bleibt Studio 23.

**Type:** task

**Status:** needs-triage

[IR-09](../specs/befunde.md) · P1 · Studio und Anbieter · Integrationslücke · 2–3 PT · Sicherheit hoch · Vor Merge ja

## Auswirkung

Bei bevorzugtem Chat oder direktem Terminal kann ein Agent starten, ohne dass der erwartete Prototyp verknüpft wird.

## Ziel

Ungeeignete Ziele vor dem Start mit Grund sperren oder den gemeinsamen Startbeleg bis zur Zuordnung durchreichen. Die Chat-Zustellung bleibt Studio 23.

## Schritte zum Nachstellen

Aus Studio einen Prototyp mit vorbelegtem nativem oder direktem Ziel beginnen. Beide Wege verlassen submit vor dem Ereignis start.

src/renderer/src/stores/studio.ts:242–278, components/dialogs/NewSessionDialog.vue:141–189, EnvironmentDialogs.vue:87–94 und src/main/studio/handoff-queue.ts:185–188,283–284. Nur der herkömmliche Start erreicht expectStart.

## Abnahmekriterien

- [ ] Drei Zielarten und Abbruch prüfen. Pro bestätigtem unterstütztem Start genau ein zugeordneter Prototyp, sonst null Prozesse.
- [ ] Bestehende ungeeignete Ziele sind vor der Zuweisung erkennbar. Kein stiller Wechsel des Anbieters.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Keine zwingende Vorarbeit innerhalb dieses Bereichs. [Prüfstand und Belege](../specs/pruefprotokoll.md).
