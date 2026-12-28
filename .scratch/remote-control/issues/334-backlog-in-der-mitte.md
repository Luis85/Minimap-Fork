---
stage: verify
---

# 334: Backlog steht in der Mitte der unteren Leiste

**What to build:** Die Reihenfolge der Reiter unten ist Startseite, Chats, Backlog, Inbox, Einstellungen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-122 · Verwandt: 222 (Backlog vor Inbox), 271 (Backlog vor Chats, wird hiermit zurückgenommen), 232

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „das backlog icon und das chats icon in der navbar müssen getauscht werden. Backlog in der Mitte ist besser“

**Nutzen:** Das Backlog liegt in der Mitte und ist mit dem Daumen am leichtesten zu erreichen.

## Befund

**Belegt** (nur gelesen): Die Reihenfolge steht an einer Stelle, `tabs` in `src/renderer/src/phone/route.ts`. Seit 271 ist sie Startseite, Backlog, Chats, Inbox, Einstellungen. Gemerkte Orte speichern den Namen des Reiters, nicht seine Stelle.

## Abnahmekriterien

- [ ] Die Leiste zeigt Startseite, Chats, Backlog, Inbox, Einstellungen, im Hoch- und Querformat. Vorleser und Tab-Taste folgen derselben Reihenfolge.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Darf das Gerät Backlog oder Inbox nicht sehen, fehlen sie wie heute, ohne Lücke.
  - Prüfung: standard · Komponententest
- [x] Zahlen an den Reitern stehen weiter am richtigen Reiter, und ein gemerkter Ort öffnet nach dem Update denselben Reiter wie zuvor.
  - Prüfung: standard · Komponententest

## Comments

- 28.12.2026, Feedback: Ersetzt die Reihenfolge aus 271. Der Nutzer nennt diesmal das Ziel, das Backlog in der Mitte; daran bitte künftig messen.
- 28.12.2026, Feedback: Vorschlag: Weil nur eine Zeile und ihre Tests betroffen sind, mit dem nächsten Fehler mitnehmen, statt bis nach dem Umbau zu warten.
- 28.12.2026, Projektleitung: Freigegeben, geht trotz der Pause mit einem ohnehin geplanten Push mit. Es ist eine Zeile und nimmt 271 zurück; der Nutzer hat es nach der Pause ausdrücklich verlangt.
- 28.12.2026, Umsetzung: Gebaut in `halt/372-296b`, geht mit 296 Teil 2 mit. Reihenfolge, fehlende Reiter, Zahlen und gemerkte Orte prüft `TabBar.test.ts`.
- 28.12.2026, Umsetzung: Auf #372 (`97f5488e54`), CI grün, läuft in der App. 2 und 3 belegt `TabBar.test.ts`. 1 prüft der Nutzer am iPhone.
