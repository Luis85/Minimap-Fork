---
stage: verify
---

# 264: Verknüpfen scheitert, ohne dass der Agent erfährt, warum

**What to build:** Lehnt `chat_links` eine Verknüpfung ab, nennt es einen Grund, mit dem der Agent etwas anfangen kann. Ein Epic, das erst in einem Worktree des Projekts steht, lässt sich verknüpfen oder wird verständlich abgelehnt.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-066 · Verwandt: 238 (Verknüpfungen, FB-042), 239 (Ereignisse der Verknüpfungen), 265 (Verknüpfen ändert eine Datei)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Gemeldet von einer Session, die auf Wunsch des Nutzers „alle relevanten Items“ verknüpfen sollte:

- `chat_links` mit dem Pull Request #369 antwortet zweimal von zwei Versuchen `unavailable`. Vier andere Pull Requests gingen.
- `chat_links` mit einem Epic, das nur im Worktree eines offenen Pull Requests angelegt ist, antwortet `not-found`.

Beide Verknüpfungen fehlen bis heute.

## Was passieren sollte

Die Verknüpfung klappt. Wenn nicht, steht in der Antwort, woran es liegt und was hilft.

## Schritte zum Nachstellen

1. In einem Chat `chat_links` mit `{kind: "pull-request", id: "369"}` aufrufen.
2. In einem Worktree ein Epic in `.minimap/workflow.json` anlegen, nicht im Hauptordner, und es mit `chat_links` verknüpfen.

## Ursache

**Belegt** (nur gelesen):

- **Pull Request:** #369 war bekannt, sonst hieße die Antwort `not-found`. Das Speichern scheiterte. Den eigentlichen Grund kennt der Rechner (`patiently` in `pull-requests/sessions.ts`), unterwegs wird daraus erst `unavailable`, dann ein bloßes `false` (`changePull` in `link-places.ts`). Auch „gerade beschäftigt“ geht so verloren.
- **Epic:** `linkPlaces` liest die Epics nur aus der Konfiguration des Projektordners, nicht aus den Worktrees. Bis zum Merge gibt es das Epic für das Werkzeug nicht.

**Offen:** Warum gerade #369 sich nicht speichern lässt. Auffällig ist nur, dass sein Datensatz in vielen Worktrees liegt; das gilt aber auch für #163, der sich verknüpfen ließ.

## Abnahmekriterien

- [x] Die Ursache bei #369 ist gefunden und behoben, oder die Antwort nennt sie.
  - Prüfung: standard · Test mit dem gefundenen Fall
- [x] Scheitert das Speichern, unterscheidet die Antwort mindestens: gerade beschäftigt, Konflikt im Datensatz, nicht lesbar. Bei „beschäftigt“ sagt sie, dass ein neuer Versuch hilft.
  - Prüfung: standard · Unit-Test je Grund
- [x] Ein Epic, Feature oder Ticket aus einem Worktree des Projekts lässt sich verknüpfen, oder die Antwort sagt, dass es erst nach dem Merge geht.
  - Prüfung: standard · Unit-Test
- [x] Die Gründe verraten nichts über Ziele außerhalb des eigenen Projekts.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Feedback: Aus dem Eingang anderer Sessions, am Code geprüft, nicht nachgestellt.
- 27.12.2026, Projektleitung: Freigegeben, nach 265. Zuerst die Ursache bei #369 suchen.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3, 4 belegt. Ursache bei #369: Mehrere Kopien der Akte wurden zugleich gelesen, die des Branches erst danach. Wichen zwei fremde voneinander ab, blieb ihr Konflikt stehen, obwohl die maßgebliche Fassung danach gefunden war (`649305023e`).
