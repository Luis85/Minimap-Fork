# Minimap Studio: Epic-Plan

Stand 27.12.2026 · Epic `minimap-studio` · Entwurf, die Entscheidungen E1 bis E5 stehen, der übrige Schnitt ist ein Vorschlag

## Problem

Das Studio ist über sechs Bereiche, zwei Epics und zwei offene Entwurfs-PRs verteilt. Wer es weiterentwickelt, sieht weder den ganzen Umfang noch, was als Nächstes kommt.

## Ziel

Das Epic wird hier vollständig entworfen und spezifiziert und danach in kleine Child-PRs geschnitten. Dieser PR enthält nur Entwurf, Spezifikation und Tickets, keinen Produktcode. Laut [Roadmap](../../../docs/ueberblick/roadmap.md) ist das Vorhaben fertig, wenn eine Idee aus dem Studio gebaut wird und der Grund noch im Ergebnis steht.

## Umfang

| Bereich | Tickets | In Prüfung | Erledigt | Noch nicht gebaut |
| --- | --- | --- | --- | --- |
| [Design Studio](../spec.md) | 41 | 15 | 9 | 17 |
| [Designsysteme](../../design-systems/spec.md) | 14 | 11 | 2 | 1 |
| [Studio für interaktive Produktmodelle](../../studio-ecs/spec.md) | 67 | 33 | 0 | 34 |
| [Studio-Methoden](../../studio-methoden/spec.md) | 2 | 0 | 0 | 2 |
| [Agents, Actors, and Personas](../../agents-actors-and-personas/spec.md) | 54 | 8 | 4 | 42 |
| [Live Prototyping and Designing](../../live-prototyping-and-designing/spec.md) | 0 | 0 | 0 | 0 |
| **Summe** | **178** | **67** | **15** | **96** |

Gezählt auf dem Stand von #369. Davon verlassen 35 Agenten-Tickets das Epic (E3): die 24 aus S6 und `agents-actors-and-personas/74`–`84`. Für das Studio bleiben 143 Tickets: 67 in Prüfung, 11 erledigt, 65 noch nicht gebaut.

