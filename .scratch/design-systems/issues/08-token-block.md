---
stage: build
---

# 08: Token-Block in verknüpften Prototypen

**What to build:** Minimap ersetzt in verknüpften Prototypen deterministisch den Block `<style data-design-system>` mit den `--ds-*`-Variablen, nur wenn die Session frei ist, sonst „Tokens warten“ (D16, D23).

**Type:** task

**Blocked by:** 03, 04

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [ ] Nur der markierte Block wird ersetzt, der Rest der Datei bleibt byte-gleich; Ziel ist die Quellwurzel nach S12 (D16).
  - Prüfung: test · Datei außerhalb des Blocks unverändert · manual
- [ ] Geschrieben wird nur bei Session *frei* oder ohne Session, immer mit `expect` auf den Hash; sonst „Tokens warten“ und erneuter Versuch beim nächsten *frei* (D23).
  - Prüfung: review · nie zwei Schreiber zugleich · manual
- [ ] Ungültige Tokens schreiben nichts (D20).
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] „Tokens warten“ als Wort an Prototyp und Spalte.
  - Prüfung: test · erfüllt wie beschrieben · studio
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 3 (12c187912, 8a400a7d1), Prüfung am Ende. „Tokens warten“ ist als Daten da (`snapshot.tokensWaiting`, Katalog); sichtbar wird es mit 07 und 10.
