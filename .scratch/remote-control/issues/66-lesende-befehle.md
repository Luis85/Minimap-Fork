---
stage: build
---

# 66: Lesende Befehle ohne Rückfrage

**What to build:** Befehle, die nur lesen, laufen in nativen Chats ohne Rückfrage.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 12, 75

**Anforderungen:** A1

## Anlass

Vom Nutzer am 26.12.2026 zugesagt. „Für diese Session erlauben“ gilt nur für denselben Text, und der Agent schreibt fast jeden Befehl neu.

## Abnahmekriterien

- [ ] Befehle einer festen Liste (etwa `git status`, `git log`, `ls`) laufen ohne Rückfrage und stehen weiter im Verlauf.
  - Prüfung: standard · Unit-Test · manual
- [ ] Was sich nicht sicher zerlegen lässt, wird gefragt: Verkettung, Umleitung, eingesetzte Befehle, Variablen, unbekannte Schalter und Schalter, die schreiben oder ein Programm starten.
  - Prüfung: critical · Unit-Test mit Gegenbeispielen · manual
- [ ] Lesen außerhalb des Arbeitsordners wird gefragt.
  - Prüfung: critical · Unit-Test · manual

## Comments