Übernommen sind [#163](https://github.com/MichaelKayos/Minimap/pull/163) (Studio-Methoden mit M1–M23 und Clickdummy) und [#331](https://github.com/MichaelKayos/Minimap/pull/331) ([Quellnavigation](../../studio-ecs/specs/quellnavigation.md)), beide mit ihren Commits. Beide PRs sind seit dem 27.12.2026 geschlossen.

**Nicht im Epic:** `agent-driven-interactions`, `projektkarte` und die Whiteboard-Bereiche. Sie berühren das Studio, haben aber einen eigenen Zweck.

## Arbeit in anderen PRs

Basis ist [#369](https://github.com/MichaelKayos/Minimap/pull/369) (E5). Seine Studio-Tickets sind damit hier enthalten: `design-studio/29`–`41`, `studio-ecs/67` und `agents-actors-and-personas/74`–`84`. Gebaut werden die Tickets des Umbaus dort. [#372](https://github.com/MichaelKayos/Minimap/pull/372) führt zusätzlich `design-systems/15`. Neue Tickets beginnen bei `design-studio/42`, `design-systems/16`, `studio-ecs/68` und `agents-actors-and-personas/85`, damit sich keine Nummer doppelt.

## Entscheidungen

- **E1 · 27.12.2026:** #163 und #331 gehen in #394 auf und sind geschlossen.
- **E2 · 27.12.2026:** S1 ist nicht der Anfang. Zuerst kommt die Abnahme der gebauten Tickets (damals 66, auf dem Stand von #369 sind es 67), die als Alternative zur Wahl stand.
- **E3 · 27.12.2026:** Die Agenten-Themen (S6) gehören nicht ins Epic Minimap Studio. Sie werden getrennt konsolidiert und organisiert. Research und Personas (S5 und die acht Tickets in Prüfung) bleiben im Studio. Bis zur Trennung liegen beide noch gemeinsam in `agents-actors-and-personas`, und das Board zeigt sie im Epic. Ein Feature kann nur in einem Epic liegen, daher braucht die Trennung ein eigenes Feature.
- **E4 · 27.12.2026:** Die Agenten-Themen bekommen ein eigenes Epic „Minimap Agenten“ mit eigenem Draft-PR und eigener Projektleitung. Die Ticketdateien ziehen erst um, wenn #369 und #372 gemergt sind.
- **E5 · 27.12.2026:** Alle Entwicklung baut auf #369 auf, nicht mehr auf `main`. #394 zielt darauf, die Child-PRs des Studios ebenso.

## Vorschlag für die Child-PRs

Jedes noch nicht gebaute Studio-Ticket steht genau einmal in der Tabelle.

| Schnitt | Inhalt | Tickets | Wartet auf |
| --- | --- | --- | --- |
| S1 · Deliverable-Durchstich | Methode wählen, Artefakt ausarbeiten, Fassung abnehmen, Umsetzung ableiten | studio-methoden/01, 02, danach neue Bau-Tickets | Abnahme des Clickdummys |
| S2 · Geprüfte Quelle | Vom Verbraucher zur richtigen Fundstelle | studio-ecs/15 | Abnahme von studio-ecs/06, 07, 09 |
| S3 · Sicherheit und fremde Quellen | Plattform-Gate, Egress-Proxy, externe Seiten | design-studio/21, 22, 26 | Spike 26 vor 21 |
| S4 · Zustellung an Agenten | Auftrag im nativen Chat und über Antigravity | design-studio/23, 27 | Abnahme von design-studio/17 |
| S5 · Von der Research zum Prototyp | Gegenbelege, Journey, User Flow, Feature-Arbeitsfläche, Vergleich unter anderem Designsystem | agents-actors-and-personas/34, 35, 50–52, 61, 62, 64–67 · design-systems/13 | Klärung der offenen Fragen |
| S6 · Akteure und Agenten (nicht im Epic, E3) | Identität, Teams, Inbox, Auftragsboard, mitgelieferter Agent | agents-actors-and-personas/39–49, 53–60, 63, 68–71 | eigenes Epic |
| S7 · Workflows im Produktmodell | Auslöser, Akteure, Dienste, Monitor, Austausch, Whiteboard, Team | studio-ecs/18–23, 25, 26 | studio-ecs/05, 17 |
| S8 · Gemeinsamer Katalog | Operationen für Oberfläche, CLI, MCP und Erweiterungen | studio-ecs/34, 35, 38, 40, 42, 62, 67 | Abnahme von studio-ecs/33 |
| S9 · Nachweise und Aufträge | Rekonstruktion, Dokumentation, Abnahme, Freigabe, Auftrag an den Autopiloten | studio-ecs/27–32, 41, 57, 59, 61 | S2, S7, S8 |
| S10 · Pakete und Marktplatz | Export, Updates, Vertrauen, Veröffentlichung | studio-ecs/43–46, 63 | S8 |
| S11 · Gesamtabnahme | Migration und persönliche Abnahme | studio-ecs/47, 48, 65 | alle anderen Schnitte des Produktmodells |
| S12 · Studio als Operationen | Studio lesen und schreiben ohne Fenster, Teil des Umbaus | design-studio/30–40 | Umbau in #369 |
| S13 · Fehler beim Speichern | Rückmeldung mit fremdem Feld hält Minimap an | design-studio/41 | nur noch Nachweis: laut Commits `1a41e27a9f` und `1abb81bc7d` in #369 behoben, Ticket noch offen |

S5 bis S10 sind für einen PR noch zu groß und werden beim Spezifizieren weiter geteilt.

**Reihenfolge:** Zuerst die [Abnahme der 67 gebauten Tickets](minimap-studio-abnahme.md) in vier Runden (E2). Welcher Schnitt danach kommt, ist offen.

## Offene Fragen

1. Welche der 23 offenen Kriterien im Design Studio halten die Abnahme auf?
2. Was gehört in die erste Fassung des Studios und was ausdrücklich nicht? Kandidaten für später sind S10 und S11.
3. Geht `live-prototyping-and-designing` ohne eigene Tickets in Design Studio auf?

## Gates

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-27 | offen | Claude | Bestand und Schnittvorschlag erfasst, fachliche Entscheidung steht aus. |
