# 29: Im Chat nach abgelaufener Anmeldung weitermachen

**What to build:** Läuft die Anmeldung während eines Chats ab, steht die Anmeldekarte im Gespräch, und die Nachricht lässt sich danach mit einem Klick erneut senden.

**Type:** task

**Blocked by:** 26

**Status:** needs-triage

**Plan:** [Entwurf](../specs/konten.md) D22, D34 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Der Grund „abgemeldet“ zeigt die Karte im Gespräch, bei Claude und beim ChatGPT-Chat.
  - Prüfung: standard · Komponententest je Anbieter · studio
- [ ] Die Nachricht samt Anhängen bleibt erhalten und als „nicht gesendet“ gekennzeichnet, auch nach einem Neuladen.
  - Prüfung: review · Test mit Neuladen · manual
- [ ] Nach der Anmeldung sendet nichts von selbst. „Erneut senden“ sendet genau einmal; bei unklarem Ausgang sendet Minimap nicht erneut.
  - Prüfung: critical · Test mit Abbruch vor und nach dem Annehmen · manual
- [ ] Meldet sich ein anderes Konto an, fragt der Chat wie in D22.
  - Prüfung: review · Test mit anderer Kennung · manual

## Comments

2026-12-26: Beginnt nach der Abnahme von 25.
