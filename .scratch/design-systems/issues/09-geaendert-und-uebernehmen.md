---
stage: build
---

# 09: „Designsystem geändert“, Übernehmen und Ignorieren

**What to build:** Prototypen zeigen „Designsystem geändert“; „Übernehmen“ und „Auf alle übernehmen“ gehen als Auftrag mit Vorschau an die Sessions, „Ignorieren“ mit Rückgängig, „Wählen …“ wechselt das Designsystem (D11, D12, D17, D18, D27, D28, D30, D33).

**Type:** task

**Blocked by:** 04, 07

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [ ] Leiste am Prototyp: Designsystem mit „Wählen …“; bei Abweichung des Hashes „Designsystem geändert“ mit „Ignorieren“ und „Übernehmen“ (D17).
  - Prüfung: test · erfüllt wie beschrieben · studio
- [ ] Übernehmen über eine Vorschau wie `StudioHandoffPreview`: senden, einreihen, fortsetzen und senden, ohne Session; danach Ergebniszeile; wartende Aufträge mit „Zurückhalten“; nach Neustart nie automatisch gesendet (D27, N5).
  - Prüfung: review · Zustellung folgt der Studio-Warteschlange · studio
- [ ] Auftragsdateien verknüpfter Prototypen enthalten die Verweiszeile „Designsystem: `<pfad>/DESIGN.md`, verbindlich“ (D12).
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] Ergebnis eines Übernehmen-Auftrags setzt den Hash; Ignorieren setzt ihn mit „Ignoriert · Rückgängig“ bis zum Verlassen des Tabs (D17, D30).
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] Wählen und Wechseln ersetzen den Token-Block, lassen den Prototyp auf „geändert“ (D28); „Designsystem wählen“ zeigt den aktuellen Wert vorgewählt.
  - Prüfung: test · erfüllt wie beschrieben · studio
- [ ] Ohne Session bleibt „geändert“ mit „Neue Session …“; „Auf alle übernehmen (n)“ zählt nur Prototypen mit Session (D27); Worktree sperrt nicht (D33).
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 5 (d3c659a28, ea8e4ea6c, 9f0102a15, 623a037b2, f8f3392a8), Prüfung am Ende. Entscheidungen des Schreibers: Ergebnis = Text unter „## Ergebnis“ oder Lauf `done`; Verweiszeile aus einem Worktree als relativer Pfad (S5 verbietet Maschinenpfade); Entfernen der Verknüpfung lässt den Token-Block in der Datei.
