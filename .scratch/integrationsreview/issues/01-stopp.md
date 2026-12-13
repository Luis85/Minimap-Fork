# 01: Neustart wartet auf das Ende der alten Wirkung

**What to build:** Nach Stopp kann derselbe Shell-Schritt zweimal gleichzeitig laufen.

**Type:** bug

**Status:** needs-triage

[IR-01](../specs/befunde.md) · P0 · BPMN · Fehler · 2–4 PT · Sicherheit hoch · Vor Merge ja

## Was passiert

Nach Stopp kann derselbe Shell-Schritt zweimal gleichzeitig laufen.

## Was passieren sollte

Abgleich und Neustart im Hauptprozess an das bestätigte Ende aller betroffenen Wirkungen binden.

## Schritte zum Nachstellen

Einen lokalen Befehl im Ersatzprozess offen halten. Stoppen, als fehlgeschlagen abgleichen und neu starten. Probe A erreichte zwei Aufrufe vor dem ersten Prozessende.

src/main/workflows/monitor/index.ts:173–195, dispatch.ts:147–165 und src/shared/workflows/engine/index.ts:112–125,151–157. Abgleich prüft aktive Wirkungen nur nach cancel. restart zweigt davor ab. Das Journal trennt Lauf-IDs.

## Abnahmekriterien

- [ ] Ein Regressionstest reproduziert den Fehler vor der Korrektur. Danach bestehen Test und Nachstellfolge.
- [ ] Bei stop und cancel mit offenem Eltern- oder Kindprozess bleiben Abgleich und Neustart auch im zweiten Fenster gesperrt.
- [ ] Nach Exit und Klärung startet genau ein neuer Lauf. Unklare externe Wirkungen bleiben klärungsbedürftig.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Keine zwingende Vorarbeit innerhalb dieses Bereichs. [Prüfstand und Belege](../specs/pruefprotokoll.md).
