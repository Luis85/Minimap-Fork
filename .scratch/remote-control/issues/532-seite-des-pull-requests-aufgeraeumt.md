---
stage: verify
---

# 532: Die Seite eines Pull Requests zeigt zuerst, wo er steht

**What to build:** Die Übersicht hat eine feste Reihenfolge: Details, verknüpfte Sessions, Fortschritt mit Balken und aufklappbarer Ticketliste, Beschreibung.

**Type:** task

**Blocked by:** 530, 531

**Status:** ready-for-agent

Verwandt: 279, 374 (Ladeansicht), 442 (Bilder in Beschreibungen)

## Befund

**Belegt** (`main` auf `c192afbe31`): Am Handy stehen heute Tickets, Beschreibung und Details in dieser Folge, die Details also ganz unten (`PullOverview.vue`); darüber Autopilot, rote Prüfungen und Sessions (`PullNow.vue`).

## Abnahmekriterien

- [x] Reihenfolge in der Übersicht: Details, Sessions, Fortschritt, Beschreibung. Nichts schiebt sich dazwischen. Eine Frage des Autopiloten und rote Prüfungen stehen als kurze, antippbare Zeile in der Details-Box; der ausführliche Teil folgt nach der Beschreibung.
  - Prüfung: critical · Komponententest · Nutzer
  - Beleg: `tests/unit/renderer/src/phone/PullDeeds.test.ts`, `PullStages.test.ts`; die Probe des Nutzers steht aus
- [x] Der Fortschritt zeigt Balken und Zahl, etwa „24 von 69 gebaut“, und ist zu Beginn zugeklappt. „Gebaut“ heißt wie bisher: Prüfspalte oder geschlossen. Vorleser hören die Zahl.
  - Prüfung: critical · Komponententest · Nutzer
  - Beleg: `tests/unit/renderer/src/phone/PullTickets.test.ts`; die Probe des Nutzers steht aus
- [x] Aufgeklappt stehen alle verknüpften Tickets da, offene zuerst, je mit Nummer, Titel und Stand als Wort. Ein Tipp öffnet das Ticket, Zurück führt an dieselbe Stelle.
  - Prüfung: critical · Komponententest · Nutzer
  - Beleg: ebenda, E2E `jobs/18-vom-handy-weiterarbeiten/fortschritt-eines-pull-requests`; die Probe des Nutzers steht aus
- [x] Fehlt ein verknüpftes Ticket auf dem Rechner, steht es mit diesem Hinweis in der Liste und zählt als offen.
  - Prüfung: critical · Komponententest
  - Beleg: ebenda
- [x] Ohne Tickets steht dort ein Satz und der Knopf zum Verknüpfen (530), kein leerer Balken.
  - Prüfung: standard · Komponententest
  - Beleg: ebenda
- [x] Mit 100 Tickets bleibt die Seite flüssig; 320 px Breite, hell, dunkel und große Schrift sind geprüft. Bilder liegen beim Pull Request.
  - Prüfung: critical · Bilder und E2E · Nutzer
  - Beleg: Bilder am Pull Request (390 und 320 px, 100 Tickets, auch mit doppelter Schrift), Aufklappen mit 100 Tickets rund 30 ms. Eine helle Fassung hat die Handyseite nicht; die Probe des Nutzers steht aus
- [x] Remote Control in der App und am Server zeigt dieselbe Seite. Die eigene Detailansicht im Fenster am Rechner hat in ihrem Überblick dieselbe Reihenfolge und liest dieselben Daten.
  - Prüfung: critical · Komponententest je Ansicht · Nutzer
  - Beleg: `tests/unit/renderer/src/components/pull-requests/PrTickets.test.ts`, `PullTickets.test.ts`; App und Server liefern dieselbe Seite; die Probe des Nutzers steht aus


## Comments

- 31.12.2026, Projektleitung: Angelegt auf Wunsch des Nutzers, ein eigener Pull Request gegen `main` zusammen mit 530 bis 532.
- 31.12.2026, Umsetzung: Gebaut in #456. Die Handyseite ist fest dunkel (`color-scheme: dark`), „hell“ gibt es dort nicht. Im Fenster stehen Branch, Zuständige und Plattform jetzt nur noch im Überblick, in der Details-Box. Lädt GitHub rote Prüfungen, einen Konflikt oder den Satz „GitHub ist weiter“ nach, wächst die Details-Box um diese Zeile.
