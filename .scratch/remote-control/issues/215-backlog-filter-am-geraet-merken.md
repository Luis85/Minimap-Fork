---
stage: verify
---

# 215: Filter und Sortierung des Backlogs bleiben am Gerät

**What to build:** Das Handy merkt sich Sortierung und Filter des Backlogs, wie es das für die Ordnung der Chats schon tut.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-018 · Verwandt: 48 (Filter im Backlog), 96 (Ordnung der Chats), 208 (Projektauswahl), 210, 213

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 46, 97

## Anlass

Der Nutzer am 26.12.2026: „Die gewählten filter einstellungen sollten allerdings beim user device gespeichert werden“.

**Nutzen:** Man stellt die Ansicht einmal ein und findet sie nach jedem Öffnen der App so vor.

## Befund

**Belegt** (nur gelesen):

- Gruppierung und Sortierung der Chats und das gewählte Projekt liegen schon im `localStorage` des Geräts (`defaults-store.ts`), auch in der laufenden App (`47454cfa7e`).
- Sortierung, Status, Stufe und CI im Backlog stehen nur im Speicher der Seite (`filter` in `use-pulls.ts`). Sie überleben den Wechsel des Reiters, aber kein Neuladen und keinen Neustart der installierten App.
- Sie gehen auch verloren, wenn der Rechner zwischendurch keine Pull Requests anbietet (`pulls.reset()` in `use-phone.ts`).

## Abnahmekriterien

- [ ] Sortierung, Status, Stufe und CI im Backlog gelten nach Neuladen und Neustart der installierten App weiter.
  - Prüfung: standard · Komponententest · manual
- [x] Gruppierung und Sortierung der Chats bleiben ebenso erhalten.
  - Prüfung: standard · Komponententest · manual
- [x] Bietet der Rechner vorübergehend keine Pull Requests an, bleibt die Wahl erhalten.
  - Prüfung: standard · Komponententest
- [x] Ein aktiver Filter ist nach dem Öffnen als solcher zu erkennen und mit einem Tipp zurückgesetzt. Trifft er nichts, sagt die Liste das und bietet das Zurücksetzen an.
  - Prüfung: standard · Komponententest · manual
- [x] Ein unlesbarer oder nicht mehr gültiger gespeicherter Wert gilt wie nicht gewählt; die übrigen gelten weiter.
  - Prüfung: standard · Unit-Test
- [x] Jedes Gerät hat seine eigene Wahl. Behält der Browser nichts, gilt sie bis zum Neuladen, ohne Fehlermeldung.
  - Prüfung: standard · Unit-Test
- [x] Wird das Gerät abgemeldet, sind die gespeicherten Filter des Backlogs weg.
  - Prüfung: standard · Unit-Test

## Comments

- 26.12.2026, Feedback: Annahme: Die Umschaltung der Inbox auf „Archiv“ wird nicht gemerkt; die Inbox beginnt weiter bei den offenen Unterhaltungen.
- 26.12.2026, Projektleitung: angenommen, direkt nach 213.
- 26.12.2026, Umsetzung: Gebaut. Sortierung, Status, Stufe und CI liegen im `localStorage` neben dem gemerkten Stand (`pulls-store.ts`), jeder Wert wird für sich geprüft. Bietet der Rechner vorübergehend kein Backlog an, bleibt die Wahl; mit dem Abmelden ist sie weg. Lässt der Filter nichts übrig, steht „Keine Treffer“ mit „Filter zurücksetzen“ da, auch wenn nur Branches übrig wären; die Sortierung bleibt dabei. Gruppierung und Sortierung der Chats blieben schon erhalten, jetzt mit Test. Tests: `PullsKept.test.ts`, `ChatOrder.test.ts`. Offen: Neustart der installierten App am iPhone.
- 26.12.2026, Umsetzung: `Entwurf grün` für `9f9bc9b4c9` ([Lauf 51996508063](https://github.com/MichaelKayos/Minimap/actions/runs/51996508063)), mit den betroffenen E2E-Tests. In der Prüfspalte. Offen: Neustart der installierten App am iPhone; Neuladen ist getestet.
