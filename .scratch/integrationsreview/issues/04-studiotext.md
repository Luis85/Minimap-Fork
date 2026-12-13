# 04: Kommentar beim Schließen seines Studio-Tabs schützen

**What to build:** Ein ungesendeter Kommentar verliert seinen gespeicherten Kontext oder verschwindet nach Neustart.

**Type:** bug

**Status:** needs-triage

[IR-04](../specs/befunde.md) · P0 · Studio · Fehler · 1–2 PT · Sicherheit hoch · Vor Merge ja

## Was passiert

Ein ungesendeter Kommentar verliert seinen gespeicherten Kontext oder verschwindet nach Neustart.

## Was passieren sollte

Bei Schließen und Wechsel den Ursprung sichern oder Speichern, Verwerfen und Abbrechen anbieten.

## Schritte zum Nachstellen

Im einzigen Tab Text eingeben und den Tab schließen. Probe D erhielt draft null. Bei zwei Tabs kann der Index nun auf den Nachbarn zeigen.

src/renderer/src/stores/browser-tabs.ts:70–89,233–250,327–333 und components/browser/BrowserTabBar.vue:42–45. Die Indexkorrektur greift nur links vom Entwurf. studio-notes.ts:235–248 hält die ursprüngliche Notizidentität.

## Abnahmekriterien

- [ ] Ein Regressionstest reproduziert den Fehler vor der Korrektur. Danach bestehen Test und Nachstellfolge.
- [ ] Letzter, linker, eigener und rechter Tab sind mit Text und Aufnahme abgedeckt. Abbruch verändert nichts.
- [ ] Nach Wiederöffnung stimmen Prototyp, Route und Text. Nur ausdrücklich verworfene Entwürfe fehlen.

## Comments

Nur Vorschlag aus dem [Integrationsreview](../specs/verbesserungsplan.md). Keine zwingende Vorarbeit innerhalb dieses Bereichs. [Prüfstand und Belege](../specs/pruefprotokoll.md).
