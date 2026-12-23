---
stage: build
---
# 14: Kontoname an der Session

**What to build:** Hat ein Anbieter mehr als ein Konto, nennen Kachel und Leseansicht das Konto der Session, und der Filter wählt nach Kontonamen.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q7, Q13, D6 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Hat der Anbieter mehr als ein Konto, nennt die Kachel den Kontonamen, sonst nicht (Q7). Eine E-Mail-Adresse erscheint nie.
  - Prüfung: standard · Komponententest beide Fälle · studio
- [ ] Die Leseansicht nennt das Konto nach derselben Regel.
  - Prüfung: standard · Komponententest beide Fälle · studio
- [ ] Der vorhandene Filter „Konto N“ zeigt bei registrierten Konten den Kontonamen. Ohne registriertes Konto bleibt die Nummer.
  - Prüfung: standard · Test des Filters · studio
- [ ] Umbenennen und Entfernen eines Kontos wirken ohne Neustart auf Kachel und Filter.
  - Prüfung: standard · Store-Test · manual
- [ ] Alle Texte kommen aus dem Katalog, auf Deutsch und Englisch.
  - Prüfung: standard · Katalogtest · manual

## Comments

2026-12-23: Aus 03 herausgelöst (D6).

2026-12-23: Gebaut in Welle 5, Prüfung am Ende. Commits `00c32213c`, `bc65d0e6a`. Heißt ein Konto wie sein Anbieter, steht der Name nur einmal da. Der Filter „Konto“ führt Terminal-Sessions und Chats eines Kontos unter einem Eintrag, Anbieterfilter und Gruppierung führen alle Claude-Konten als einen Anbieter. Offen: Für `unreadAccounts` (Sessions eines Kontos nicht lesbar) gibt es noch keine Anzeige.
