# 19: Menschen, Prompts und Agenten binden

**What to build:** Der Inspektor zeigt Eingaben, Rolle, Profilfassung, Betriebsart, Entscheidungsausgänge, Inbox und Sessionziel einer Aufgabe.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 17, 18

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein Prompt in einer interaktiven Session und ein verwalteter Agent bleiben unterscheidbar. Belegte Ziele warten mit Grund und vermeiden einen zweiten Schreiber.
  - Prüfung: critical · Bei Belegung bleibt der zweite Schreiber gesperrt · manual
- [ ] Eine Rückfrage trägt Lauf, Schritt, Optionen und Ausgangsfassung. Empfang, Antwort, Ablehnung und tatsächlicher Abschluss sind verschiedene Zustände.
  - Prüfung: critical · Die Inbox weist Empfang und Abschluss getrennt aus · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Ablauf mit einer belegten Session, zwei Antwortversuchen und einem widerrufenen Agentenprofil · manual

## Comments
