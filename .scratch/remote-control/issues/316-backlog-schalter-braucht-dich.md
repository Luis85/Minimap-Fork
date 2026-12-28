---
stage: verify
---

# 316: Backlog: Schalter „Braucht dich“ mit vier Gründen

**What to build:** Über der Liste steht ein Schalter „Braucht dich“ mit Zahl. Er zeigt nur die Pull Requests, die auf den Nutzer warten, und jede Zeile nennt den Grund.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-117 · Verwandt: 42 (bisherige Regel), 19 und 48 (Gruppen, Filter), 315, 317

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Backlog-Konzept (`prototype/backlog-konzept/konzept.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Ein Tipp zeigt, was zu tun ist, ohne dass etwas doppelt in der Liste steht.

## Befund

- Konzept K3, Entscheidungen E4 und E5. Bisher zählten nur eine Frage des Autopiloten und rote CI.
- Laut Konzept liest `pr-watch.ts` Konflikte schon (`mergeable`); in der Zeile fürs Handy (`prGlance`) fehlen sie, ebenso dass eine Session am Pull Request auf den Nutzer wartet.

## Abnahmekriterien

- [x] Markiert ist ein Pull Request genau dann, wenn einer dieser Gründe gilt; der erste in dieser Folge steht da: (1) Autopilot oder Session wartet auf Antwort oder Freigabe, (2) CI rot und niemand arbeitet daran, (3) Konflikt mit der Basis und niemand arbeitet daran, (4) fertig: Stufe Review, CI grün, kein Konflikt, nicht blockiert, niemand arbeitet daran.
  - Prüfung: critical · Unit-Test je Grund und Vorrang
- [ ] Bei Grund 4 heißt ein Entwurf „Bereit zur Prüfung“, sonst „Fertig zum Übernehmen“.
  - Prüfung: standard · Unit-Test · Nutzer
- [x] Ist unbekannt, ob ein Konflikt besteht, steht nichts davon da, und „fertig“ gilt nicht.
  - Prüfung: critical · Unit-Test
- [x] Zahl am Reiter, Zahl im Schalter und markierte Zeilen beruhen auf derselben Regel. Der Reiter zählt alle Projekte, der Schalter das gewählte.
  - Prüfung: critical · Komponententest
- [x] Der Schalter zeigt nur diese Pull Requests, das am längsten Wartende zuerst, ohne Baum. Wartet nichts, fehlt er.
  - Prüfung: standard · Komponententest
- [x] Das Gerät merkt sich den Schalter. Wird der letzte Eintrag erledigt, während er an ist, erscheint wieder die ganze Liste.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahmen aus dem Konzept: die genaue Regel für „fertig“. Von mir ergänzt: Ein unbekannter Konflikt verhindert „fertig“, und der Schalter geht aus, wenn nichts mehr wartet.
- 27.12.2026, Projektleitung: Freigegeben für Etappe 3 (#387), gebaut nach 313 und Etappe 2.
- 27.12.2026, Projektleitung: Vorgezogen: Der Nutzer will das neue Backlog vor dem Chatbaum. Gebaut von der Umsetzung direkt in #372, nach 313 und 312; Etappe 2 ist keine Bedingung mehr.
- 27.12.2026, Feedback: **Nach der Freigabe geändert** (erweitertes Konzept, FB-118): Grund 4 heißt „Fertig zum Übernehmen“, die übrigen Wörter regelt 323.
- 27.12.2026, Projektleitung: Die Änderung nach FB-118 ist freigegeben.

- 28.12.2026, Umsetzung: Gebaut auf dem Stand von 328, noch nicht gepusht (nach 313, Schritt 3).
  - **Örtlich geprüft:** Handytests, Tests der Regel und des Rechners, Regeltests, ESLint, Struktur und die Typen der Tests sind sauber. E2E prüft die CI.
  - **An den Bildern gefunden und behoben:** Der Schalter brach um und lief bei 320 px über den Rand des Knopfs. Er bleibt jetzt einzeilig.
  - **Bilder:** `bilder/316-alle.png`, `bilder/316-an.png` (Schalter an) und `bilder/316-320-en.png`. Wartet anderswo etwas, fehlt bei 390 px weiterhin das Alter des Abgleichs im Kopf.
- 28.12.2026, Umsetzung: `5727d64fa6` ist grün (Lauf 52209289804). Der erste Push war rot: Der Prüfchat lieferte noch die alten Namen. Offen ist nur der Blick des Nutzers auf die Wörter am iPhone.
