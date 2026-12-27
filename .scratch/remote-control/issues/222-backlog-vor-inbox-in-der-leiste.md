---
stage: verify
---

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

- [x] Die Leiste zeigt Projekte, Chats, Backlog, Inbox, Einstellungen, im schmalen und im breiten Fenster.
  - Prüfung: standard · Komponententest · manual
- [x] Fehlt Backlog oder Inbox, weil die Erweiterung aus ist, bleibt die Folge der übrigen gleich.
  - Prüfung: standard · Komponententest
- [x] Zahlen, Zeichen und Ziel gehören weiter zum richtigen Reiter, und ein vor dem Tausch gemerkter Ort öffnet dieselbe Ansicht.
  - Prüfung: standard · Komponententest
- [ ] Das Zielbild nennt dieselbe Folge.
  - Prüfung: review · Text und Bilder

## Comments

- 26.12.2026, Feedback: Annahme: Nur die beiden Reiter tauschen, Namen und Inhalte bleiben.
- 26.12.2026, Umsetzung: gebaut, noch nicht gepusht: Projekte, Chats, Backlog, Inbox, Einstellungen. `TabBar.test.ts` prüft die Folge schmal und breit, ohne Backlog oder Inbox, Zahl und Ziel je Reiter und einen vor dem Tausch gemerkten Ort. Der Plan (Entscheidungen 45 und 90) und `docs/remote-control.md` nennen die neue Folge. Offen: das Zielbild auf `feature/remote-sitemap` (#386) nennt noch die alte; diesen Branch ändere ich nicht.
- 26.12.2026, Umsetzung: `Entwurf grün` für `5bb0b050ff` ([Lauf 52001255580](https://github.com/MichaelKayos/Minimap/actions/runs/52001255580)), mit den betroffenen E2E-Tests. In der Prüfspalte. Offen: Das Zielbild (#386) nennt noch die alte Folge.
