# 10: Kontext im Chat sehen und aufräumen

**What to build:** Zähler über dem Feld und „Im Chat“ im Menü zeigen, was der Agent schon hat und wie voll der Kontext ist.

**Type:** task

**Blocked by:** 07, 09

**Status:** needs-triage

Plan: [Ein Composer, ein Verlauf](../specs/ein-composer.md)

Füllstand, Verdichten und Fortsetzen gibt es schon; hier bekommen sie einen gemeinsamen Platz.

## Abnahmekriterien

- [ ] Die Zähler nennen Dateien, Tickets und Pull Requests aus dem Chat. Ohne solche fehlen sie.
  - Prüfung: standard · Komponententest
- [ ] „Im Chat“ nennt jeden Eintrag und den Füllstand, den der Anbieter meldet. Meldet er keinen, steht keiner da.
  - Prüfung: critical · Komponententest
- [ ] „Platz schaffen“ und „In neuem Chat fortsetzen“ gehen von dort aus.
  - Prüfung: standard · Komponententest

## Comments
