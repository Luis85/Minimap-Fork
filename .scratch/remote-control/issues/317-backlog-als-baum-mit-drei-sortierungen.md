---
stage: verify
---

# 317: Backlog: Pull Requests als Baum, sortiert nach Aktivität oder eigener Reihenfolge

**What to build:** Pull Requests stehen als auf- und zuklappbarer Baum statt in Gruppen nach Status. Sortiert wird nach letzter Aktivität oder in eigener Reihenfolge.

**Type:** task

**Blocked by:** 315, 316

**Status:** ready-for-agent

Meldung: FB-117 · Verwandt: 19 und 48 (bisherige Gruppen), 215 (Filter am Gerät), 286 (Bäume zuklappen), 34 (Branches), 318 (Ziehen), 319, #385, #387

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Backlog-Konzept (`prototype/backlog-konzept/konzept.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Der Nutzer hält seine Pull Requests in einer Ordnung, die er versteht.

## Befund

- Konzept K1 und K2, Entscheidungen E1 bis E3.
- Es entfallen: die fünf Gruppen nach Status, die Filter nach Status und CI, die Sortierung „älteste zuerst“ und am Handy die Branches ohne Pull Request.

## Abnahmekriterien

- [x] Eine gemeinsame Listenkomponente zeigt Einträge als Baum mit Auf- und Zuklappen, Menü, Sortierung und Schalter. Sie weiß nichts über Pull Requests; Inhalt und Aktionen bekommt sie übergeben.
  - Prüfung: critical · review, Komponententest mit anderem Inhalt
- [x] Vorgabe ist „Letzte Aktivität“. Für einen Baum zählt das Neueste in ihm; Geschwister folgen derselben Regel.
  - Prüfung: standard · Unit-Test
- [x] „Meine Reihenfolge“ zeigt die von Hand gelegte Ordnung, auch unter Geschwistern. Neue Pull Requests stehen oben.
  - Prüfung: standard · Unit-Test
- [x] Zu Beginn stehen alle einzeln da. Wird ein übergeordneter Pull Request gemergt oder geschlossen, rücken seine Kinder eine Ebene nach oben.
  - Prüfung: critical · Unit-Test
- [x] Baum und Reihenfolge liegen am Rechner, gelten je Projekt auf jedem gekoppelten Handy und überstehen Neustart und Abgleich. Branch, Basis und Datensatz bleiben unverändert.
  - Prüfung: critical · Test am Hauptprozess
- [x] Niemand steht unter sich selbst oder einem seiner Kinder, auch wenn zwei Geräte gleichzeitig ändern.
  - Prüfung: critical · Unit-Test am Rechner
- [x] Ein zugeklappter Baum nennt in seiner obersten Zeile, wie viele darunter den Nutzer brauchen.
  - Prüfung: standard · Komponententest
- [x] Sortierung, Stufe und Zugeklapptes merkt sich das Gerät. Früher gespeicherte Filter, die es nicht mehr gibt, wirken nicht unsichtbar weiter.
  - Prüfung: critical · Komponententest mit altem Stand
- [ ] Bei 320 px bleibt der Titel auch auf der tiefsten Ebene lesbar; ab der fünften Ebene wächst der Einzug nicht weiter.
  - Prüfung: standard · Test im Browser · Nutzer
- [x] Der Pill-Knopf zum Wechsel zwischen „Arbeit“ und „Features“ erscheint erst mit der Ansicht „Features“ (325). Eine eigene Reiterzeile gibt es nicht.
  - Prüfung: standard · Komponententest
- [x] Oben rechts im Kopf steht links neben Abgleichen und Idee der Symbol-Knopf „Alles zuklappen“. Danach stehen nur die obersten Einträge da; ein zweiter Tipp stellt den Stand davor wieder her. Jede Ansicht hat ihren eigenen Stand.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] In gefilterten Listen ohne Baum ist dieser Knopf gesperrt, behält aber seinen Platz. Kein Knopf im Kopf bewegt sich, auch bei 320 px und mit dem Hinweis auf andere Projekte.
  - Prüfung: standard · Test im Browser
- [ ] Die gewählte Sortierung heißt im Knopf kurz „Aktivität“, „Eigene“ oder „Aufbau“. Alle Knöpfe über der Liste passen bei 390 px nebeneinander, auch mit dem Pill-Knopf.
  - Prüfung: standard · Test im Browser · Nutzer

## Comments

- 27.12.2026, Feedback: Neue Pull Requests oben ist eine Annahme aus dem Konzept. Der eigene Baum ist reine Ordnung und nicht der Stapel aus #385.
- 27.12.2026, Feedback: Unterordnen kommt mit 318; ohne 318 lässt sich der Baum nur anzeigen. Beide gehören in denselben Schritt.
- 27.12.2026, Projektleitung: Freigegeben für Etappe 3 (#387), gebaut nach 313 und Etappe 2. Zuklappen und Ziehen kommen aus Etappe 1 (286, 281) und werden hier wiederverwendet.
- 27.12.2026, Projektleitung: Vorgezogen: Der Nutzer will das neue Backlog vor dem Chatbaum. Gebaut von der Umsetzung direkt in #372, nach 313 und 312; Etappe 2 ist keine Bedingung mehr. **Zuklappen baut dieses Ticket selbst,** als Teil der gemeinsamen Liste ohne Wissen über Pull Requests; 286 nutzt es später.
- 27.12.2026, Feedback: **Nach der Freigabe geändert** (erweitertes Konzept, FB-118): Pill-Knopf statt Reiter, dazu „Alles zuklappen“ und kurze Namen der Sortierung.
- 27.12.2026, Projektleitung: Die Änderung nach FB-118 ist freigegeben.
- 28.12.2026, Umsetzung: Gebaut, geht zusammen mit 318 hinaus. Bild: `bilder/317-baum.png`. Die Liste (`tree-list.ts`, `TreeList.vue`) weiß nichts über Pull Requests; am Rechner liegt die Ordnung je Projekt in `pull-order.json`.
- 28.12.2026, Umsetzung: `Entwurf grün` für `8d0fcb8532` (Lauf 52216187496), die App läuft darauf. Offen: der Titel auf der tiefsten Ebene bei 320 px und die Reihe der Knöpfe am iPhone; der Pill-Knopf kommt mit 325, der gesperrte Knopf im Kopf ist nur an Bildern geprüft.
- 28.12.2026, Umsetzung: Der Knopf zum Wechsel zwischen „Arbeit“ und „Features“ ist mit 325 da (`0f605a6ca9`).
