---
stage: verify
resolved_from: ready-for-agent
---

# 127: Ein Agent benennt seine eigene Session

**What to build:** Bittet man einen Chat, sich umzubenennen, tut er es selbst, und der neue Name steht am Rechner und auf dem Handy.

**Type:** task

**Blocked by:** 204

**Status:** resolved

Meldung: FB-006 · zieht einen Teil von sessions/73 vor

## Anlass

Der Nutzer führt Chats mit festen Rollen und bat einen davon, sich „Projektleitung“ zu nennen. Dem Agenten fehlt dafür ein Werkzeug. Entschieden vom Nutzer am 26.12.2026: Die eigene Session benennt ein Agent ohne Rückfrage um, eine fremde nur mit Erlaubnis.

## Vorgaben

- Eine Operation des Servers `minimap`, die keine Session als Eingabe nimmt: Sie gilt immer dem Aufrufer. Fremde Sessions gehören nicht dazu und bleiben bei sessions/73.
- Nur native Chats. Derselbe Weg und dieselben Regeln für Namen wie in 204.
- Rezept: `docs/howto/neue-operation-der-agenten-api.md`.

## Abnahmekriterien

- [x] Der Aufruf ändert den Namen des eigenen Chats ohne Rückfrage; Rechner und Handy zeigen ihn sofort.
  - Prüfung: standard · Unit-Test
- [x] Mit keiner Eingabe lässt sich eine andere Session umbenennen. Ein Aufrufer ohne eigene native Session bekommt einen geschlossenen Grund.
  - Prüfung: critical · Unit-Test
- [x] Leere, zu lange und mehrzeilige Namen weist der Rechner mit Grund ab.
  - Prüfung: standard · Unit-Test
- [x] Die Beschreibung des Werkzeugs sagt, dass es nur auf Wunsch des Menschen gedacht ist.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Beim Abgleich mit #369 in sessions/73 nachziehen, dass die eigene Session kein `control` braucht (weicht von E115 ab).
- 26.12.2026, Umsetzung: gebaut als `chat.rename` (Werkzeug `chat_rename`, Agenten-API 1.7). Welcher Chat gemeint ist, sagt nur das Token des Aufrufs; ein Feld für eine Session weist das Tor ab. Nur für eigene Läufe, Stufe „Ansicht“, darum ohne Rückfrage. Gründe: `no-own-chat` (etwa ein Terminal), `unavailable` (nicht gesichert), leere, zu lange und mehrzeilige Namen `invalid-input` mit Regel. Die Regel „Schreiben verlangt Steuern“ nennt den Fall jetzt als zweite Ausnahme (`ecs-catalog.test.ts`).
- 26.12.2026, Umsetzung: `Entwurf grün` auf `47454cfa7e` ([Lauf 51978799546](https://github.com/MichaelKayos/Minimap/actions/runs/51978799546)) mit Unit-Tests und E2E unter Linux.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 36 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.
