---
stage: verify
---

# 277: „PR erstellen“ erscheint nur bei Änderungen und zeigt ihre Zahl

**What to build:** Der PR-Knopf steht im Eingabefeld nur, wenn der Branch des Chats Änderungen enthält. Ein Punkt am Knopf nennt, wie viele Dateien es sind.

**Type:** task

**Blocked by:** 270

**Status:** ready-for-agent

Meldung: FB-085 · Verwandt: 212 (Knopf „PR erstellen“), 249 und 250 (Blatt für Pull Requests), 260 (Menü „⋯“), 267 (Zeichen ausrichten), 270 (Knopf entfällt bei vorhandenem Pull Request)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Der PR erstellen Button soll nur erscheinen wenn Änderungen im branch der session sind. Er soll auch die Anzahl der Änderungen in einem dot anzeigen.“

**Nutzen:** Der Knopf ist selbst die Nachricht: Hier ist Arbeit, die noch nicht im Pull Request ist, und so viel davon.

**Geändert gegenüber 249:** Dort steht der Knopf immer da, auch ohne Änderungen und im Hauptordner.

## Befund

**Belegt** (nur gelesen):

- Der Rechner kennt die Zahl schon: `look` in `work-publish.ts` sammelt die Dateien, die gegenüber dem Hauptbranch committet, geändert oder neu sind, und das Handy bekommt sie als `total`. Ohne Änderungen antwortet er `empty`.
- In drei Fällen nennt er nur einen Grund und keine Zahl: solange der Agent arbeitet (`busy`), wenn ein fremdes Gespräch im selben Worktree arbeitete (`shared`) und bei Commits von vor dem Worktree (`foreign`).
- Ein Chat im Hauptordner hat keinen eigenen Branch (`main`, `branch`).

## Abnahmekriterien

- [x] Der Knopf erscheint, wenn der eigene Branch des Chats gegenüber dem Hauptbranch mindestens eine Datei ändert, ob committet oder nicht, auch bei neuen Dateien. Sonst fehlt er ohne Lücke.
  - Prüfung: standard · Test am Hauptprozess je Art der Änderung, Komponententest
- [x] Im Hauptordner und bei vorhandenem offenem Pull Request (270) fehlt er.
  - Prüfung: standard · Komponententest
- [x] Der Punkt zeigt die Zahl der geänderten Dateien, ab 100 „99+“. Sie stimmt mit der Zahl im Blatt überein.
  - Prüfung: standard · Komponententest
- [x] Nach jedem Lauf stimmt die Zahl von selbst. Während der Agent arbeitet, bleiben Knopf und letzte Zahl stehen und flackern nicht.
  - Prüfung: standard · Komponententest
- [x] Gibt es Änderungen, aus denen gerade kein Pull Request werden kann (`shared`, `foreign`), steht der Knopf mit Zahl da, und ein Tipp nennt den Grund.
  - Prüfung: standard · Komponententest je Grund
- [ ] Ein neuer Pull Request beginnt in jedem Chat weiter über das Menü „⋯“, sobald 249 gebaut ist, auch ohne Änderungen und im Hauptordner.
  - Prüfung: standard · Komponententest
- [ ] Der Punkt verdeckt weder das Zeichen noch „Senden“, ist bei 320 Pixel lesbar, und das Zeichen bleibt mittig (267). Vorleser hören „PR erstellen, 12 geänderte Dateien“.
  - Prüfung: review · Bilder bei 320 und 390 Pixel, Komponententest · Nutzer
- [x] Das Zählen bremst den Chat nicht, auch bei 2.000 geänderten Dateien.
  - Prüfung: standard · Messung am Hauptprozess

## Comments

- 27.12.2026, Feedback: Annahme: „Anzahl der Änderungen“ sind geänderte Dateien, weil das Blatt dieselbe Zahl zeigt, nicht Zeilen oder Commits.
- 27.12.2026, Projektleitung: Freigegeben, nach 269 mit 275. **Vergleich:** Zweigt der Branch des Chats nicht vom Hauptbranch ab, sondern etwa von einem anderen Pull Request, zählt nur, was seit dem Abzweigen dazukam. Sonst stünde bei gestapelten Branches „99+“ für fremde Arbeit. Bitte mit einem Test belegen; Blatt und Punkt nutzen dieselbe Zählung.
- 27.12.2026, Umsetzung: Gebaut. Blatt und Punkt zählen in `work-publish.ts` gleich; neu ist `count`, das auch zählt, wo `look` nur einen Grund nennt. Beginnt der Branch bei Commits, die der Hauptbranch nicht hat, zählt nur, was seit dem Abzweigen dazukam, ohne das, was ein späterer Merge von darunter mitbringt (zwei Tests mit echtem Git). Steht der Beginn des Branches nicht fest, etwa nach einem Rebase, sagt der Rechner keine Zahl, und der Knopf fehlt. Gemessen mit 2.000 geänderten Dateien: Zählen 26 bis 41 ms, das Blatt 27 bis 96 ms. Offen: der Weg über das Menü „⋯“ (kommt mit 249).
- 27.12.2026, Umsetzung: Bilder bei 390 und 320 Pixel angesehen, mit 3, 12 und 120 Dateien. Der Punkt ragte bei „99+“ in „Senden“ und lag auf dem Zeichen. Er steht jetzt über dem Zeichen und endet mit dem Knopf; gemessen berührt er keines von beiden.
- 27.12.2026, Umsetzung: CI von `a915f23496` ist grün (Lauf 52123978025, `Entwurf grün`). Offen: der Weg über das Menü „⋯“ (249) und der Blick des Nutzers auf den Punkt.
