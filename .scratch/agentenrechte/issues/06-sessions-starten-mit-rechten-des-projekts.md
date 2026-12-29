# 06: Chats starten nur mit den Rechten des Projekts

**What to build:** Jeder Chat aus Minimap bekommt beim Start genau die Werkzeuge, die sein Projekt erlaubt; alles Eigene des Anbieters ist aus.

Plan: [Rechte und Werkzeuge der Agenten](../spec.md)

**Type:** task

**Blocked by:** 04, 05

**Status:** needs-triage

## Abnahmekriterien

- [ ] Bei „Nichts“ kann der Agent antworten, aber keine Datei lesen und keinen Befehl ausführen.
  - Prüfung: critical · Test je Anbieter gegen die gemeldeten Werkzeuge · manual
- [ ] Meldet ein Anbieter ein Werkzeug, das nicht erlaubt ist, beginnt der Lauf nicht, und der Grund steht im Chat.
  - Prüfung: critical · Test mit Ersatz-CLI · manual
- [ ] Nimmt der Nutzer ein Recht zurück, gilt das in laufenden Chats spätestens beim nächsten Aufruf eines Werkzeugs.
  - Prüfung: critical · Test · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
