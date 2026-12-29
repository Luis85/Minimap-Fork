---
stage: verify
---

# 03: Clickdummy für Checks

**What to build:** Ein Clickdummy zeigt Checks beim Pull Request, die Freigabe und die Auswertung der Laufzeiten.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Status:** ready-for-agent

## Hinweise

- Vorhandene Ansichten ergänzen: `PrChecks.vue`, `PrPlatformChecks.vue`, am Handy `PullChecks.vue`.

## Abnahmekriterien

- [x] Zu sehen sind laufend, bestanden, durchgefallen, nicht gelaufen, veraltet und „wartet auf Freigabe“, je als Wort, einzeln und als Gruppe.
  - Prüfung: review · Clickdummy · manual
  - Beleg: Clickdummy · ../prototype/checks/README.md, vom Nutzer angesehen und angenommen am 2026-12-29
- [x] Die Freigabe zeigt, was sich an YAML-Datei und Skript geändert hat.
  - Prüfung: review · Clickdummy · manual
  - Beleg: Clickdummy · ../prototype/checks/README.md, vom Nutzer angesehen und angenommen am 2026-12-29
- [x] Die Auswertung zeigt zu jedem Check letzte, typische und längste Laufzeit und den Verlauf, bei Gruppen den Anteil je Check.
  - Prüfung: review · Clickdummy · manual
  - Beleg: Clickdummy · ../prototype/checks/README.md, vom Nutzer angesehen und angenommen am 2026-12-29
- [x] Der Nutzer hat den Clickdummy abgenommen.
  - Prüfung: review · Entscheidung des Nutzers · Nutzer
  - Beleg: Entscheidung des Nutzers · „accepted“ am 2026-12-29

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
- 2026-12-29 · [Clickdummy](../prototype/checks/README.md) liegt zur Abnahme bereit. Vorschlag darin: Typische und längste Laufzeit zählen nur bestandene Läufe, weil ein durchgefallener oft früh endet.
- 2026-12-29 · Der Nutzer hat den Clickdummy angenommen, samt dem Vorschlag, dass typische und längste Laufzeit nur bestandene Läufe zählen.
