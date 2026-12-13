# 10: Automatischen zweiten Start unter macOS und Windows klären

**What to build:** Fensterschluss, Reservierungsende und Startgrund getrennt beobachten. Testisolation von echtem Wiederanlauf unterscheiden.

**Type:** research

**Status:** needs-triage

[IR-10](../specs/befunde.md) · P1 · QA und Autopilot · Fehler im Prüflauf · 1–3 PT · Sicherheit hoch für Ausfall, Ursache offen · Vor Merge ja

## Auswirkung

Zwei CI-Läufe erreichen die Prüfung der automatischen Herkunft gar nicht.

## Ziel

Fensterschluss, Reservierungsende und Startgrund getrennt beobachten. Testisolation von echtem Wiederanlauf unterscheiden.

## Schritte zum Nachstellen

Beide Tests aus fake/30 direkt hintereinander auf macOS ausführen. Beim zweiten Start erscheint start-failed anstelle der Session-ID.

tests/e2e/fake/30-autopilot-start.e2e.mjs:64–69,89–123 verwendet dieselbe ID und denselben Worktree. Die Konsolidierung ergänzt startPage. Die Meldung zur Kurz-ID allein beweist keine Ursache.

## Abnahmekriterien

- [ ] Mit identischer sowie frischer ID die Abfolge je zehnmal unter macOS und Windows prüfen. Kein Start vor Freigabe und genau eine Kachel danach.
- [ ] Der ursprüngliche Test samt Herkunftswort bleibt aktiv. Vollständiger betroffener Abschnitt besteht ohne Retry.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Keine zwingende Vorarbeit innerhalb dieses Bereichs. [Prüfstand und Belege](../specs/pruefprotokoll.md).
