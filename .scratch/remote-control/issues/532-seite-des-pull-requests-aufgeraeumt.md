# 532: Die Seite eines Pull Requests zeigt zuerst, wo er steht

**What to build:** Die Übersicht hat eine feste Reihenfolge: Details, verknüpfte Sessions, Fortschritt mit Balken und aufklappbarer Ticketliste, Beschreibung.

**Type:** task

**Blocked by:** 530, 531

**Status:** ready-for-agent

Verwandt: 279, 374 (Ladeansicht), 442 (Bilder in Beschreibungen)

## Befund

**Belegt** (`main` auf `c192afbe31`): Am Handy stehen heute Tickets, Beschreibung und Details in dieser Folge, die Details also ganz unten (`PullOverview.vue`); darüber Autopilot, rote Prüfungen und Sessions (`PullNow.vue`).

## Abnahmekriterien

- [ ] Reihenfolge in der Übersicht: Details, Sessions, Fortschritt, Beschreibung. Nichts schiebt sich dazwischen. Eine Frage des Autopiloten und rote Prüfungen stehen als kurze, antippbare Zeile in der Details-Box; der ausführliche Teil folgt nach der Beschreibung.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Der Fortschritt zeigt Balken und Zahl, etwa „24 von 69 gebaut“, und ist zu Beginn zugeklappt. „Gebaut“ heißt wie bisher: Prüfspalte oder geschlossen. Vorleser hören die Zahl.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Aufgeklappt stehen alle verknüpften Tickets da, offene zuerst, je mit Nummer, Titel und Stand als Wort. Ein Tipp öffnet das Ticket, Zurück führt an dieselbe Stelle.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Fehlt ein verknüpftes Ticket auf dem Rechner, steht es mit diesem Hinweis in der Liste und zählt als offen.
  - Prüfung: critical · Komponententest
- [ ] Ohne Tickets steht dort ein Satz und der Knopf zum Verknüpfen (530), kein leerer Balken.
  - Prüfung: standard · Komponententest
- [ ] Mit 100 Tickets bleibt die Seite flüssig; 320 px Breite, hell, dunkel und große Schrift sind geprüft. Bilder liegen beim Pull Request.
  - Prüfung: critical · Bilder und E2E · Nutzer
- [ ] Remote Control in der App und am Server zeigt dieselbe Seite. Die eigene Detailansicht im Fenster am Rechner hat in ihrem Überblick dieselbe Reihenfolge und liest dieselben Daten.
  - Prüfung: critical · Komponententest je Ansicht · Nutzer


## Comments

- 31.12.2026, Projektleitung: Angelegt auf Wunsch des Nutzers, ein eigener Pull Request gegen `main` zusammen mit 530 bis 532.
