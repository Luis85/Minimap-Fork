---
stage: verify
---

# 271: Backlog steht vor Chats in der unteren Leiste

**What to build:** Die Reihenfolge der Reiter unten ist Startseite, Backlog, Chats, Inbox, Einstellungen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-080 · Verwandt: 222 (Backlog vor Inbox), 232 (Navigation luftiger)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Chats und Backlog nav items gehören getauscht“

**Nutzen:** Die Chats liegen in der Mitte.

## Befund

**Belegt** (nur gelesen): Die Reihenfolge steht an einer Stelle, `tabs` in `src/renderer/src/phone/route.ts`: `home`, `chats`, `pulls`, `inbox`, `device`. `pulls` ist das Backlog. Gemerkte Orte speichern den Namen des Reiters, nicht seine Stelle (`place-store.ts`).

## Abnahmekriterien

- [x] Die Leiste zeigt Startseite, Backlog, Chats, Inbox, Einstellungen, im Hoch- und Querformat. Vorleser und Tab-Taste folgen derselben Reihenfolge.
  - Prüfung: standard · Komponententest
- [x] Darf das Gerät Backlog oder Inbox nicht sehen, fehlen sie wie heute, ohne Lücke.
  - Prüfung: standard · Komponententest
- [x] Zahlen und Punkte an den Reitern stehen weiter am richtigen Reiter, und ein gemerkter Ort öffnet nach dem Update denselben Reiter wie zuvor.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Projektleitung: Freigegeben, mit dem Push von 259 und 270.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3 belegt.
- 28.12.2026, Feedback: Der Nutzer möchte das Backlog in der Mitte (FB-122). 334 nimmt diese Reihenfolge zurück; hier ist nichts mehr abzunehmen.
