# 222: In der unteren Leiste steht Backlog vor Inbox

**What to build:** Die untere Leiste zeigt von links Projekte, Chats, Backlog, Inbox, Einstellungen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-025 · Verwandt: 80 (Inbox), 208 (Haus in der Leiste), 135 und 136 (Backlog und Inbox nach dem Zielbild)

## Anlass

Der Nutzer am 26.12.2026: „die reihenfolge von inbox und backlog in der bottom nav sollte vertauscht werden“.

**Nutzen:** Das Backlog liegt direkt neben den Chats und in der Mitte der Leiste.

## Befund

**Belegt** (nur gelesen):

- Die Reihenfolge steht an einer Stelle: `tabs` in `src/renderer/src/phone/route.ts`, heute `home, chats, inbox, pulls, device`. `pulls` heißt in der Leiste „Backlog“. `TabBar.vue` zeichnet sie in dieser Folge.
- Der gemerkte Ort (`place-store.ts`) speichert den Namen des Reiters, nicht seine Stelle. Er bleibt nach dem Tausch gültig.
- `ChatTree.test.ts` vergleicht die Liste der Reiter und ist vermutlich anzupassen.
- Das angenommene Zielbild nennt die alte Folge „Haus, Chats, Inbox, Backlog, Einstellungen“ (`specs/zielbild/sitemap.md` auf `feature/remote-sitemap`).

## Abnahmekriterien

- [ ] Die Leiste zeigt Projekte, Chats, Backlog, Inbox, Einstellungen, im schmalen und im breiten Fenster.
  - Prüfung: standard · Komponententest · manual
- [ ] Fehlt Backlog oder Inbox, weil die Erweiterung aus ist, bleibt die Folge der übrigen gleich.
  - Prüfung: standard · Komponententest
- [ ] Zahlen, Zeichen und Ziel gehören weiter zum richtigen Reiter, und ein vor dem Tausch gemerkter Ort öffnet dieselbe Ansicht.
  - Prüfung: standard · Komponententest
- [ ] Das Zielbild nennt dieselbe Folge.
  - Prüfung: review · Text und Bilder

## Comments

- 26.12.2026, Feedback: Annahme: Nur die beiden Reiter tauschen, Namen und Inhalte bleiben.
